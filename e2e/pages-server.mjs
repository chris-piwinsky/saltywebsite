// Serves the built site the way GitHub Pages does: /about redirects to /about/, and unknown addresses get 404.html.
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/web/browser', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
  '.xml': 'application/xml', '.txt': 'text/plain',
};

createServer(async (request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  let file = join(root, normalize(path));
  const info = await stat(file).catch(() => null);
  if (info?.isDirectory()) {
    if (!path.endsWith('/')) return response.writeHead(301, { location: `${path}/` }).end();
    file = join(file, 'index.html');
  }
  const body = await readFile(file).catch(() => null);
  if (body) return response.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(body);
  response.writeHead(404, { 'content-type': types['.html'] }).end(await readFile(join(root, '404.html')));
}).listen(Number(process.env.PORT ?? 4300), () => console.log('Serving dist/web/browser'));
