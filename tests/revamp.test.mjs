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
    if (path==='/') {
      assert.match(html,/src="\/esa\/growth\/site.js\?v=20261002-split"/);
      assert.match(html,/data-community-price/);
    } else {
      assert.match(html,/facebook-domain-verification/);
      assert.match(html,/src="\/esa\/app.js\?v=20261001-speed"/);
      assert.match(html,/<style data-esa-critical>/);
      assert.match(html,new RegExp('https://ecomsa.store'+path.replaceAll('/','\\/')));
    }
  }
  const home=await(await request('/')).text();assert.match(home,/Real stores\. Real work/);assert.match(home,/Start your online business/);assert.ok(home.indexOf('Explore the community')<home.indexOf('class="watch"'));assert.match(home,/\/esa\/media\/ecom-sa-intro-light.mp4/);assert.match(home,/poster="\/esa\/media\/ecom-sa-intro-poster.jpg"/);assert.doesNotMatch(home,/<video[^>]*autoplay/);
});
test('Preserved community-era page keeps live pricing and the Mastermind ad destination',async()=>{
  const home=await(await request('/esa/home.txt')).text();
  assert.match(home,/<a class="header-cta" href="\/checkout\/community\/">Get Community Access/);
  assert.match(home,/Get Community Access — <span data-tier-price="community">/);
  assert.doesNotMatch(home,/Not ready\? Start with a live Mastermind/);
  assert.match(home,/href="\/done-for-you">Build My Store/);
  const hero=home.slice(home.indexOf('<section class="hero hero-home">'),home.indexOf('<div class="slim-strip">'));
  assert.ok(hero.indexOf('Get Community Access — <span')>=0);
  assert.doesNotMatch(hero,/Beginner-friendly lessons|WhatsApp \+ Discord access|class="micro-row"/);
  assert.match(hero,/href="\/checkout\/community\/"/);
  const mastermind=await(await request('/mastermind/')).text();
  assert.match(mastermind,/href="\/checkout\/mastermind\/"/);
  const js=await(await request('/esa/app.js')).text();
  assert.ok(js.includes("home:['R849 once off','Get Community Access','checkout-community']"));
});
test('Historical links preserve campaign parameters and route to the new Mastermind',async()=>{
  for(const path of ['/mastermind','/masterminds']){
    const r=await request(path+'?utm_source=fixture');assert.equal(r.status,308);assert.equal(r.headers.get('location'),'https://ecomsa.store/mastermind/?utm_source=fixture');
  }
  // "Webinars" means the free Tuesday webinar, not the paid Mastermind.
  const webinars=await request('/webinars?utm_source=fixture');assert.equal(webinars.status,308);assert.equal(webinars.headers.get('location'),'https://ecomsa.store/webinar/?utm_source=fixture');
  assert.equal((await request('/','POST')).status,405);
  assert.equal((await request('/','HEAD')).status,200);
});
test('Preserved community-era page retains direct WhatsApp and the owner number',async()=>{
  const home=await(await request('/esa/home.txt')).text();
  const match=home.match(/class="cta secondary whatsapp-direct" href="([^"]+)"/);
  assert.ok(match);const url=new URL(match[1]);assert.equal(url.origin,'https://wa.me');assert.equal(url.pathname,'/27812705358');
  assert.equal(url.searchParams.get('text'),'Hi Joshua, I saw Ecom SA and want to start an online store. Can we chat?');
  assert.match(home,/Chat with me on WhatsApp/);assert.match(home,/href="tel:\+27812705358"/);assert.match(home,/081 270 5358/);
  assert.ok(home.indexOf('Get Community Access — <span')<home.indexOf('Chat with me on WhatsApp'));
});
test('Both checkouts are real Yoco forms, not simulations; public assets contain no invites',async()=>{
  for(const [path,price]of [['/checkout/mastermind/','R399'],['/checkout/community/','data-member-tier="community"'],['/checkout/store/','data-member-tier="store"'],['/checkout/complete/','data-member-tier="complete"'],['/checkout/ads/','data-member-tier="ads"']]){
    const html=await(await request(path)).text();assert.ok(html.includes(price));assert.match(html,/Continue to Yoco/);assert.match(html,/purchase-consent/);assert.ok(!html.includes('Simulate the next step'));
  }
  const js=await(await request('/esa/app.js')).text();assert.match(js,/2082331702411905/);assert.ok(!js.includes('MGrmXHGJmk'));assert.ok(!js.includes('KGxjgExeOGJ0vsmQngdFlE'));
});
