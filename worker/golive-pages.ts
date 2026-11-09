interface AssetStore { fetch(request: Request): Promise<Response> }

const pages = new Set([
  '/buy', '/buy/course', '/buy/mentorship-1', '/buy/mentorship-2',
  '/buy/mentorship-3', '/buy/store', '/buy/store-5000', '/buy/launch',
  '/buy/store-management', '/buy/mentorship', '/buy/community',
]);
const script = '/esa/cached/purchase-pay-later.js';

export function goLiveAsset(url: URL): string | null {
  if (url.hostname !== 'ecomsa.store') return null;
  if (url.pathname === script) return script;
  const path = url.pathname.replace(/\/$/, '');
  return pages.has(path) ? '/esa/routed' + path + '/' : null;
}

export async function goLiveResponse(request: Request, assetPath: string, assets: AssetStore): Promise<Response> {
  if (!['GET', 'HEAD'].includes(request.method)) {
    return new Response('Method not allowed', {status: 405, headers: {allow: 'GET, HEAD'}});
  }
  // Fetch directory URLs directly: the asset service redirects explicit index.html URLs.
  const asset = await assets.fetch(new Request(new URL(assetPath, request.url)));
  const headers = new Headers(asset.headers);
  headers.set('content-type', assetPath === script ? 'text/javascript; charset=utf-8' : 'text/html; charset=utf-8');
  headers.set('cache-control', 'public, max-age=0, must-revalidate');
  headers.set('x-content-type-options', 'nosniff');
  headers.delete('content-disposition');
  return new Response(request.method === 'HEAD' ? null : asset.body, {status: asset.status, headers});
}
