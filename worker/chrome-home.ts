export function shouldServeChromeHome(url: URL) {
  return url.hostname === 'ecomsa.store' && url.pathname === '/' &&
    url.searchParams.get('esa_legacy') !== '1';
}

// Hashes never reach the Worker. Keep historical checkout returns on the
// same origin, where their host-only payment session cookie is still valid.
export function legacyHomeScript() {
  return `(() => {
    const preserveLegacyRoute = () => {
      const url = new URL(window.location.href);
      if (!url.hash || url.hash === '#' || url.hash.startsWith('#esa-')) return;
      url.searchParams.set('esa_legacy', '1');
      window.location.replace(url.href);
    };
    preserveLegacyRoute();
    window.addEventListener('hashchange', preserveLegacyRoute);
  })();`;
}
