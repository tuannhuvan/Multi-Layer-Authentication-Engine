import { mkdir, copyFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

// Copy only the secure portal's own assets. Never alter the legacy portal.
await mkdir('dist/assets', { recursive: true });
await copyFile('index.html', 'dist/index.html');
for (const name of await readdir('src')) {
  if (/\.(mjs|css)$/.test(name)) await copyFile(join('src', name), join('dist/assets', name));
}
console.log('Secure portal built in dist/. No runtime dependency or fallback data.');
