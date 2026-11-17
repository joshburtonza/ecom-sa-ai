// The student storefront on www.joinecomsa.co.za, hosted in the owner's own
// Cloudflare account.
//
// Why this exists: ecomsa.store is published through Codex's Sites hosting,
// which could not be used on 10 Nov 2026. This Worker serves the same generated
// pages from a domain the owner controls, so a release does not wait on Codex.
//
// It is pages only. There is no database and there are no payment keys here:
// every checkout posts its order to members.joinecomsa.co.za, which already
// accepts orders from this origin. Anything this Worker does not serve (the
// Mastermind, the webinar, the business pages, old payment returns) is sent to
// joinecomsa.co.za, where the existing site still handles it.

const ORIGINAL = 'https://ecomsa.store';
const FALLBACK = 'https://joinecomsa.co.za';
const catalogTiers = new Set(['mentorship', 'course', 'store', 'store-5000', 'launch', 'store-review']);
const legacyTiers = new Set(['community', 'store', 'complete', 'ads']);

// Same mapping as worker/purchase-routes.ts and worker/chrome-home.ts.
function page(path) {
  if (path === '') return '/esa/chrome/home.txt';
  if (path === '/done-for-you') return '/esa/chrome/done-for-you.txt';
  if (path === '/refund-policy') return '/esa/chrome/refund-policy.txt';
  if (path === '/buy') return '/esa/chrome/buy.txt';
  if (path === '/start') return '/esa/identity/index.html';
  const buy = path.match(/^\/buy\/([a-z0-9-]+)$/)?.[1];
  if (buy && catalogTiers.has(buy)) return `/esa/chrome/buy-${buy}.txt`;
  if (buy && legacyTiers.has(buy)) return `/esa/chrome/checkout-${buy}.txt`;
  const checkout = path.match(/^\/checkout\/([a-z0-9-]+)$/)?.[1];
  if (checkout && catalogTiers.has(checkout) && !legacyTiers.has(checkout)) return `/esa/chrome/buy-${checkout}.txt`;
  if (checkout && legacyTiers.has(checkout)) return `/esa/chrome/checkout-${checkout}.txt`;
  return null;
}

const asset = (env, request, pathname) => env.ASSETS.fetch(new Request(new URL(pathname, request.url), {method: 'GET', headers: request.headers}));

// Pages and the quiz's script name ecomsa.store in links; here they stay on this host.
async function rewritten(response, type, origin) {
  const headers = new Headers(response.headers);
  headers.set('content-type', type);
  headers.set('cache-control', 'no-cache');
  headers.set('x-robots-tag', 'noindex, follow'); // ecomsa.store stays the copy search engines index.
  headers.delete('content-length');
  headers.delete('etag');
  return new Response((await response.text()).replaceAll(ORIGINAL, origin), {status: 200, headers});
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = url.origin;
    if (!['GET', 'HEAD'].includes(request.method)) return new Response('Method not allowed', {status: 405, headers: {allow: 'GET, HEAD'}});

    const path = url.pathname.replace(/\/+$/, '');
    // Old payment returns and hash routes belong to the existing site.
    if (url.searchParams.get('esa_legacy') === '1') return Response.redirect(FALLBACK + '/' + url.search, 302);
    if (path === '/community') return Response.redirect(origin + '/checkout/community/' + url.search, 302);

    const route = page(path);
    if (route) {
      const response = await asset(env, request, route);
      if (response.status === 200) return rewritten(response, 'text/html; charset=utf-8', origin);
    }

    // Content-addressed build files are stored under /esa/perf/.
    if (url.pathname.startsWith('/esa/cached/')) {
      const built = await asset(env, request, '/esa/perf/' + url.pathname.slice('/esa/cached/'.length));
      const response = built.status === 404 ? await asset(env, request, url.pathname) : built;
      if (response.status !== 404) {
        const headers = new Headers(response.headers);
        if (response.status === 200) headers.set('cache-control', 'public, max-age=31536000, immutable');
        return new Response(response.body, {status: response.status, headers});
      }
    }

    if (/^\/esa\/identity\/.+\.js$/.test(url.pathname)) {
      const response = await asset(env, request, url.pathname);
      if (response.status === 200) return rewritten(response, 'text/javascript; charset=utf-8', origin);
    }

    // Static files the pages use. Old pages that also live in the build output
    // (legacy checkouts, the Mastermind) are not served from here.
    if (/^\/(esa|images|videos|terms|growth-privacy)\//.test(url.pathname) || ['/favicon.png', '/og.png'].includes(url.pathname)) {
      const response = await asset(env, request, url.pathname);
      if (response.status !== 404) return response;
    }

    return Response.redirect(FALLBACK + url.pathname + url.search, 302);
  },
};
