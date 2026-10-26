import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {parse} from 'parse5';
import {runInNewContext} from 'node:vm';
import {performanceAssetResponse} from '../worker/performance-assets.ts';
const read=path=>readFileSync(path,'utf8');
const all=node=>[node,...(node.childNodes||[]).flatMap(all)];
const attr=(node,name)=>node.attrs?.find(item=>item.name===name)?.value;
const report=JSON.parse(read('outputs/performance-build.json'));

test('generated page assets are present and fonts are external reusable resources',()=>{
  for(const page of report.pages) {
    const html=read('public/'+page.path),nodes=all(parse(html));
    assert.doesNotMatch(html,/data:font\/woff2;base64/);
    for(const node of nodes) for(const name of ['src','href','poster']) {
      const url=attr(node,name);
      if(url?.startsWith('/esa/cached/')) assert.ok(existsSync('public'+url.replace('/esa/cached/','/esa/perf/')),url);
    }
    const fonts=nodes.filter(n=>attr(n,'rel')==='preload'&&attr(n,'as')==='font');
    assert.ok(fonts.length>0&&fonts.length<=2,page.path);
    const styles=nodes.filter(n=>attr(n,'rel')==='stylesheet');
    assert.ok(styles.length>0);
    for(const style of styles) assert.equal(style.parentNode.tagName,'head');
    for(const font of fonts) {
      const css=styles.map(style=>read('public'+attr(style,'href').replace('/esa/cached/','/esa/perf/'))).join('');
      assert.ok(css.includes(attr(font,'href')),'preload must match the actual font URL');
    }
  }
  assert.match(read('public/_headers'),/\/esa\/perf\/\*\s+Cache-Control: public, max-age=31536000, immutable/);
});
test('functional scripts run before analytics and media does not preload the videos',()=>{
  for(const page of ['chrome/home.txt','chrome/checkout-community.txt','growth/store-build.html']) {
    const nodes=all(parse(read('public/esa/'+page)));
    const scripts=nodes.filter(n=>n.tagName==='script'&&attr(n,'src')).map(n=>attr(n,'src'));
    const firstAnalytics=scripts.findIndex(src=>/track\.js|storefront-traffic/.test(src));
    assert.ok(firstAnalytics>0);
    assert.ok(scripts.slice(0,firstAnalytics).some(src=>src.startsWith('/esa/cached/')));
    assert.ok(!scripts.slice(firstAnalytics).some(src=>src.startsWith('/esa/cached/')));
    for(const video of nodes.filter(n=>n.tagName==='video')) assert.equal(attr(video,'preload'),'none');
  }
});
test('result cards use smaller responsive previews but retain original evidence links',()=>{
  const nodes=all(parse(read('public/esa/growth/store-build.html')));
  const cards=nodes.filter(n=>n.tagName==='a'&&attr(n,'data-proof-index')!==undefined);
  assert.ok(cards.length>20);
  for(const card of cards) {
    assert.match(attr(card,'href'),/^\/esa\/assets\/member-wins\//);
    const image=card.childNodes.find(n=>n.tagName==='img');
    if(image) {
      assert.equal(attr(image,'loading'),'lazy');
      assert.match(attr(image,'src'),/^\/esa\/cached\//);
      assert.ok(attr(image,'srcset')&&attr(image,'width')&&attr(image,'height'));
    }
  }
  const large=report.images.filter(image=>image.originalBytes>1000000);
  assert.ok(large.length>0);
  for(const image of large) assert.ok(image.bytes<image.originalBytes/4);
});

function priceFixture() {
  const source=read('revamp/storefront.js').split('function valueStack(')[0];
  const state={requests:[],amount:104900,fail:false};
  const api=runInNewContext(source+';({memberCatalog,memberQuote})',{
    URL,AbortSignal,async fetch(url,options) {
      state.requests.push({url,options});
      if(state.fail) throw Error('network unavailable');
      const code=new URL(url).searchParams.get('code');
      return Response.json(code?{amount:79900,list_amount:state.amount,provider:'stitch',discount:{code}}:{available:true,products:[{tier:'community',amount:state.amount,provider:'stitch'}]});
    },
  });
  return {state,api};
}
test('simultaneous catalog and checkout share one request, but subsequent quotes are fresh',async()=>{
  const {state,api}=priceFixture();
  const catalog=api.memberCatalog(), quote=api.memberQuote('community');
  await catalog; assert.equal((await quote).amount,104900); assert.equal(state.requests.length,1);
  state.amount=124900;
  assert.equal((await api.memberQuote('community')).amount,124900);
  assert.equal(state.requests.length,2);
  assert.equal((await api.memberQuote('community','ESA799')).amount,79900);
  assert.equal(state.requests.length,3);
  for(const {options} of state.requests) {assert.equal(options.cache,'no-store');assert.equal(options.credentials,'omit');}
});
test('failed catalog requests can be retried and are not cached',async()=>{
  const {state,api}=priceFixture();state.fail=true;
  await assert.rejects(api.memberCatalog(),/network unavailable/);
  state.fail=false;
  assert.equal((await api.memberQuote('community')).amount,104900);
  assert.equal(state.requests.length,2);
});

test('only hashed public assets receive immutable caching; errors and writes do not',async()=>{
  let upstream;
  const assets={async fetch(request){upstream=request;return new Response('asset',{headers:{'content-type':'text/css',etag:'"v1"'}});}};
  const url='https://ecomsa.store/esa/cached/site-ABCDEFGH.css';
  const response=await performanceAssetResponse(new Request(url,{headers:{cookie:'private=value','if-none-match':'"old"'}}),assets);
  assert.equal(response.status,200);
  assert.equal(response.headers.get('cache-control'),'public, max-age=31536000, immutable');
  assert.equal(upstream.url,'https://ecomsa.store/esa/perf/site-ABCDEFGH.css');
  assert.equal(upstream.headers.get('cookie'),null);
  assert.equal(upstream.headers.get('if-none-match'),'"old"');
  const head=await performanceAssetResponse(new Request(url,{method:'HEAD'}),assets);
  assert.equal(await head.text(),'');
  for(const [target,method,status] of [[url,'POST',405],['https://ecomsa.store/esa/cached/prices.json','GET',404]]) {
    const res=await performanceAssetResponse(new Request(target,{method}),assets);
    assert.equal(res.status,status);assert.equal(res.headers.get('cache-control'),'no-store');
  }
  const missing=await performanceAssetResponse(new Request(url),{fetch:async()=>new Response('Missing',{status:404})});
  assert.equal(missing.headers.get('cache-control'),'no-store');
  const unchanged=await performanceAssetResponse(new Request(url),{fetch:async()=>new Response(null,{status:304})});
  assert.equal(unchanged.status,304);assert.equal(await unchanged.text(),'');
});
