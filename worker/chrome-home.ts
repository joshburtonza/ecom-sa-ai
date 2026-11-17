// The home page on ecomsa.store is always the current design. ?esa_legacy=1
// used to open the old single-page app instead; that app is retired, and an
// old link that still carries the flag now gets the same new pages.
export function shouldServeChromeHome(url: URL) {
  return url.hostname === 'ecomsa.store' && url.pathname === '/';
}

// Where each of the old app's hash routes lives now. Old ads, bio links and
// bookmarks still point at ecomsa.store/#checkout-community and the like.
export const legacyRoutes: Record<string, string> = {
  home: '/',
  community: '/checkout/community/', membership: '/checkout/community/',
  'checkout-community': '/checkout/community/', 'checkout-membership': '/checkout/community/',
  'checkout-mentorship': '/checkout/community/',
  mastermind: '/mastermind/', masterclass: '/mastermind/',
  'checkout-mastermind': '/checkout/mastermind/', 'checkout-masterclass': '/checkout/mastermind/',
  'done-for-you': '/done-for-you',
  'checkout-store': '/checkout/store/', 'checkout-complete': '/checkout/complete/', 'checkout-ads': '/checkout/ads/',
  contact: '/contact/', terms: '/terms/',
};

// Hashes never reach the Worker, so the home page reads them itself. Every
// route stays on the same origin, where a buyer's host-only payment cookie is
// still valid, and keeps its query (campaign tags, discount code).
//   #payment-return-<order> (and -cancelled-, -failed-), where Yoco sends a
//     buyer back: the confirmation page, /booked/, with the hash kept.
//   an old app route: its page in the current design.
//   anything else: left alone (the home page's own anchors start #esa-).
export function legacyHomeScript() {
  return `(() => {
    const routes = ${JSON.stringify(legacyRoutes)};
    const route = () => {
      const url = new URL(window.location.href);
      const flagged = url.searchParams.has('esa_legacy');
      url.searchParams.delete('esa_legacy');
      const hash = url.hash.slice(1);
      if (/^payment-(?:return|cancelled|failed)-/i.test(hash)) {
        url.pathname = '/booked/';
        window.location.replace(url.href);
        return;
      }
      const path = Object.prototype.hasOwnProperty.call(routes, hash) ? routes[hash] : null;
      if (path && path !== url.pathname) {
        url.pathname = path;
        url.hash = '';
        window.location.replace(url.href);
        return;
      }
      if (path) url.hash = '';
      if ((path || flagged) && window.history && window.history.replaceState) window.history.replaceState(null, '', url.href);
    };
    route();
    window.addEventListener('hashchange', route);
  })();`;
}
