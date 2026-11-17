// The second storefront shares the current design and catalog, not the campaign.
export const joinHosts = new Set(['joinecomsa.co.za', 'www.joinecomsa.co.za']);
export const campaignCodes = new Set(['YOURNEXT40', 'BUILDFOR60', 'NEXTMOVE60', 'YOURNEXT30']);

export async function joinStorefront(request: Request, render: (request: Request) => Promise<Response>): Promise<Response> {
  const url = new URL(request.url);
  if (url.hostname === 'www.joinecomsa.co.za') {
    url.hostname = 'joinecomsa.co.za';
    return Response.redirect(url.href, 308);
  }
  if (/^\/(?:start|esa\/identity)(?:\/|$)/.test(url.pathname)) {
    return Response.redirect(new URL('/buy/', url.origin).href, 302);
  }
  if (campaignCodes.has((url.searchParams.get('code') || '').trim().toUpperCase()) || url.searchParams.has('funnel')) {
    url.searchParams.delete('code');
    for (const key of ['funnel', 'identity', 'tiles', 'tile_text']) url.searchParams.delete(key);
    return Response.redirect(url.href, 302);
  }
  // Internal routing only: visitors and links stay on joinecomsa.co.za.
  const source = new URL(url);
  if (!/^\/(?:webinar|growth-privacy)(?:\/|$)/.test(source.pathname)) source.hostname = 'ecomsa.store';
  const response = await render(new Request(source, request));
  const headers = new Headers(response.headers);
  const location = headers.get('location');
  if (location) {
    const target = new URL(location, url);
    if (['ecomsa.store', 'www.ecomsa.store'].includes(target.hostname)) target.hostname = url.hostname;
    headers.set('location', target.href);
  }
  if (!headers.get('content-type')?.includes('text/html') || request.method === 'HEAD') {
    return new Response(response.body, {status: response.status, headers});
  }
  const html = (await response.text()).replaceAll('https://ecomsa.store', url.origin);
  headers.delete('content-length');
  headers.delete('etag');
  headers.set('cache-control', 'no-store');
  headers.set('x-esa-storefront', 'regular-price');
  return new HTMLRewriter()
    .on('.esa-identity-modal, .esa-offer-tab, .esa-black-friday, [data-esa-offer-open], [data-esa-marketing="offer"], [data-esa-marketing="black-friday"], [data-sale-end]', {element(element) { element.remove(); }})
    .transform(new Response(html, {status: response.status, headers}));
}
