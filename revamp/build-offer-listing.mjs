import {readFileSync,writeFileSync,copyFileSync,readdirSync} from 'node:fs';
import {parse,parseFragment,serialize} from 'parse5';
const path='public/buy/index.html';
// Imported go-live pages once referenced an orphaned hashed stylesheet.
// Restore source CSS before every build so optimization emits the asset again.
for(const file of [path,...readdirSync('public/buy',{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>`public/buy/${e.name}/index.html`)]){
 let html=readFileSync(file,'utf8').replace(/\/esa\/cached\/purchase-[a-zA-Z0-9]+\.css/g,'/esa/chrome/purchase.css');
 if(html.includes('class="member-payment-form"')) {
  html=html.replace(/<form(?![^>]*\bid=)([^>]*class="member-payment-form"[^>]*)>/, '<form id="esa-payment-form"$1>');
  if(!html.includes('class="mobile-checkout-jump"')) html=html.replace('<div class="checkout-preview">','<a class="mobile-checkout-jump" href="#esa-payment-form">Enter details &amp; pay →</a><div class="checkout-preview">');
 }
 writeFileSync(file,html);
}
const doc=parse(readFileSync(path,'utf8'));
const all=n=>[n,...(n.childNodes||[]).flatMap(all)];
const attr=(n,key)=>n.attrs?.find(a=>a.name===key)?.value;
const hasClass=(n,name)=>(attr(n,'class')||'').split(' ').includes(name);
const nodes=all(doc),catalog=nodes.find(n=>n.tagName==='section'&&hasClass(n,'purchase-catalog'));
const offers=JSON.parse(readFileSync('revamp/package-offers.json','utf8'));
const prices=JSON.parse(readFileSync('revamp/prices.json','utf8'));
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const card=tier=>{
 const o=offers.find(o=>o.tier===tier);
 return `<li class="purchase-offer ${tier==='community'?'offer-community':''}"><div class="purchase-offer-top"><span>${esc(o.label)}</span></div><h2>${esc(o.name)}</h2><p class="purchase-offer-description">${esc(o.description)}</p><p class="purchase-offer-price"><strong ${tier==='store-management'?'data-service-price':'data-tier-price'}="${tier}">R${(prices[tier]/100).toLocaleString('en-US')}</strong></p><p class="purchase-period">${esc(o.period)}</p>${tier==='store-management'?'':`<p class="purchase-pay-later" data-pay-later="${tier}" hidden><span class="stitch-badge"><span class="stitch-mark"><img src="/esa/chrome/stitch-logo-white.png" alt="Stitch" width="84" height="16"></span><span class="stitch-terms">Split your purchase with interest-free payments from <strong><span data-pay-later-example="${tier}"></span>/m</strong></span></span></p>`}<ul class="purchase-points">${o.points.map(p=>`<li>${esc(p)}</li>`).join('')}</ul><a class="purchase-button" href="${o.href||'/buy/'+tier+'/'}">${esc(o.cta)} &#8599;</a><p class="offer-scope">${esc(o.scope)}</p></li>`;
};
const groups=[
 ['learn','Learn your way. Build with confidence.','Choose the digital course on its own, or community access with lessons, store tools and people to ask.',card('community')+card('course')],
 ['build','Get your store built. Choose your support.','Start with the build, add first-month management, or get three months of hands-on support.',card('store')+card('store-5000')+card('launch')],
 ['improve','Get clarity. Keep your store moving.','A focused review for your next steps, or ongoing management for an existing store.',card('store-review')+card('store-management')]
];
const groupsHtml=groups.map(([id,title,description,cards])=>`<section class="offer-group" id="${id}" aria-labelledby="${id}-title"><div class="offer-group-heading"><h2 id="${id}-title">${title}</h2></div><ul class="purchase-offers">${cards}</ul></section>`).join('');
catalog.childNodes=catalog.childNodes.filter(n=>!(n.tagName==='ul'&&hasClass(n,'purchase-offers'))&&!hasClass(n,'offer-group'));
const sections=parseFragment(groupsHtml).childNodes;sections.forEach(n=>n.parentNode=catalog);catalog.childNodes.unshift(...sections);
const intro=nodes.find(n=>hasClass(n,'purchase-intro'));
intro.childNodes=intro.childNodes.filter(n=>!hasClass(n,'offer-shortcuts'));
const shortcuts=parseFragment('<nav class="offer-shortcuts" aria-label="Find a package"><a href="#learn">Learn &amp; get support</a><a href="#build">Get a store built</a><a href="#improve">Review &amp; manage</a></nav>').childNodes;shortcuts.forEach(n=>n.parentNode=intro);intro.childNodes.push(...shortcuts);
const head=nodes.find(n=>n.tagName==='head');
for(const node of nodes)if(node.tagName==='link'&&/\/esa\/cached\/offers-[a-zA-Z0-9]+\.css/.test(attr(node,'href')||''))node.attrs.find(a=>a.name==='href').value='/esa/chrome/offers.css?v=20261104-offers';
if(!nodes.some(n=>attr(n,'href')?.includes('/esa/chrome/offers.css'))) {
 const link=parseFragment('<link rel="stylesheet" href="/esa/chrome/offers.css?v=20261104-offers">').childNodes[0];link.parentNode=head;head.childNodes.push(link);
}
copyFileSync('revamp/chrome/offers.css','public/esa/chrome/offers.css');
writeFileSync(path,serialize(doc));
console.log('Grouped current offers and restored community discovery. Retired standalone mentorship offers removed.');
