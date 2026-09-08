import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import worker from '../dist/server/index.js';
const env={ESA_REVAMP_ENABLED:'true',ASSETS:{async fetch(req){try{return new Response(await readFile(new URL('../public'+new URL(req.url).pathname,import.meta.url)));}catch{return new Response('Not found',{status:404});}}}};
const request=(path,method='GET')=>worker.fetch(new Request('https://ecomsa.store'+path,{method}),env,{waitUntil(){}});
test('Public revamp routes return the approved content with working internal destinations',async()=>{
  for(const path of ['/','/mastermind/','/community/','/done-for-you','/contact/','/terms/','/checkout/mastermind/','/checkout/community/','/checkout/store/','/checkout/mentorship/']){
    const response=await request(path);assert.equal(response.status,200,path);
    const html=await response.text();assert.equal((html.match(/<h1[ >]/g)||[]).length,1,path);
    assert.ok(!html.includes('DRAFT DISCLOSURES'),path);assert.ok(!html.includes('PROPOSAL · NOT LIVE'),path);
    assert.ok(!html.includes('href="#checkout-'),path);assert.ok(!html.includes('/esa//esa/'),path);
    assert.match(html,/facebook-domain-verification/);assert.match(html,/src="\/esa\/app.js"/);
    assert.match(html,new RegExp('https://ecomsa.store'+path.replaceAll('/','\\/')));
  }
  const home=await(await request('/')).text();assert.match(home,/Community <em>wins/);assert.match(home,/Tired of just/);assert.match(home,/\/esa\/media\/ecom-sa-intro.mp4/);
});
test('Historical links preserve campaign parameters and route to the new Mastermind',async()=>{
  for(const path of ['/mastermind','/masterminds','/webinars']){
    const r=await request(path+'?utm_source=fixture');assert.equal(r.status,308);assert.equal(r.headers.get('location'),'https://ecomsa.store/mastermind/?utm_source=fixture');
  }
  assert.equal((await request('/','POST')).status,405);
  assert.equal((await request('/','HEAD')).status,200);
});
test('Both checkouts are real Yoco forms, not simulations; public assets contain no invites',async()=>{
  for(const [path,price]of [['/checkout/mastermind/','R399'],['/checkout/community/','R849']]){
    const html=await(await request(path)).text();assert.ok(html.includes(price));assert.match(html,/Continue to Yoco/);assert.match(html,/purchase-consent/);assert.ok(!html.includes('Simulate the next step'));
  }
  const js=await(await request('/esa/app.js')).text();assert.match(js,/2082331702411905/);assert.ok(!js.includes('MGrmXHGJmk'));assert.ok(!js.includes('KGxjgExeOGJ0vsmQngdFlE'));
});
