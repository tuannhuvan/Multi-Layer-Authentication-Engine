import { createServer, request } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';

const port = Number(process.env.PORT || 18097);
const backend = new URL(process.env.AUTHSHIELD_BACKEND_URL || 'http://127.0.0.1:18096');
if (backend.protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(backend.hostname)) {
  throw new Error('Development backend must be a loopback HTTP URL.');
}
const root = resolve('.');
const types = { '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
export const server = createServer(async (req, res) => {
  if (!req.url.startsWith('/') || req.url.startsWith('//')) { res.writeHead(400); res.end(); return; }
  const requestUrl = new URL(req.url, 'http://localhost');
  const path = requestUrl.pathname;
  if (path.startsWith('/api/')) {
    const upstream = request(new URL(path + requestUrl.search, backend), { method: req.method, headers: { ...req.headers, host: backend.host } }, (result) => {
      res.writeHead(result.statusCode, result.headers);
      result.pipe(res);
    });
    upstream.setTimeout(path === '/api/v2/ai/chat' ? 65000 : 15000, () => upstream.destroy(new Error('Backend timeout')));
    upstream.on('error', () => {
      if (!res.headersSent) res.writeHead(503, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 503, error_code: 'BACKEND_UNAVAILABLE', detail: 'Backend staging chưa sẵn sàng. Không có thao tác nào được mô phỏng thành công.' }));
    });
    req.pipe(upstream);
    return;
  }
  if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405); res.end(); return; }
  try {
    if (path !== '/' && !['/login', '/admin/login', '/admin', '/workspace'].includes(path) && !path.startsWith('/assets/')) { res.writeHead(404); res.end(); return; }
    const file = path === '/' || ['/login', '/admin/login', '/admin', '/workspace'].includes(path) ? resolve(root, 'index.html') : resolve(root, `.${decodeURIComponent(path).replace('/assets/', '/src/')}`);
    if ((file !== resolve(root, 'index.html') && !file.startsWith(resolve(root, 'src') + sep)) || !['.html', '.mjs', '.css'].includes(extname(file))) { res.writeHead(404); res.end(); return; }
    const bytes = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)], 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'" });
    res.end(req.method === 'HEAD' ? undefined : bytes);
  } catch { res.writeHead(404); res.end(); }
});
server.listen(port, '127.0.0.1', () => console.log(`Secure staging portal: http://127.0.0.1:${server.address().port}; backend: ${backend.origin}`));
