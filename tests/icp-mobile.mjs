import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require('C:/Users/User/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const routes={'/':'home','/community/':'community','/done-for-you':'done-for-you','/mastermind/':'mastermind','/contact/':'contact','/checkout/community/':'checkout-community','/checkout/store/':'checkout-store','/checkout/complete/':'checkout-complete','/checkout/ads/':'checkout-ads','/checkout/mastermind/':'checkout-mastermind','/checkout/mentorship/':'checkout-mentorship'};
const server=createServer((req,res)=>{try{
 const path=new URL(req.url,'http://localhost').pathname;
 const fastFiles={'/':'index.html','/done-for-you':'done-for-you.html'};
 const file=routes[path]?(process.argv.includes('--fast')?'public/'+(fastFiles[path]||path.slice(1)+'index.html'):'public/esa/'+routes[path]+'.txt'):'public'+path;
 if(path.includes('..'))throw Error();
 res.setHeader('Content-Type',routes[path]?'text/html':path.endsWith('.js')?'text/javascript':path.endsWith('.css')?'text/css':path.endsWith('.jpg')?'image/jpeg':'application/octet-stream');
 res.end(readFileSync(file));
}catch{res.writeHead(404);res.end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
 const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/buy**',r=>r.fulfill({json:{available:true,amount:84900,products:[{tier:'community',amount:84900},{tier:'store',amount:250000},{tier:'complete',amount:499900},{tier:'ads',amount:100000}]}}));
 // Analytics is not part of this copy preview and must not emit test visits.
 await page.route('**/esa/track.js*',r=>r.fulfill({body:'',contentType:'text/javascript'}));
 for(const width of [390,1440]){
  await page.setViewportSize({width,height:900});
  for(const [path,name] of Object.entries(routes)){
   await page.goto(`http://127.0.0.1:${server.address().port}${path}`,{waitUntil:'domcontentloaded'});
   await page.locator('h1').waitFor();
   if(await page.locator('[data-tier-price]').count())await page.waitForFunction(()=>[...document.querySelectorAll('[data-tier-price]')].every(e=>e.textContent.startsWith('R')));
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${name} overflow at ${width}`);
   if(['home','community','done-for-you'].includes(name))await page.screenshot({path:`.wrangler/icp-${name}-${width}.png`,fullPage:true});
  }
 }
 assert.deepEqual(errors,[]);
 console.log('PASS 11 purchase-journey pages at mobile and desktop widths; no horizontal overflow or script errors');
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
