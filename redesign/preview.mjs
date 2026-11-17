// Local preview of the built site. Never deployed. Run the build first.
//
//   node redesign/preview.mjs --built   the pages the build produced, on the
//                                       paths the Worker serves them from on
//                                       ecomsa.store (port 4174).
//   ... --built --live-css              the same, but stylesheets and scripts come
//                                       straight from their source files, so an
//                                       edit shows on reload without a rebuild
//                                       (port 4175).
//
// The preview keeps test views out of the live systems: unknown paths are a
// 404, the tracking scripts are replaced with empty files so nothing reaches
// the ad pixels, and anything that is not a GET is dropped, so a payment form
// can never start a real checkout from here.
// The only live data it reads is what every visitor's browser reads: the
// public price list and the member count, fetched read-only.
import {createServer} from 'node:http';
import {createReadStream, readFileSync, statSync} from 'node:fs';
import {extname, join, normalize, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const built = true;
const liveCss = process.argv.includes('--live-css');
const roots = [join(root, 'public')];
const port = Number(process.env.PORT || (liveCss ? 4175 : 4174));
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2',
  '.mp4': 'video/mp4', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon',
};

// Where worker/ serves each generated page from on ecomsa.store.
const routes = {
  '/': 'esa/chrome/home.txt',
  '/done-for-you/': 'esa/chrome/done-for-you.txt',
  '/refund-policy/': 'esa/chrome/refund-policy.txt',
  '/buy/store-review/': 'esa/chrome/buy-store-review.txt',
  '/checkout/community/': 'esa/chrome/checkout-community.txt',
  '/checkout/store/': 'esa/chrome/checkout-store.txt',
  '/checkout/complete/': 'esa/chrome/checkout-complete.txt',
  '/checkout/ads/': 'esa/chrome/checkout-ads.txt',
  '/mastermind/': 'esa/mastermind.txt',
  '/contact/': 'esa/contact.txt',
  '/terms/': 'esa/terms.txt',
  '/checkout/mastermind/': 'esa/checkout-mastermind.txt',
  '/start/': 'esa/identity/index.html',
};
const silenced = ['/esa/track.js', '/storefront-traffic.js'];
// What the preview changes in a page before sending it: tracking that loads
// from another site is taken out, and with ?esa_quiet=1 in the address the quiz
// popup is marked as already seen, for screenshots and reviews.
const prepare = (html, url) => html
  .replace(/<script[^>]+src="https:\/\/members\.joinecomsa\.co\.za\/storefront-traffic\.js[^"]*"[^>]*><\/script>/g, '')
  .replace(/<head>/, match => url.searchParams.has('esa_quiet')
    ? `${match}<script>try{sessionStorage.setItem('esa-identity-welcome-seen','1')}catch(e){}</script>` : match);
const members = 'https://members.joinecomsa.co.za';
const readable = ['/api/buy', '/api/community-count'];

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
  if (built) {
    if (request.method !== 'GET' && request.method !== 'HEAD') { response.writeHead(204); return response.end(); }
    if (silenced.includes(url.pathname)) {
      response.writeHead(200, {'content-type': types['.js'], 'cache-control': 'no-store'});
      return response.end('/* preview: tracking is switched off */');
    }
    // /esa/cached/purchase-AB12.css is the bundled copy of /esa/chrome/purchase.css,
    // and /esa/cached/esa-AB12.css of /esa/v2/esa.css (the same goes for scripts).
    // In live mode the browser is sent to the source file, so its relative
    // @imports resolve from the right folder and an edit shows on reload.
    const hashed = liveCss && /^\/esa\/cached\/([a-z-]+)-[A-Za-z0-9]+\.(css|js)$/.exec(url.pathname);
    if (hashed) {
      const source = [`/esa/chrome/${hashed[1]}.${hashed[2]}`, `/esa/v2/${hashed[1]}.${hashed[2]}`].find(path => find(path));
      if (source) { response.writeHead(302, {location: source, 'cache-control': 'no-store'}); return response.end(); }
    }
    if (url.pathname.startsWith('/__members/')) {
      const target = url.pathname.slice('/__members'.length);
      if (!readable.includes(target)) { response.writeHead(404); return response.end(); }
      fetch(members + target + url.search, {headers: {accept: 'application/json'}})
        .then(async reply => {
          response.writeHead(reply.status, {'content-type': reply.headers.get('content-type') || 'application/json', 'cache-control': 'no-store'});
          response.end(Buffer.from(await reply.arrayBuffer()));
        })
        .catch(() => { response.writeHead(502); response.end(); });
      return;
    }
    const page = routes[url.pathname.endsWith('/') ? url.pathname : `${url.pathname}/`];
    if (page) {
      response.writeHead(200, {'content-type': types['.html'], 'cache-control': 'no-store'});
      return response.end(prepare(readFileSync(join(root, 'public', page), 'utf8'), url));
    }
  }
  const file = find(url.pathname);
  if (!file) {
    response.writeHead(404, {'content-type': 'text/plain; charset=utf-8'});
    return response.end('Not in the built preview.');
  }
  if (built && extname(file) === '.html') {
    response.writeHead(200, {'content-type': types['.html'], 'cache-control': 'no-store'});
    return response.end(prepare(readFileSync(file, 'utf8'), url));
  }
  if (built && extname(file) === '.js') {
    // Page scripts call the members site by its full address; point those calls at the read-only pass-through above.
    const script = readFileSync(file, 'utf8').replaceAll(`${members}/api/`, '/__members/api/');
    response.writeHead(200, {'content-type': types['.js'], 'cache-control': 'no-store'});
    return response.end(script);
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
}).listen(port, () => console.log(`ESA built-site preview${liveCss ? ' (live styles and scripts)' : ''}: http://localhost:${port}`));
