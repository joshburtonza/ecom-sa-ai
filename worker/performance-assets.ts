interface AssetStore { fetch(request: Request): Promise<Response> }

// This virtual route avoids the host's static-first response, which drops _headers.
// Only content-addressed, public build assets may receive a long cache lifetime.
export async function performanceAssetResponse(request: Request, assets: AssetStore): Promise<Response> {
  const url = new URL(request.url);
  const file = url.pathname.slice('/esa/cached/'.length);
  if (!/^[a-zA-Z0-9._-]+-[a-zA-Z0-9]{8,16}\.(css|js|woff2|webp|png|jpg)$/.test(file)) {
    return new Response('Not found', {status:404,headers:{'cache-control':'no-store'}});
  }
  if (!['GET','HEAD'].includes(request.method)) {
    return new Response('Method not allowed', {status:405,headers:{allow:'GET, HEAD','cache-control':'no-store'}});
  }
  const conditional = new Headers();
  for (const name of ['if-none-match','if-modified-since']) {
    const value = request.headers.get(name);
    if (value) conditional.set(name,value);
  }
  const asset = await assets.fetch(new Request(new URL('/esa/perf/'+file,url.origin), {headers:conditional}));
  const headers = new Headers(asset.headers);
  headers.set('cache-control', asset.status === 200 || asset.status === 304 ? 'public, max-age=31536000, immutable' : 'no-store');
  headers.set('x-content-type-options','nosniff');
  headers.delete('set-cookie');
  headers.delete('content-disposition');
  return new Response(request.method === 'HEAD' || asset.status === 304 ? null : asset.body,{status:asset.status,headers});
}
