import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {parse,parseFragment,serialize} from 'parse5';
import {blackFridayEnd,blackFridayOffers} from './black-friday.mjs';
const proof=JSON.parse(readFileSync('revamp/leaderboard-proof.json','utf8'));
// The public board shows members who have made real sales. A connected store
// with a few rand of test orders is not a result and reads as a failure.
const boardFloor=1000;
const money=n=>'R'+n.toLocaleString('en-ZA',{minimumFractionDigits:2,maximumFractionDigits:2});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const walk=n=>[n,...(n.childNodes||[]).flatMap(walk)];
const attr=(n,k)=>n.attrs?.find(a=>a.name===k)?.value||'';
const cls=(n,c)=>attr(n,'class').split(' ').includes(c);
const inject=(n,html)=>{if(!n)return;for(const c of parseFragment(html).childNodes){c.parentNode=n;n.childNodes.push(c);}};
const proofCard=(r)=>`<article class="esa-win"><span>${esc(r.role)} · ${esc(r.name)}</span><strong>${money(r.sales)}</strong><p>Lifetime store sales, less refunds · ${r.orders} orders · ${r.stores} ${r.stores===1?'store':'stores'}</p><small>Latest stored sync: ${r.updated}</small></article>`;
const board=`<section class="esa-proof-board" data-esa-marketing="proof"><p class="esa-micro">FROM INSIDE ESA</p><h2>Names. Stores. Actual sales.</h2><p>From the first orders to six figures. This is what our people are building.</p><div class="esa-win-grid">${proof.rows.filter(r=>r.role==='Student'&&r.sales>=boardFloor).map(proofCard).join('')}</div><details><summary>Our own stores are on the board too</summary><div class="esa-win-grid">${proof.rows.filter(r=>r.role!=='Student').map(proofCard).join('')}</div></details><p class="esa-proof-context">Dashboard snapshot checked 6 November 2026. Lifetime totals from connected stores, less recorded refunds; these are not monthly figures. Sync dates differ. Sales are not profit, and results vary. These community examples do not establish which package each person bought.</p></section>`;
const bnpl=`<aside class="esa-split-banner" data-esa-marketing="bnpl"><div><span class="esa-micro">BUY NOW. PAY LATER.</span><h3>Start the work. Spread the cost.</h3><p>You don’t have to pay the full amount upfront when approved for Stitch Pay Later. Choose your package and see your repayment options at checkout.</p><small>Subject to approval and the options offered by Stitch. Payments remain due whether or not your store makes sales. Digital access follows confirmed payment; builds and services follow their delivery terms.</small></div><a href="/buy/">Find my package ↗</a></aside>`;
const popup=`<button class="esa-offer-tab" type="button" data-esa-offer-open data-esa-marketing="offer">Find my next step ↗</button><dialog class="esa-offer-dialog esa-identity-modal" aria-label="Find your next step with ESA" tabindex="-1" data-esa-marketing="offer"><div class="esa-identity-toolbar"><span class="identity-brand">ECOM<span>SA</span></span><button class="esa-offer-dismiss" data-offer-dismiss type="button">Just browsing</button><button class="esa-offer-close" aria-label="Close identity popup" type="button">×</button></div><iframe title="Choose your path: family, career or freedom" data-identity-frame></iframe></dialog>`;
const saleLink=([name,path,code,percent])=>`<li><a href="${esc(path+(path.includes('?')?'&':'?')+'code='+code)}"><span>${esc(name)} <small>${percent} off</small></span><strong aria-hidden="true">↗</strong></a></li>`;
const sale=listing=>`<section class="esa-black-friday" ${listing?'id="black-friday"':''} data-esa-marketing="black-friday" data-sale-end="${blackFridayEnd}" hidden aria-label="Black Friday offers"><p>ECOM SA · BLACK FRIDAY</p><h2>Up to 60% off</h2><p>Pay in full by 30 November 2026, South African time. Full Make Over excluded.</p>${listing?`<ul>${blackFridayOffers.slice(0,5).map(saleLink).join('')}</ul><details><summary>See express builds and launch services</summary><ul>${blackFridayOffers.slice(5).map(saleLink).join('')}</ul></details>`:'<a class="esa-bf-cta" href="/buy/#black-friday">See all Black Friday offers ↗</a>'}</section>`;
const files=['public/buy/index.html',...readdirSync('public/buy',{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>`public/buy/${e.name}/index.html`),...readdirSync('public/esa/chrome').filter(n=>n.endsWith('.txt')&&/^(home|buy|community|done-for-you|checkout|course|store|launch)/.test(n)).map(n=>'public/esa/chrome/'+n),'public/esa/checkout-community.txt','public/esa/community.txt'];
for(const file of new Set(files)){
 let html=readFileSync(file,'utf8');if(html.includes('http-equiv="refresh"'))continue;
 const doc=parse(html);
 // Idempotent even where a generated output is also the next build's input.
 for(const n of walk(doc))if(attr(n,'data-esa-marketing')&&n.parentNode)n.parentNode.childNodes=n.parentNode.childNodes.filter(c=>c!==n);
 const nodes=walk(doc),head=nodes.find(n=>n.tagName==='head'),body=nodes.find(n=>n.tagName==='body'),main=nodes.find(n=>n.tagName==='main');
 if(!main)continue;
 inject(head,'<link data-esa-marketing="assets" rel="stylesheet" href="/esa/chrome/proof-offer.css"><script data-esa-marketing="assets" src="/esa/chrome/proof-offer.js" defer></script>');
 const isHome=file.endsWith('/home.txt'),isListing=file==='public/buy/index.html'||file.endsWith('/buy.txt');
 if(isHome||isListing){
   const target=nodes.find(n=>isHome?attr(n,'id')==='esa-offers-home':cls(n,'purchase-intro'));
   const container=isHome?(target?.childNodes.find(n=>cls(n,'esa-wrap'))||target):target;
   if(container){const [panel]=parseFragment(sale(isListing)).childNodes;panel.parentNode=container;container.childNodes.unshift(panel);}
 }
 if(isHome){const hero=nodes.find(n=>cls(n,'esa-hero-inner'));inject(hero,'<p class="esa-hero-pay" data-esa-marketing="hero"><strong>Buy now. Pay later.</strong> Start with less upfront through Stitch, subject to approval.</p>');
   // The offers now sit lower on the page, so the sale is announced in the hero.
   inject(hero,`<a class="esa-hero-sale" data-esa-marketing="hero-sale" data-sale-end="${blackFridayEnd}" hidden href="#esa-offers-home">Black Friday: up to 60% off until 30 November <span aria-hidden="true">↓</span></a>`);const offers=nodes.find(n=>attr(n,'id')==='esa-offers-home');inject(offers,bnpl);
   // Proof sits together: the member board follows the screenshots, before the price.
   inject(nodes.find(n=>attr(n,'id')==='esa-results-home')||offers,board);}
 else {inject(main,bnpl);if(isListing||file.includes('done-for-you'))inject(main,board);else{
  let tier=attr(nodes.find(n=>n.tagName==='form')||{},'data-member-tier')||(file.match(/(?:buy-|checkout-)([^/]+)\.txt$/)?.[1])||file.split('/').at(-2);
  const index={community:2,course:3,store:4,'store-5000':5,launch:6,'store-review':2};const row=proof.rows[index[tier]??3];
  const target=nodes.find(n=>cls(n,'checkout-details'))||main;
  inject(target,`<aside class="esa-package-proof" data-esa-marketing="package"><p class="esa-micro">A WIN FROM OUR COMMUNITY</p>${proofCard(row)}<small>Lifetime sales less refunds, not profit. An ESA community example, not a promise or a claim that this person bought this package.</small></aside>`);
 }}
 // Put individual wins beside package choices without implying package attribution.
 const placed=new Set();
 for(const price of nodes.filter(n=>attr(n,'data-tier-price'))){
   const tier=attr(price,'data-tier-price');let card=price;
   while(card&&!['article','li'].includes(card.tagName))card=card.parentNode;
   if(!card||placed.has(card))continue;placed.add(card);
   const row=proof.rows[({community:2,course:3,store:4,'store-5000':5,launch:6,'store-review':2})[tier]??3];
   inject(card,`<p class="esa-card-win" data-esa-marketing="card">Inside ESA: <strong>${esc(row.name)} · ${money(row.sales)}</strong><small>Lifetime store sales less refunds · synced ${row.updated}. Community example; results vary.</small></p>`);
 }
 // Keep purchase forms interruption-free. Buyers can reopen the offer on listing pages.
 if(!nodes.some(n=>n.tagName==='form'&&cls(n,'member-payment-form')))inject(body,popup);
 writeFileSync(file,serialize(doc));
}
console.log('Applied connected sales proof, Pay Later messaging and three-card offer.');
