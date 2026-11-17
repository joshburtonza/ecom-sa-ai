import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
import worker from '../dist/server/index.js';

await build({entryPoints:['worker/sales-leads.ts'],bundle:true,platform:'node',format:'esm',outfile:'.wrangler/growth-leads-test.mjs'});
const {handleSalesLead,nextWebinar}=await import('../.wrangler/growth-leads-test.mjs');
const database=new DatabaseSync(':memory:');
database.exec(readFileSync('drizzle/0003_secret_karma.sql','utf8'));
const db = {
 prepare(sql) {
  return {
   bind(...values) {
    return {
     async run() {
      const r = database.prepare(sql).run(...values);
      return {meta:{changes:Number(r.changes)}};
     },
     async first() {
      return database.prepare(sql).get(...values) ?? null;
     },
    };
   },
  };
 },
};
const env={ASSETS:{async fetch(req){try{return new Response(readFileSync('public'+new URL(req.url).pathname));}catch{return new Response('Not found',{status:404});}}},ESA_REVAMP_ENABLED:'true'};
const payload={kind:'consultation',name:'Test Applicant',email:'qa@example.test',phone:'+27820000000',stage:'idea',budget:'fixed-package',notes:'Test',contactConsent:true,marketingConsent:false};
const request=(value=payload,origin='https://joinecomsa.co.za',ip='test-a')=>new Request('https://joinecomsa.co.za/api/sales-leads',{method:'POST',headers:{origin,'content-type':'application/json','cf-connecting-ip':ip},body:JSON.stringify(value)});
test('Webinar schedule is Tuesday 19:00 SAST and rolls over when the session starts',()=>{
 assert.equal(nextWebinar(new Date('2026-10-01T10:00:00Z')),'2026-10-06T17:00:00.000Z');
 assert.equal(nextWebinar(new Date('2026-10-06T16:59:59Z')),'2026-10-06T17:00:00.000Z');
 assert.equal(nextWebinar(new Date('2026-10-06T17:00:00Z')),'2026-10-13T17:00:00.000Z');
});
test('Consultation saves a durable enquiry, optional marketing and bounded campaign attribution',async()=>{
 const r=await handleSalesLead(request({...payload,attribution:{utm_source:'meta',unexpected:'ignored'}}),db);assert.equal(r.status,201);const value=await r.json();
 const row=database.prepare('SELECT * FROM esa_sales_leads WHERE id=?').get(value.id);
 assert.equal(row.email,'qa@example.test');assert.equal(row.marketing_consent,0);assert.equal(row.event_at,null);assert.deepEqual(JSON.parse(row.attribution),{utm_source:'meta'});assert.equal(row.ip_hash.length,64);
});
test('Webinar registration stores a session and explicit opt-in without requiring a build budget',async()=>{
 const r=await handleSalesLead(request({...payload,kind:'webinar',stage:'',budget:'',marketingConsent:true}),db);assert.equal(r.status,201);const value=await r.json();assert.ok(value.eventAt);assert.equal(database.prepare('SELECT marketing_consent FROM esa_sales_leads WHERE id=?').get(value.id).marketing_consent,1);
});
test('Each webinar sign-up gets the next seat for its session, and booking twice keeps the seat',async()=>{
 const book=async(email,ip)=>(await handleSalesLead(request({...payload,kind:'webinar',stage:'',budget:'',email},'https://joinecomsa.co.za',ip),db)).json();
 const first=await book('seat-a@example.test','seat-1'),second=await book('seat-b@example.test','seat-2'),again=await book('SEAT-A@example.test','seat-3');
 assert.ok(Number.isInteger(first.seat)&&first.seat>0);
 assert.equal(second.seat,first.seat+1);
 assert.equal(again.seat,first.seat);
 assert.equal(again.eventAt,first.eventAt);
});
test('A seat that cannot be counted never stops the registration',async()=>{
 const noCount={prepare(sql){const real=db.prepare(sql);return{bind(...values){const bound=real.bind(...values);return{run:bound.run,async first(){throw new Error('unavailable');}};}};}};
 const r=await handleSalesLead(request({...payload,kind:'webinar',stage:'',budget:'',email:'seat-c@example.test'},'https://joinecomsa.co.za','seat-4'),noCount);
 assert.equal(r.status,201);assert.equal((await r.json()).seat,null);
});
test('Bad origin, missing consent, invalid inputs, oversized bodies and honeypots are rejected',async()=>{
 assert.equal((await handleSalesLead(request(payload,'https://evil.test'),db)).status,403);
 for(const change of [{contactConsent:false},{email:'invalid'},{phone:'abc'},{budget:'free'},{website:'spam'}])assert.equal((await handleSalesLead(request({...payload,...change}),db)).status,400);
 assert.equal((await handleSalesLead(request({...payload,notes:'x'.repeat(9000)}),db)).status,413);
 assert.equal((await handleSalesLead(new Request('https://joinecomsa.co.za/api/sales-leads'),db)).status,405);
});
test('Database quota rejects the ninth submission from one daily network hash',async()=>{
 for(let i=0;i<8;i++)assert.equal((await handleSalesLead(request(payload,'https://joinecomsa.co.za','quota-ip'),db)).status,201);
 assert.equal((await handleSalesLead(request(payload,'https://joinecomsa.co.za','quota-ip'),db)).status,429);
});
test('Premium routes work on the premium domain and preserve legacy checkouts',async()=>{
 for(const domain of ['https://joinecomsa.co.za'])for(const path of ['/','/store-build/','/done-for-you','/webinar/','/growth-privacy/']){
  const r=await worker.fetch(new Request(domain+path),env,{});assert.equal(r.status,200);const html=await r.text();assert.equal((html.match(/<h1[ >]/g)||[]).length,1);assert.match(html,/track(?:-[a-zA-Z0-9]+)?\.js/);assert.doesNotMatch(html,/autoplay/);
 }
 for(const path of ['/checkout/community/','/checkout/store/','/checkout/complete/'])assert.equal((await worker.fetch(new Request('https://joinecomsa.co.za'+path),env,{})).status,200);
});
test('The free webinar and its privacy notice are served on ecomsa.store too, with one canonical address',async()=>{
 // joinecomsa.co.za pages pass through Cloudflare's HTMLRewriter, which Node lacks, so only the redirects are checked there.
 for(const domain of ['https://ecomsa.store'])for(const path of ['/webinar/','/growth-privacy/']){
  const r=await worker.fetch(new Request(domain+path+'?utm_source=fb&fbclid=test'),env,{});
  assert.equal(r.status,200,domain+path);const html=await r.text();
  assert.equal((html.match(/<h1[ >]/g)||[]).length,1,domain+path);
  assert.ok(html.includes(`<link rel="canonical" href="https://joinecomsa.co.za${path}">`),domain+path);
  if(path==='/webinar/')assert.match(html,/<form data-webinar-form/);
 }
 // Short and older addresses land on the webinar on the host they were typed on.
 for(const [domain,path] of [['https://ecomsa.store','/webinar'],['https://ecomsa.store','/webinars'],['https://ecomsa.store','/webinars/'],['https://joinecomsa.co.za','/webinars']]){
  const r=await worker.fetch(new Request(domain+path+'?utm_source=fb'),env,{});
  assert.equal(r.status,308,domain+path);assert.equal(r.headers.get('location'),domain+'/webinar/?utm_source=fb');
 }
 // A sign-up made on ecomsa.store is accepted.
 const r=await handleSalesLead(request({...payload,kind:'webinar',stage:'',budget:'',email:'store-host@example.test'},'https://ecomsa.store','store-host'),db);
 assert.equal(r.status,201);
});
test('Premium homepage leads with business setup without changing scope or prices',async()=>{
 const html=await(await worker.fetch(new Request('https://joinecomsa.co.za/'),env,{})).text();
 assert.match(html,/<h1>Your business\.<br> Built for you\.<\/h1>/);
 assert.match(html,/ESA handles your agreed online business setup/);
 assert.match(html,/Business in a Box: <strong>R10,000<\/strong>/);
 assert.match(html,/<h2>Real businesses\. Real work\.<\/h2>/);
 assert.match(html,/Get a business-setup quote/);
 assert.match(html,/Scope agreed before payment/);
 assert.doesNotMatch(html,/Your Shopify store\.|Get a store-build quote/);
 const affordable=await(await worker.fetch(new Request('https://ecomsa.store/'),env,{})).text();assert.match(affordable,/You have always/);
});
test('Affordable host has its own homepage, starter offers and unchanged checkouts',async()=>{
 for(const path of ['/','/community/','/done-for-you','/done-for-you/','/checkout/store/','/checkout/complete/','/checkout/community/']){
  const r=await worker.fetch(new Request('https://ecomsa.store'+path+'?fbclid=test'),env,{});
  assert.equal(r.status,200);const html=await r.text();assert.match(html,/rel="canonical" href="https:\/\/ecomsa.store/);
  assert.match(html,/track(?:-[a-zA-Z0-9]+)?\.js/);
  if(path==='/')assert.match(html,/You have always/);
  if(path==='/done-for-you')assert.match(html,/R3,500/);
 }
 for(const path of ['/store-build/']){
  const r=await worker.fetch(new Request('https://ecomsa.store'+path+'?utm_source=fb&fbclid=test'),env,{});
  assert.equal(r.status,307);assert.equal(r.headers.get('location'),'https://joinecomsa.co.za'+path+'?utm_source=fb&fbclid=test');
 }
 const r=await worker.fetch(new Request('https://ecomsa.store/',{method:'POST'}),env,{});assert.equal(r.status,405);
 const sitemap=await(await worker.fetch(new Request('https://ecomsa.store/sitemap.xml'),env,{})).text();assert.match(sitemap,/https:\/\/ecomsa.store\/done-for-you/);assert.doesNotMatch(sitemap,/joinecomsa.co.za|checkout/);
 const www=await worker.fetch(new Request('https://www.ecomsa.store/?fbclid=preserved'),env,{});assert.equal(www.headers.get('location'),'https://ecomsa.store/?fbclid=preserved');
});
