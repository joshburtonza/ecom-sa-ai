import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require('C:/Users/User/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/esa/track.js*',r=>r.fulfill({body:'',contentType:'text/javascript'}));
 await page.route('**/storefront-traffic.js*',r=>r.fulfill({body:'',contentType:'text/javascript'}));
 await page.route('**/connect.facebook.net/**',r=>r.fulfill({body:'',contentType:'text/javascript'}));
 for(const width of [360,390,768,1440]){
  await page.setViewportSize({width,height:900});
  for(const path of ['/','/store-build/','/webinar/','/growth-privacy/']){
   await page.goto('http://127.0.0.1:4319'+path);await page.locator('h1').waitFor();
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${path} overflow ${width}`);
   assert.equal(await page.locator('h1').count(),1);
   assert.equal(await page.locator('video[autoplay]').count(),0);
   if(path==='/'||path==='/store-build/'){
    const player=await page.locator('#josh-video video').boundingBox();
    assert.ok(player.y+player.height<900,'Primary video must fit in the opening viewport');
    assert.ok(player.width>=Math.min(width*.7,590),'Video should remain inspectable');
    await page.getByRole('tab',{name:'E-commerce in SA'}).click();
    assert.equal(await page.locator('#sa-video').isVisible(),true);
    assert.equal(await page.locator('#josh-video').isVisible(),false);
    await page.getByRole('tab',{name:'E-commerce in SA'}).press('ArrowLeft');
    assert.equal(await page.locator('#josh-video').isVisible(),true);
   }
   for(const input of await page.locator('input:not([type=checkbox]):not([name=website]),select,textarea').all()){const box=await input.boundingBox();assert.ok(box.width>=200);}
   for(const img of await page.locator('img[src]:visible').all()){await img.scrollIntoViewIfNeeded();await img.evaluate(el=>el.decode());assert.ok(await img.evaluate(el=>el.naturalWidth>0));}
   await page.evaluate(()=>scrollTo(0,0));
   if([390,1440].includes(width))await page.screenshot({path:`.wrangler/growth-${path==='/'?'home':path.split('/')[1]}-${width}.png`,fullPage:true});
  }
 }
 await page.setViewportSize({width:390,height:900});await page.goto('http://127.0.0.1:4319/');
 for(const tab of ['Meet Joshua','E-commerce in SA']){
  await page.getByRole('tab',{name:tab,exact:false}).click();
  const video=page.locator('[role=tabpanel]:visible video');
  await video.evaluate(async el=>{el.muted=true;await el.play();});
  await page.waitForFunction(()=>{const v=document.querySelector('[role=tabpanel]:not([hidden]) video');return v.readyState>=2&&v.currentTime>.3;},{},{timeout:30000});
  assert.equal(await video.evaluate(el=>{const c=document.createElement('canvas');c.width=64;c.height=36;const ctx=c.getContext('2d');ctx.drawImage(el,0,0,64,36);const pixels=ctx.getImageData(0,0,64,36).data;return pixels.some((v,i)=>i%4!==3&&v>30);}),true,'Decoded video must not be black');
  await video.evaluate(el=>el.pause());
 }
 await page.getByRole('button',{name:'Open navigation'}).click();assert.equal(await page.locator('#mobile-nav').isVisible(),true);await page.keyboard.press('Escape');assert.equal(await page.locator('#mobile-nav').isVisible(),false);
 await page.goto('http://127.0.0.1:4319/?utm_source=meta&utm_campaign=test');await page.locator('.hero .button').click();assert.ok(page.url().includes('utm_source=meta'));
 await page.locator('[name=name]').fill('QA Build');await page.locator('[name=email]').fill('build@example.test');await page.locator('[name=phone]').fill('+27820000000');await page.locator('[name=stage]').selectOption('idea');await page.locator('[name=budget]').selectOption('15-20');await page.locator('[name=contactConsent]').check();
 await page.getByRole('button',{name:'Send my details'}).click();await page.getByRole('button',{name:'Enquiry saved',exact:true}).waitFor();assert.match(await page.locator('.form-message').textContent(),/enquiry is saved/);
 await page.goto('http://127.0.0.1:4319/webinar/');await page.locator('[name=name]').fill('QA Webinar');await page.locator('[name=email]').fill('webinar@example.test');await page.locator('[name=phone]').fill('+27820000000');await page.locator('[name=contactConsent]').check();await page.getByRole('button',{name:'Register free',exact:false}).click();await page.getByRole('button',{name:'Registration saved'}).waitFor();assert.ok(await page.locator('a[download="esa-webinar.ics"]').count());assert.ok(await page.getByRole('link',{name:'Invite a buddy'}).count());
 await page.goto('http://127.0.0.1:4319/webinar/');await page.route('**/api/sales-leads',r=>r.fulfill({status:503,json:{error:'Please try again.'}}));await page.locator('[name=name]').fill('Retained Name');await page.locator('[name=email]').fill('retry@example.test');await page.locator('[name=phone]').fill('+27820000000');await page.locator('[name=contactConsent]').check();await page.getByRole('button',{name:'Register free',exact:false}).click();await page.locator('.form-message.error').waitFor();assert.equal(await page.locator('[name=name]').inputValue(),'Retained Name');assert.equal(await page.getByRole('button',{name:'Register free',exact:false}).isEnabled(),true);
 assert.deepEqual(errors,[]);console.log('PASS 16 responsive page checks, mobile navigation, attributed build enquiry, real local webinar registration, calendar/buddy actions and retry state. No production leads or analytics emitted.');
}finally{await browser.close();}
