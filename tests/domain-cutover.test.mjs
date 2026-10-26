import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { handlePayments, paymentSchedule } from '../worker/payments.ts';
import worker from '../dist/server/index.js';

const primary='https://joinecomsa.co.za',legacy='https://ecomsa.store';
const owner='11111111-1111-4111-8111-111111111111';
const now=Date.parse('2026-09-08T21:00:00Z');
function fixture(){
  const orders=new Map();
  const db={prepare(sql){return{bind(...args){return{
    async first(){if(sql.includes('count(*)'))return{total:0};return orders.get(args[0])||null;},
    async run(){
      if(sql.startsWith('INSERT OR IGNORE INTO esa_payment_orders')){
        const [id,owner,product,email,amount,mode,session,terms_version,accepted_at,created_at,request_json]=args;
        orders.set(id,{id,owner,product,email,amount,mode,session,terms_version,accepted_at,created_at,request_json,state:'pending'});
      }else if(sql.startsWith('UPDATE esa_payment_orders SET checkout_id')){
        Object.assign(orders.get(args[2]),{checkout_id:args[0],redirect_url:args[1]});
      }
    }
  };}};}};
  return{orders,env:{DB:db,YOCO_SECRET_KEY:'sk_live_fixture_only',YOCO_WEBHOOK_SECRET:'whsec_fixture_only',ESA_PAYMENTS_MODE:'live',ESA_PAYMENT_ORIGIN:primary,ESA_TERMS_VERSION:'2026-09-08',ESA_COMMUNITY_DISCORD_URL:'https://discord.gg/fixture',ESA_COMMUNITY_WHATSAPP_URL:'https://chat.whatsapp.com/fixture'}};
}
const req=(origin,path,method='GET',body,from=origin)=>new Request(origin+path,{method,headers:{cookie:`esa_checkout=${owner}`,origin:from,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
const assets={async fetch(request){try{return new Response(await readFile(new URL('../public'+new URL(request.url).pathname,import.meta.url)));}catch{return new Response('Not found',{status:404});}}};

test('new and old sales hosts serve pages directly; www preserves campaign parameters',async()=>{
  for(const origin of [primary,legacy])for(const path of ['/','/mastermind/','/checkout/community/','/checkout/mastermind/']){
    const r=await worker.fetch(new Request(origin+path),{ESA_REVAMP_ENABLED:'true',ASSETS:assets},{waitUntil(){}});
    assert.equal(r.status,200);assert.equal(r.headers.get('location'),null);
    const canonical=origin===legacy?legacy:primary;
    assert.ok((await r.text()).includes(`rel="canonical" href="${canonical}${path}"`));
  }
  const r=await worker.fetch(new Request('https://www.joinecomsa.co.za/mastermind/?utm_source=fb&fbclid=fixture'),{},{});
  assert.equal(r.status,308);assert.equal(r.headers.get('location'),primary+'/mastermind/?utm_source=fb&fbclid=fixture');
});
test('both live payment origins are ready and checkout cookie remains host-only',async()=>{
  for(const origin of [primary,legacy]){
    const {env}=fixture();const r=await handlePayments(req(origin,'/api/payments/config'),env,undefined,now);
    const data=await r.json();assert.equal(data.ready,true);assert.equal(data.productReady.community,false);assert.equal(data.productReady.mastermind,true);
    const cookie=r.headers.get('set-cookie');assert.match(cookie,/HttpOnly/);assert.match(cookie,/Secure/);assert.ok(!cookie.includes('Domain='));
  }
});
test('unrelated historical mastermind booking retains its price and return host',async()=>{
  for(const origin of [primary,legacy])for(const [product,amount] of [['mastermind',39900]]){
    const {env,orders}=fixture();let sent;
    const requestId=crypto.randomUUID();
    const body={product,name:'Test Buyer',whatsapp:'+27 82 000 0000',email:'fixture@example.test',requestId,acceptTerms:true,termsVersion:env.ESA_TERMS_VERSION,session:paymentSchedule(now).session};
    const send=async(url,init)=>{assert.equal(url,'https://payments.yoco.com/api/checkouts');sent=JSON.parse(init.body);return Response.json({id:'fixture-checkout',amount,currency:'ZAR',processingMode:'live',redirectUrl:'https://c.yoco.com/fixture'});};
    const r=await handlePayments(req(origin,'/api/payments/checkout','POST',body),env,send,now);
    assert.equal(r.status,200);assert.equal(sent.amount,amount);
    for(const [key,fragment] of [['successUrl','return'],['cancelUrl','cancelled'],['failureUrl','failed']])assert.equal(sent[key],`${origin}/#payment-${fragment}-${requestId}`);
    assert.equal(orders.get(requestId).state,'pending');
  }
});

test('retired Yoco membership entry never creates a new charge',async()=>{
  for(const origin of [primary,legacy]){
    const {env,orders}=fixture();let called=false;
    const r=await handlePayments(req(origin,'/api/payments/checkout','POST',{product:'community'}),env,async()=>{called=true;throw Error('must not call Yoco');},now);
    assert.equal(r.status,409);assert.equal((await r.json()).checkoutUrl,'https://ecomsa.store/checkout/community/');
    assert.equal(called,false);assert.equal(orders.size,0);
  }
});
test('cross-origin checkout and untrusted host fail closed, even with forwarded headers',async()=>{
  const {env}=fixture();let sent=false;const send=async()=>{sent=true;throw Error('must not call Yoco');};
  const r=await handlePayments(req(primary,'/api/payments/checkout','POST',{},legacy),env,send,now);assert.equal(r.status,403);
  const evil=req('https://attacker.example','/api/payments/config');evil.headers.set('x-forwarded-host','joinecomsa.co.za');
  assert.equal((await(await handlePayments(evil,env,send,now)).json()).ready,false);assert.equal(sent,false);
});
test('existing payment status and unsigned webhook stay on old host without redirect',async()=>{
  const {env}=fixture();
  const r=await worker.fetch(req(legacy,'/api/payments/yoco-webhook','POST',{}),{...env,ESA_REVAMP_ENABLED:'true'},{});
  assert.equal(r.status,403);assert.equal(r.headers.get('location'),null);
  const status=await worker.fetch(req(legacy,'/api/payments/status?order=fixture'),env,{});
  assert.equal(status.status,404);assert.equal(status.headers.get('location'),null);
});

test('chrome homepage replaces the Shopify migration without changing transactional routes',async()=>{
  const env={ESA_REVAMP_ENABLED:'true',ESA_SHOPIFY_HOME_ENABLED:'true',ASSETS:assets};
  const home=await worker.fetch(new Request(legacy+'/?utm_source=fixture'),env,{});
  assert.equal(home.status,200);
  assert.equal(home.headers.get('cache-control'),'public, max-age=0, must-revalidate');
  const html = await home.text();
  assert.match(html,/data-esa-home/);
  assert.match(html,/data-esa-legacy-routing/);
  assert.doesNotMatch(html,/data-esa-shopify-home|myshopify\.com/);
  for(const [origin,path] of [[legacy,'/checkout/community/'],[legacy,'/checkout/store/'],[legacy,'/done-for-you'],[legacy,'/community/'],[primary,'/']]){
    const response=await worker.fetch(new Request(origin+path),env,{});
    assert.equal(response.status,200);
    assert.doesNotMatch(await response.text(),/data-esa-shopify-home/);
  }
  const legacyHome=await worker.fetch(new Request(legacy+'/?esa_legacy=1'),env,{});
  assert.equal(legacyHome.status,200);
  const legacyHtml=await legacyHome.text();
  assert.match(legacyHtml,/\/esa\/app\.js/);
  assert.doesNotMatch(legacyHtml,/data-esa-home/);
  const head=await worker.fetch(new Request(legacy+'/',{method:'HEAD'}),env,{});
  assert.equal(head.status,200);assert.equal(await head.text(),'');
  assert.equal((await worker.fetch(new Request(legacy+'/',{method:'POST'}),env,{})).status,405);
  const {env:payments}=fixture();
  const webhook=await worker.fetch(req(legacy,'/api/payments/yoco-webhook','POST',{}),{...env,...payments},{});
  assert.equal(webhook.status,403);
  assert.equal(webhook.headers.get('location'),null);
});
