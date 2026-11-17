// Local preview for the chrome-white v2 redesign. Never deployed.
// Serves redesign/ first, then public/ (fonts, images, current pages), and
// sends anything else to the live site so every link stays navigable.
import {createServer} from 'node:http';
import {createReadStream, statSync} from 'node:fs';
import {extname, join, normalize, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const roots = [join(root, 'redesign'), join(root, 'public')];
const port = Number(process.env.PORT || 4173);
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2',
  '.mp4': 'video/mp4', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon',
};

function find(pathname) {
  const clean = normalize(decodeURIComponent(pathname)).replace(/^[\\/]+/, '');
  if (clean.split(sep).includes('..')) return;
  for (const base of roots) {
    for (const candidate of [clean, join(clean, 'index.html'), `${clean}.html`]) {
      try {
        const file = join(base, candidate);
        if (statSync(file).isFile()) return file;
      } catch {}
    }
  }
}

createServer((request, response) => {
  const url = new URL(request.url, 'http://localhost');
  const file = find(url.pathname);
  if (!file) {
    response.writeHead(302, {location: `https://ecomsa.store${url.pathname}${url.search}`});
    return response.end();
  }
  const {size} = statSync(file);
  const headers = {
    'content-type': types[extname(file)] || 'application/octet-stream',
    'cache-control': 'no-store', 'accept-ranges': 'bytes',
  };
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range || '');
  if (range) {
    const start = range[1] ? Number(range[1]) : 0;
    const end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    response.writeHead(206, {...headers, 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': end - start + 1});
    return createReadStream(file, {start, end}).pipe(response);
  }
  response.writeHead(200, {...headers, 'content-length': size});
  createReadStream(file).pipe(response);
}).listen(port, () => console.log(`ESA redesign preview: http://localhost:${port}`));
