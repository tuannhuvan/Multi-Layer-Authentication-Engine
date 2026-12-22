import json
import unittest
import urllib.error
import urllib.request
from device_fixture_bridge import FixtureBridge, ORIGIN, redact


class BridgeTest(unittest.TestCase):
    def request(self, bridge, token):
        request = urllib.request.Request(bridge.host_url, headers={'X-Device-Probe-Token': token})
        try:
            return urllib.request.urlopen(request, timeout=3)
        except urllib.error.HTTPError as error:
            return error

    def test_one_use_and_erasure(self):
        with FixtureBridge({'origin': ORIGIN, 'adminPassword': 'unit-only'}, 'a'*64) as bridge:
            with self.request(bridge, 'wrong') as response:
                self.assertEqual(response.status, 403)
            with self.request(bridge, 'a'*64) as response:
                self.assertEqual(response.status, 200)
                self.assertEqual(response.headers['Cache-Control'], 'no-store')
                self.assertEqual(json.load(response)['origin'], ORIGIN)
            self.assertEqual(bridge.payload, {})
            with self.request(bridge, 'a'*64) as response:
                self.assertEqual(response.status, 410)
            self.assertEqual(bridge.accepted, 1)

    def test_expiry_erases_payload(self):
        with FixtureBridge({'origin': ORIGIN, 'userPassword': 'unit-only'}, 'b'*64, ttl=-1) as bridge:
            with self.request(bridge, 'b'*64) as response:
                self.assertEqual(response.status, 410)
                self.assertEqual(response.read(), b'')
            self.assertEqual(bridge.payload, {})

    def test_origin_and_redaction(self):
        with self.assertRaises(ValueError):
            FixtureBridge({'origin': 'http://10.0.2.2:18086'}, 'c'*64)
        self.assertEqual(redact('secret token secret', ['secret', 'token']), '[REDACTED] [REDACTED] [REDACTED]')



class RuntimeInputTest(unittest.TestCase):
    def test_stdin_only_secret_and_private_mode(self):
        from device_runtime_input import inject
        from types import SimpleNamespace
        calls = []
        def fake(argv, **kwargs):
            calls.append((argv, kwargs))
            data=next((options['input'] for _, options in calls if 'input' in options), b'')
            out=data if 'cat' in argv else b'600' if 'stat' in argv else b''
            return SimpleNamespace(returncode=0, stdout=out)
        token, url = 'f'*64, 'http://10.0.2.2:50001/bootstrap'
        self.assertTrue(inject({'url': url, 'token': token}, run=fake))
        for argv, _ in calls:
            self.assertNotIn(token, ' '.join(argv))
            self.assertNotIn(url, ' '.join(argv))
            self.assertEqual(argv[1:5], ['-P', '15037', '-s', 'emulator-5580'])
        self.assertEqual(json.loads(next(options['input'] for _, options in calls if 'input' in options)), {'url': url, 'token': token})
        self.assertTrue(any('chmod' in argv and '600' in argv for argv, _ in calls))

    def test_cleanup_scope_and_reject_password_fields(self):
        from device_runtime_input import inject, cleanup, APP_ID, CACHE_FILE, TEMP_FILE
        from types import SimpleNamespace
        calls = []
        def fake(argv, **kwargs):
            calls.append(argv)
            out=('package:'+APP_ID).encode() if 'pm' in argv else b''
            return SimpleNamespace(returncode=0, stdout=out)
        with self.assertRaises(ValueError):
            inject({'password': 'unit-only'}, run=fake)
        self.assertEqual(calls, [])
        self.assertTrue(cleanup(run=fake))
        removal=next(argv for argv in calls if 'rm' in argv)
        self.assertIn(APP_ID, removal)
        self.assertEqual(removal[-4:], ['rm', '-f', CACHE_FILE, TEMP_FILE])

    def test_ttl_starts_after_activation(self):
        import time
        with FixtureBridge({'origin': ORIGIN}, 'e'*64, ttl=10, start_active=False) as bridge:
            bridge.deadline = time.monotonic()-1
            with BridgeTest().request(bridge, 'e'*64) as response:
                self.assertEqual(response.status, 425)
            bridge.activate()
            with BridgeTest().request(bridge, 'e'*64) as response:
                self.assertEqual(response.status, 200)
            with self.assertRaises(RuntimeError):
                bridge.activate()


class CancellationTest(unittest.TestCase):
    def test_cancellation_during_write_prevents_publication(self):
        import threading
        from types import SimpleNamespace
        from device_runtime_input import inject
        stop, calls = threading.Event(), []
        def fake(argv, **kwargs):
            calls.append(argv)
            if 'input' in kwargs: stop.set()
            return SimpleNamespace(returncode=0, stdout=b'')
        self.assertFalse(inject({'url': 'http://10.0.2.2:50001/bootstrap', 'token': 'f'*64}, run=fake, stop=stop))
        self.assertFalse(any('mv' in argv for argv in calls))

    def test_sender_is_dead_before_cleanup_and_absence_error_cannot_skip_cleanup(self):
        import threading
        from unittest.mock import patch
        from run_device_probe import finish_sender
        stop, state = threading.Event(), {}
        worker = threading.Thread(target=lambda: stop.wait(2))
        worker.start()
        def clean():
            self.assertFalse(worker.is_alive())
            return True
        with patch('run_device_probe.package_installed', return_value=True), patch('run_device_probe.cache_absent', side_effect=RuntimeError('unit-only')), patch('run_device_probe.cleanup', side_effect=clean) as cleanup:
            finish_sender(worker, stop, state)
        cleanup.assert_called_once()
        self.assertTrue(state['sender_stopped'])
        self.assertFalse(state['absent_before_host_cleanup'])
        self.assertTrue(state['cleanup_verified'])


class PackageStateTest(unittest.TestCase):
    def test_remote_error_is_not_absent_and_uninstalled_is_explicit(self):
        from device_runtime_input import cache_absent, package_installed, APP_ID
        from types import SimpleNamespace
        def error(argv, **kwargs):
            return SimpleNamespace(returncode=0, stdout=('package:'+APP_ID).encode() if 'pm' in argv else b'run-as: unknown package')
        self.assertFalse(cache_absent(run=error))
        self.assertFalse(package_installed(run=lambda *a, **k: SimpleNamespace(returncode=0,stdout=b'')))


if __name__ == '__main__':
    unittest.main()
