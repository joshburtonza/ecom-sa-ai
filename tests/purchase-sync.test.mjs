import test from 'node:test';
import assert from 'node:assert/strict';
import {Miniflare} from 'miniflare';
import {readFileSync,readdirSync} from 'node:fs';
import {handlePayments} from '../worker/payments.ts';
import {signature,handleSync} from '../worker/member-sync.ts';
test('real D1 checkout, signed Yoco confirmation, durable access sync and recovery',async()=>{
 const mf=new Miniflare({modules:true,script:'export default {fetch(){return new Response("fixture")}}',compatibilityDate:'2026-05-22',d1Databases:['DB']});
 try{
 const DB=await mf.getD1Database('DB');for(const f of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())for(const part of readFileSync('drizzle/'+f,'utf8').split('--> statement-breakpoint'))if(part.trim())await DB.prepare(part.trim()).run();
 const webhookBytes=new TextEncoder().encode('fixture-only-yoco-secret-123456789');
 const env={DB,YOCO_SECRET_KEY:'sk_live_fixture',YOCO_WEBHOOK_SECRET:'whsec_'+Buffer.from(webhookBytes).toString('base64'),ESA_PAYMENTS_MODE:'live',ESA_PAYMENT_ORIGIN:'https://joinecomsa.co.za',ESA_TERMS_VERSION:'2026-09-08',ESA_COMMUNITY_DISCORD_URL:'https://discord.gg/fixture',ESA_COMMUNITY_WHATSAPP_URL:'https://chat.whatsapp.com/fixture',ESA_MEMBER_SYNC_KEY:'fixture-only-sync-abcdefghijklmnopqrstuvwxyz'};
 const owner=crypto.randomUUID(),id=crypto.randomUUID();
 const request=body=>new Request('https://joinecomsa.co.za/api/payments/checkout',{method:'POST',headers:{origin:'https://joinecomsa.co.za',cookie:'esa_checkout='+owner,'content-type':'application/json'},body:JSON.stringify(body)});
 const input={requestId:id,product:'community',name:'Test Buyer',whatsapp:'+27 811 111 111',email:'fixture@example.test',acceptTerms:true,termsVersion:env.ESA_TERMS_VERSION};
 let paymentCalls=0,grants=0,bridgeFails=true;
 const send=async(url,init)=>{
  if(url==='https://payments.yoco.com/api/checkouts'){paymentCalls++;return Response.json({id:'ch_fixture',amount:84900,currency:'ZAR',processingMode:'live',redirectUrl:'https://c.yoco.com/fixture'});}
  assert.equal(url,'https://members.joinecomsa.co.za/api/payment-access');if(bridgeFails)return Response.json({}, {status:503});grants++;return Response.json({ok:true});
 };
 for(const invalid of [{name:''},{name:'  '},{email:''},{email:'invalid'},{whatsapp:undefined},{whatsapp:''},{whatsapp:'   '},{whatsapp:'-------'},{whatsapp:'123'},{whatsapp:'1234567890123456'}]) {
  assert.equal((await handlePayments(request({...input,...invalid}),env,send)).status,400);
  assert.equal(paymentCalls,0,'Incomplete buyer details must not reach Yoco');
 }

 assert.equal((await handlePayments(request(input),env,send)).status,200);
 const row=await DB.prepare('SELECT * FROM esa_payment_orders WHERE id=?').bind(id).first();assert.equal(row.buyer_name,input.name);assert.equal(row.whatsapp,input.whatsapp);assert.equal(row.state,'pending');
 const event={id:'evt_fixture',type:'payment.succeeded',payload:{id:'pay_fixture',metadata:{checkoutId:'ch_fixture'},amount:84900,currency:'ZAR',mode:'live',status:'succeeded'}};
 const webhook=async(e)=>{const raw=JSON.stringify(e),stamp=String(Math.floor(Date.now()/1000));const key=await crypto.subtle.importKey('raw',webhookBytes,{name:'HMAC',hash:'SHA-256'},false,['sign']);const sig=Buffer.from(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(`delivery.${stamp}.${raw}`))).toString('base64');return new Request('https://joinecomsa.co.za/api/payments/yoco-webhook',{method:'POST',headers:{'webhook-id':'delivery','webhook-timestamp':stamp,'webhook-signature':'v1,'+sig},body:raw});};
 assert.equal((await handlePayments(await webhook({...event,payload:{...event.payload,amount:1}}),env,send)).status,409);
 assert.equal((await handlePayments(await webhook(event),env,send)).status,503);
 assert.equal((await DB.prepare('SELECT state FROM esa_payment_orders WHERE id=?').bind(id).first()).state,'paid');assert.equal(grants,0);
 const syncReq=async(body)=>{const raw=JSON.stringify(body),stamp=String(Date.now());return new Request('https://joinecomsa.co.za/api/payments/member-sync',{method:'POST',headers:{'x-esa-time':stamp,'x-esa-signature':await signature(env.ESA_MEMBER_SYNC_KEY,'/api/payments/member-sync',stamp,raw)},body:raw});};
 assert.equal((await handleSync(new Request('https://joinecomsa.co.za/api/payments/member-sync',{method:'POST',body:'{}'}),env)).status,401);
 assert.equal((await(await handleSync(await syncReq({action:'pending'}),env)).json()).orders.length,1);
 bridgeFails=false;assert.equal((await handlePayments(await webhook(event),env,send)).status,200);assert.equal(grants,1);
 await handlePayments(await webhook(event),env,send);assert.equal(grants,1);
 assert.equal((await(await handleSync(await syncReq({action:'pending'}),env)).json()).orders.length,0);
 // The browser cannot retrieve buyer contact details from the public status endpoint.
 const status=await handlePayments(new Request('https://joinecomsa.co.za/api/payments/status?order='+id,{headers:{cookie:'esa_checkout='+owner}}),env,send);
 const publicData=await status.json();assert.equal(publicData.email,undefined);assert.equal(publicData.whatsapp,undefined);
 }finally{await mf.dispose();}
});
