import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require('C:/Users/User/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const browser=await chromium.launch({channel:'msedge',headless:true});
try {
 const page=await browser.newPage({extraHTTPHeaders:{'x-esa-preview-host':'ecomsa.store'}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 for(const pattern of ['**/esa/track.js*','**/storefront-traffic.js*','**/connect.facebook.net/**'])await page.route(pattern,r=>r.fulfill({body:'',contentType:'text/javascript'}));
 await page.route('**/api/buy**',r=>r.fulfill({json:{available:true,products:[{tier:'community',amount:104900},{tier:'store',amount:250000},{tier:'complete',amount:499900},{tier:'ads',amount:100000}]}}));
 for(const width of [360,390,768,1440]){
  await page.setViewportSize({width,height:900});
  for(const path of ['/','/community/','/done-for-you','/checkout/community/','/checkout/store/','/checkout/complete/']){
   await page.goto('http://127.0.0.1:4319'+path);await page.locator('h1').waitFor();
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${path} overflow ${width}`);
   assert.equal(await page.locator('h1').count(),1);
   if(path==='/'){
    await page.waitForFunction(()=>document.querySelector('[data-community-price]').textContent.includes('1'));
    assert.match(await page.locator('h1').textContent(),/Start your online business/);
    await page.getByRole('tab',{name:'E-commerce in SA'}).click();assert.ok(await page.locator('#sa-video').isVisible());
    await page.getByRole('tab',{name:'Meet Joshua'}).click();
    const box=await page.locator('#josh-video video').boundingBox();assert.ok(box.y+box.height<900);
    assert.ok((await page.locator('a[href*="joinecomsa.co.za/store-build/"]').first().getAttribute('href')).startsWith('https://joinecomsa.co.za/'));
    if([390,1440].includes(width))await page.screenshot({path:`.wrangler/affordable-home-${width}.png`,fullPage:true});
   }
   if(path.startsWith('/checkout/'))assert.ok(await page.locator('[data-member-tier]').count());
  }
 }
 await page.goto('http://127.0.0.1:4319/?utm_source=facebook&fbclid=qa');
 assert.match(await page.locator('a[href*="joinecomsa.co.za/store-build/"]').first().getAttribute('href'),/utm_source=facebook/);
 await page.route('**/api/buy**',r=>r.fulfill({status:503,json:{}}));
 await page.goto('http://127.0.0.1:4319/');await page.waitForFunction(()=>document.querySelector('[data-community-price]').textContent==='Check price with ESA');
 assert.deepEqual(errors,[]);
 console.log('PASS affordable homepage, 24 responsive journey checks, video tabs, current catalog pricing, price failure state and cross-domain campaign links.');
} finally {await browser.close();}
