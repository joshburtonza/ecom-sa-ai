import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {parse,parseFragment,serialize} from 'parse5';
const offers=JSON.parse(readFileSync('revamp/package-offers.json','utf8'));
const rich=JSON.parse(readFileSync('revamp/buy-copy.json','utf8')).community;
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const all=n=>[n,...(n.childNodes||[]).flatMap(all)];
const attr=(n,k)=>n.attrs?.find(a=>a.name===k)?.value;
const cls=(n,c)=>(attr(n,'class')||'').split(' ').includes(c);
const replace=(n,html)=>{if(!n)throw Error('Missing package copy target');n.childNodes=parseFragment(html).childNodes;n.childNodes.forEach(c=>c.parentNode=n);};
for(const offer of offers){
 const files=offer.tier==='community'?['public/esa/checkout-community.txt']:[`public/buy/${offer.tier}/index.html`,...(offer.tier==='store'?['public/esa/checkout-store.txt']:[])];
 for(const file of files){
  if(!existsSync(file))continue;
  const doc=parse(readFileSync(file,'utf8')),nodes=all(doc);
  replace(nodes.find(n=>n.tagName==='h1'),esc(offer.headline));
  replace(nodes.find(n=>cls(n,'lead')),esc(offer.description));
  const benefits=offer.tier==='community'?rich.sections.map(s=>`<section class="value-group"><h3>${esc(s.title)}</h3><ul class="value-items">${s.items.map(i=>`<li><strong>${esc(i.label.replace('17 lessons + new releases','Practical lessons + new releases'))}</strong><p>${esc(i.detail||'')}</p></li>`).join('')}</ul></section>`).join(''):`<section class="value-group"><h3>What you get</h3><ul class="value-items">${offer.points.map(p=>`<li><strong>${esc(p)}</strong></li>`).join('')}</ul></section>`;
  replace(nodes.find(n=>cls(n,'checkout-inclusions')),`<summary>Everything included</summary><div class="value-stack">${benefits}<p class="notice">${esc(offer.scope)}</p></div>`);
  // Put the real benefits in view before checkout; these are not hidden behind a click.
  const details=nodes.find(n=>cls(n,'checkout-inclusions'));if(!details.attrs.some(a=>a.name==='open'))details.attrs.push({name:'open',value:''});
  writeFileSync(file,serialize(doc));
 }
}
const home='revamp/chrome/home.html',doc=parse(readFileSync(home,'utf8')),nodes=all(doc);
for(const tier of ['course','community','store']){
 const price=nodes.find(n=>attr(n,'data-tier-price')===tier);
 let card=price;while(card&&card.tagName!=='article')card=card.parentNode;
 if(!card){if(tier==='course')continue;throw Error('Missing home card '+tier);} // Playbook left the homepage on 10 Nov 2026.
 const parts=all(card),o=offers.find(o=>o.tier===tier);
 replace(parts.find(n=>n.tagName==='h3'),esc(o.name));
 const label=parts.find(n=>cls(n,'esa-offer-label'));if(label)replace(label,esc(o.label));
 replace(parts.find(n=>cls(n,'esa-offer-description')),esc(o.description));
 replace(parts.find(n=>cls(n,'esa-price-note')),esc(o.period));
 replace(parts.find(n=>cls(n,'esa-checklist')),o.points.map(p=>`<li><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>${esc(p)}</li>`).join(''));
 const fine=parts.find(n=>cls(n,'esa-fine'));if(fine)replace(fine,esc(o.scope));
}
writeFileSync(home,serialize(doc).replaceAll('Business in a Box: R10,000','Business in a Box: R15,000'));
for(const tier of ['mentorship','mentorship-1','mentorship-2','mentorship-3']){
 const file=`public/buy/${tier}/index.html`;
 writeFileSync(file,'<!doctype html><html lang="en-ZA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="0;url=/checkout/community/"><link rel="canonical" href="https://ecomsa.store/checkout/community/"><title>Community access | Ecom SA</title></head><body><p>This package has been replaced by <a href="/checkout/community/">Community access — R3,000 once off</a>.</p></body></html>');
}
console.log('Updated package benefits, homepage cards and retired mentorship pages.');
