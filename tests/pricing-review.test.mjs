import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parse} from 'parse5';
import {runInNewContext} from 'node:vm';
import worker from '../dist/server/index.js';
const prices=JSON.parse(readFileSync('revamp/prices.json','utf8'));
const read=path=>readFileSync(path,'utf8');
const env={ESA_REVAMP_ENABLED:'true',ASSETS:{fetch:async request=>{
 const path=new URL(request.url).pathname;
 try{return new Response(read('public'+path+(path.endsWith('/')?'index.html':'')));}catch{return new Response('Not found',{status:404});}
}}};
const walk=(n,fn)=>{fn(n);for(const c of n.childNodes||[])walk(c,fn);};
const content=n=>n.nodeName==='#text'?n.value:(n.childNodes||[]).map(content).join('');
const attr=(n,key)=>n.attrs?.find(a=>a.name===key)?.value;
const money=amount=>'R'+(amount/100).toLocaleString('en-US',{maximumFractionDigits:2});
test('actual Worker routes serve current price HTML before JavaScript, without old-price markup',async()=>{
 for(const path of ['/','/community/','/terms/','/buy/','/buy/course/','/buy/mentorship-1/','/buy/mentorship-2/','/buy/mentorship-3/','/buy/store/','/buy/store-5000/','/buy/launch/','/buy/store-review/','/done-for-you','/checkout/community/','/checkout/store/','/checkout/complete/','/checkout/ads/']){
  const response=await worker.fetch(new Request('https://ecomsa.store'+path),env,{});
  assert.equal(response.status,200,path);
  const html=await response.text();let count=0;
  walk(parse(html),node=>{
   const tier=attr(node,'data-tier-price');
   if(tier){assert.equal(content(node),money(prices[tier]),`${path}: ${tier}`);count++;}
   assert.ok(!['s','del'].includes(node.tagName),path+' has crossed-out prices');
  });
  assert.ok(count>0,path+' has static prices');
  assert.doesNotMatch(html,/Going up to|1 December|Card details are entered on Yoco/);
  if(path==='/terms/')assert.match(html,/Card details are entered on Stitch/);
 }
});
test('community client code cannot display a scheduled price or a historical sale',()=>{
 const shared=read('revamp/storefront.js');
 const code=shared.slice(0,shared.indexOf('function valueStack('));
 for(const now of ['2026-11-04','2026-12-01','2027-12-01']){
  const result=runInNewContext(code+`;membershipPriceContext(250000,Date.parse('${now}'))`);
  assert.equal(result.previous,null);assert.equal(result.next,'');
 }
});
test('business setup is fixed-price and its enquiry has no budget bands',async()=>{
 const response=await worker.fetch(new Request('https://joinecomsa.co.za/store-build/'),env,{});
 const html=await response.text();
 assert.match(html,/Business in a Box/);assert.match(html,/R10,000 once off/);
 assert.doesNotMatch(html,/(?:from|starts? at)\s+(?:<[^>]+>)*R10,000/i);
 assert.match(html,/name="budget" value="fixed-package"/);
 assert.doesNotMatch(html,/<select name="budget"/);
});
test('listing omits one-month mentorship and retains the other course and mentorship links',()=>{
 const listing=read('public/buy/index.html');
 for(const tier of ['course','mentorship-2','mentorship-3'])assert.match(listing,new RegExp(`href="/buy/${tier}/"`));
 assert.doesNotMatch(listing,/href="\/buy\/mentorship-1\/"/);
});
