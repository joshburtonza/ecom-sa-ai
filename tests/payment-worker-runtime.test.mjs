import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {Miniflare} from 'miniflare';

// Exercise native Workers fetch, not a Node mock: Workers rejects redirect:error.
const bundle=await build({entryPoints:['worker/member-sync.ts'],bundle:true,platform:'browser',format:'iife',globalName:'Bridge',write:false});
let status=200,calls=0;
const mf=new Miniflare({modules:true,compatibilityDate:'2026-05-22',compatibilityFlags:['nodejs_compat'],script:bundle.outputFiles[0].text+`
export default {async fetch(){try{const r=await Bridge.postSigned(Bridge.MEMBER_SYNC,{id:'fixture'},'fixture-only-secret-abcdefghijklmnopqrstuvwxyz');return Response.json({status:r.status,ok:r.ok});}catch(e){return Response.json({ok:false,message:e.message});}}}
`,outboundService:async request=>{
  calls++;
  assert.equal(new URL(request.url).hostname,'members.joinecomsa.co.za');
  assert.equal(request.method,'POST');
  assert.match(request.headers.get('x-esa-signature'),/^[a-f0-9]{64}$/);
  return status===200?Response.json({ok:true}):new Response(null,{status,headers:{Location:'https://untrusted.example/never-follow'}});
}});
try{
  const result=await(await mf.dispatchFetch('https://fixture.test')).json();
  assert.equal(result.ok,true,JSON.stringify(result));
  for(const code of [301,302,303,307,308]){
    status=code;
    const before=calls;
    const result=await(await mf.dispatchFetch('https://fixture.test')).json();
    assert.equal(result.ok,false);
    assert.equal(result.status,code);
    assert.equal(calls,before+1);
  }
  console.log('PASS native Workers payment transport; redirects never forward signed data. No live requests.');
}finally{await mf.dispose();}
