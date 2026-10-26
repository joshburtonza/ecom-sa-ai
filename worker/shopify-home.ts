export const SHOPIFY_HOME = 'https://www.ecomsa.store/';

export function shouldBridgeShopifyHome(request: Request, enabled?: string) {
  const url = new URL(request.url);
  return enabled === 'true' && url.hostname === 'ecomsa.store' &&
    url.pathname === '/' && ['GET', 'HEAD'].includes(request.method);
}

// Fragments never reach the server. Keep historical SPA links, especially
// #payment-return-<id>, on the origin that owns their checkout cookie.
export function homepageBridgeScript() {
  return `(() => {
    if (window.location.hash && !window.location.hash.startsWith('#esa-')) return;
    const destination = new URL(${JSON.stringify(SHOPIFY_HOME)});
    destination.search = window.location.search;
    destination.hash = window.location.hash;
    window.location.replace(destination.href);
  })();`;
}

export function withShopifyHomepageBridge(html: string) {
  const script = `<script data-esa-shopify-home>${homepageBridgeScript()}</script>`;
  const fallback = `<noscript><p style="padding:16px;text-align:center">Our new website is at <a href="${SHOPIFY_HOME}">www.ecomsa.store</a>. Existing checkout and member links still work here.</p></noscript>`;
  return html.replace('<head>', '<head>' + script).replace(/(<body\b[^>]*>)/i, '$1' + fallback);
}
