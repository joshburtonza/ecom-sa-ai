import {Miniflare} from 'miniflare';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';
const mf=new Miniflare({modules:true,scriptPath:resolve('dist/server/index.js'),modulesRules:[{type:'ESModule',include:['**/*.js','**/*.mjs'],fallthrough:true}],compatibilityDate:'2026-05-15',compatibilityFlags:['nodejs_compat'],bindings:{ESA_REVAMP_ENABLED:'true'},serviceBindings:{ASSETS:async req=>{
 let path=resolve('dist/client','.'+new URL(req.url).pathname);
 try{if((await stat(path)).isDirectory())path+='/index.html';const content=await readFile(path);return new Response(content,{headers:{'content-type':({'.txt':'text/plain','.html':'text/html','.js':'text/javascript','.css':'text/css'})[extname(path)]||'application/octet-stream'}});}catch{return new Response('Not found',{status:404});}
}}});
try{
 for(const path of ['/','/buy/','/buy/course/','/buy/store/','/buy/store-5000/','/buy/launch/','/buy/store-review/','/checkout/community/','/checkout/store/','/checkout/complete/','/checkout/ads/','/done-for-you/','/terms/','/refund-policy/']){
 const r=await mf.dispatchFetch('https://joinecomsa.co.za'+path);const html=await r.text();assert.equal(r.status,200,path);assert(!/data-esa-marketing="(?:offer|black-friday)"/.test(html),path+' campaign');assert(!html.includes('https://ecomsa.store'),path+' links');assert(!/Up to 60% off|Win up to|40% off/.test(html),path+' copy');console.log('PASS '+path);
 }
 const original=await (await mf.dispatchFetch('https://ecomsa.store/')).text();assert(original.includes('data-esa-marketing="black-friday"'));assert(original.includes('esa-identity-modal'));console.log('PASS original offers preserved');
 for(const path of ['/buy/store/?code=BUILDFOR60','/checkout/community/?code=YOURNEXT40','/start/','/esa/identity/?embed=1']){
 const r=await mf.dispatchFetch('https://joinecomsa.co.za'+path,{redirect:'manual'});assert.equal(r.status,302);assert(r.headers.get('location').startsWith('https://joinecomsa.co.za/'));assert(!/code=|identity/.test(r.headers.get('location')));console.log('PASS campaign exclusion '+path);
 }
}finally{await mf.dispose();}
