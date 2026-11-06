import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {parse,parseFragment,serialize} from 'parse5';
const proof=JSON.parse(readFileSync('revamp/leaderboard-proof.json','utf8'));
const money=n=>'R'+n.toLocaleString('en-ZA',{minimumFractionDigits:2,maximumFractionDigits:2});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const walk=n=>[n,...(n.childNodes||[]).flatMap(walk)];
const attr=(n,k)=>n.attrs?.find(a=>a.name===k)?.value||'';
const cls=(n,c)=>attr(n,'class').split(' ').includes(c);
const inject=(n,html)=>{if(!n)return;for(const c of parseFragment(html).childNodes){c.parentNode=n;n.childNodes.push(c);}};
const proofCard=(r)=>`<article class="esa-win"><span>${esc(r.role)} · ${esc(r.name)}</span><strong>${money(r.sales)}</strong><p>Lifetime store sales, less refunds · ${r.orders} orders · ${r.stores} ${r.stores===1?'store':'stores'}</p><small>Latest stored sync: ${r.updated}</small></article>`;
const board=`<section class="esa-proof-board" data-esa-marketing="proof"><p class="esa-micro">FROM INSIDE ESA</p><h2>Names. Stores. Actual sales.</h2><p>From the first orders to six figures. This is what our people are building.</p><div class="esa-win-grid">${proof.rows.filter(r=>r.role==='Student').map(proofCard).join('')}</div><details><summary>Our own stores are on the board too</summary><div class="esa-win-grid">${proof.rows.filter(r=>r.role!=='Student').map(proofCard).join('')}</div></details><p class="esa-proof-context">Dashboard snapshot checked 6 November 2026. Lifetime totals from connected stores, less recorded refunds; these are not monthly figures. Sync dates differ. Sales are not profit, and results vary. These community examples do not establish which package each person bought.</p></section>`;
const bnpl=`<aside class="esa-split-banner" data-esa-marketing="bnpl"><div><span class="esa-micro">BUY NOW. PAY LATER.</span><h3>Start the work. Spread the cost.</h3><p>You don’t have to pay the full amount upfront when approved for Stitch Pay Later. Choose your package and see your repayment options at checkout.</p><small>Subject to approval and the options offered by Stitch. Payments remain due whether or not your store makes sales. Digital access follows confirmed payment; builds and services follow their delivery terms.</small></div><a href="/buy/">Find my package ↗</a></aside>`;
const popup=`<button class="esa-offer-tab" type="button" data-esa-offer-open data-esa-marketing="offer">Reveal 60% off ↗</button><dialog class="esa-offer-dialog" aria-labelledby="esa-offer-title" data-esa-marketing="offer"><button class="esa-offer-close" aria-label="Close offer" type="button">×</button><div class="esa-offer-art"><span>ECOM SA ↗</span><p>Your next move<br>starts here.</p><small>Real stores. Real work.<br>A smaller first step.</small></div><div class="esa-offer-body"><p class="esa-micro">YOUR ESA OFFER</p><h2 id="esa-offer-title">Pick three.<br>Unlock 60% off.</h2><p data-offer-intro>Three cards. One offer. Get 60% off once-off packages when you pay in full.</p><div class="esa-pick-grid" aria-label="Choose three cards">${Array.from({length:9},(_,i)=>`<button type="button" data-pick="${i}" aria-label="Reveal card ${i+1}"><span>↗</span></button>`).join('')}</div><p class="esa-pick-status" role="status" aria-live="polite">0 of 3 revealed</p><div class="esa-offer-choices" hidden><h3>What’s holding you back?</h3><button data-choice="course">I’m starting from scratch</button><button data-choice="community">I bought a course. I’m still stuck.</button><button data-choice="store-5000">Work and family leave me no time</button><button data-choice="store-review">My store needs a fresh pair of eyes</button></div><div class="esa-offer-result" hidden><p class="esa-micro">60% OFF UNLOCKED</p><h3 data-recommend></h3><p data-recommend-copy></p><p class="esa-offer-code">Your code: <strong>NEXTMOVE60</strong></p><a class="esa-offer-go" href="/buy/">Use my 60% offer ↗</a><a class="esa-offer-all" href="/buy/?code=NEXTMOVE60">Compare all packages instead</a><a class="esa-offer-bnpl" href="/buy/?payment=pay-later">Pay Later at the normal price →</a><p>Prefer Pay Later? Choose it at the normal package price, subject to approval.</p></div><small class="esa-offer-terms">Pay in full for 60% off. Pay Later uses the normal package price. Monthly We Run It excluded. One code per checkout; offers do not stack. Guaranteed offer.</small></div></dialog>`;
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
 if(isHome){const hero=nodes.find(n=>cls(n,'esa-hero-inner'));inject(hero,'<p class="esa-hero-pay" data-esa-marketing="hero"><strong>Buy now. Pay later.</strong> Start with less upfront through Stitch, subject to approval.</p>');const offers=nodes.find(n=>attr(n,'id')==='esa-offers-home');inject(offers,bnpl+board);}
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
