"""One-use loopback credential delivery for the real Android fixture tests.

The bridge is not a backend mock. Only passwords are delivered; every tested
authentication and business request goes to the actual backend on port 18096.
"""
import http.server
import json
import secrets
import threading
import time

ORIGIN = 'http://10.0.2.2:18096'


class FixtureBridge:
    def __init__(self, payload, token, ttl=600, start_active=True):
        if payload.get('origin') != ORIGIN or len(token) < 32:
            raise ValueError('Invalid isolated bridge configuration')
        self.payload = dict(payload)
        self.token = token
        self.deadline = time.monotonic() + ttl
        self.active = start_active
        self.ttl = ttl
        self.served = False
        self.accepted = 0
        owner = self

        class Handler(http.server.BaseHTTPRequestHandler):
            def setup(self):
                super().setup()
                self.connection.settimeout(5)

            def do_GET(self):
                if self.path != '/bootstrap':
                    self.finish_with(404)
                    return
                if not secrets.compare_digest(
                        self.headers.get('X-Device-Probe-Token', '').encode('utf-8'), owner.token.encode('utf-8')):
                    self.finish_with(403)
                    return
                if not owner.active:
                    self.finish_with(425)
                    return
                if owner.served or time.monotonic() >= owner.deadline:
                    owner.payload.clear()
                    self.finish_with(410)
                    return
                body = json.dumps(owner.payload, ensure_ascii=False).encode('utf-8')
                owner.served = True
                owner.accepted += 1
                owner.payload.clear()
                self.send_response(200)
                self.send_header('Content-Type', 'application/json; charset=utf-8')
                self.send_header('Cache-Control', 'no-store')
                self.send_header('Connection', 'close')
                self.send_header('Content-Length', str(len(body)))
                self.end_headers()
                self.wfile.write(body)

            def finish_with(self, status):
                self.send_response(status)
                self.send_header('Content-Length', '0')
                self.send_header('Cache-Control', 'no-store')
                self.send_header('Connection', 'close')
                self.end_headers()

            def do_POST(self):
                self.finish_with(405)

            def log_message(self, *_args):
                pass

        self.server = http.server.HTTPServer(('127.0.0.1', 0), Handler)
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)

    @property
    def host_url(self):
        return f'http://127.0.0.1:{self.server.server_port}/bootstrap'

    @property
    def device_url(self):
        return f'http://10.0.2.2:{self.server.server_port}/bootstrap'

    def activate(self):
        if self.served or self.active:
            raise RuntimeError('A bootstrap capability can be activated only once')
        self.deadline = time.monotonic() + self.ttl
        self.active = True

    def __enter__(self):
        self.thread.start()
        return self

    def __exit__(self, *_args):
        self.payload.clear()
        self.server.shutdown()
        self.server.server_close()
        self.thread.join(timeout=5)
        self.token = ''


def redact(text, values):
    for value in sorted((value for value in values if value), key=len, reverse=True):
        text = text.replace(value, '[REDACTED]')
    return text
