import {winsMarkup,mountWins} from './student-wins.js';
import {offerFor,offerCheckoutURL,discountCode,bridgeFor} from './offers.js';
import {identities,validState} from './data.js';
if(new URLSearchParams(location.search).get('embed')==='1'){
 document.documentElement.classList.add('identity-embedded');
 const base=document.createElement('base');base.target='_top';document.head.append(base);
 document.addEventListener('keydown',e=>{if(e.key==='Escape')parent.postMessage('esa:identity:close',location.origin)});
}
const KEY='esa.identity.v1',main=document.querySelector('main');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state=validState(null),step=1;
const read=()=>{try{return JSON.parse(sessionStorage.getItem(KEY))}catch{return null}};
function save(){try{sessionStorage.setItem(KEY,JSON.stringify(state))}catch{}}
function event(name,extra={}){const detail={funnel:'esa_identity_v1',step,identity:state.identity,tile_ids:state.picks.join(','),...extra};try{window.dispatchEvent(new CustomEvent('esa:identity',{detail:{event:name,...detail}}));if(document.documentElement.classList.contains('identity-embedded'))parent.postMessage({type:'esa:identity:event',name,detail},location.origin)}catch{}}
function fromLocation(){const p=new URLSearchParams(location.search);let raw=read();if(p.has('identity'))raw={version:1,identity:p.get('identity'),picks:(p.get('tiles')||'').split(','),affirmed:(p.get('affirmed')||'').split(',')};state=validState(raw);step=Number(p.get('step'))||1;if(![1,2,3,4].includes(step)||step>1&&!state.identity||step>=3&&state.picks.length!==3)step=1;save();if(step===4){window.top.location.href=checkoutURL();return;}sync(true);render();}
function sync(replace=false){const u=new URL(location.href);u.searchParams.set('step',step);for(const k of ['identity','tiles','affirmed'])u.searchParams.delete(k);if(state.identity){u.searchParams.set('identity',state.identity);if(state.picks.length)u.searchParams.set('tiles',state.picks.join(','));if(state.affirmed.length)u.searchParams.set('affirmed',state.affirmed.join(','));}history[replace?'replaceState':'pushState']({},'',u);}
function go(n){step=n;save();sync();render();window.scrollTo({top:0,behavior:'instant'});main.focus({preventScroll:true});event('PageView');if(n===3)event('IdentityOfferView');}
function restart(){state=validState(null);go(1)}
const selected=()=>state.picks.map(id=>identities[state.identity].tiles.find(t=>t.id===id));
const pathIcons={family:'<path d="M3 11 12 3l9 8v10h-6v-7H9v7H3Z"/>',career:'<rect x="3" y="7" width="18" height="14" rx="3"/><path d="M8 7V4h8v3M3 12a23 23 0 0 0 18 0M12 11v4"/>',freedom:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6Z"/>'};
const lineIcon=content=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${content}</svg>`;
function top(){return `<div class="step-line"><span>YOUR NEXT STEP <b>0${step} / 03</b></span><ol aria-label="Your progress">${['Your path','Your three','Your offer'].map((s,i)=>`<li ${step===i+1?'aria-current="step"':''} class="${i<step?'reached':''}"><span>${i+1}</span><i>${s}</i></li>`).join('')}</ol></div>`;}
function render(){
 main.className='step-'+step;
 if(document.documentElement.classList.contains('identity-embedded'))parent.postMessage({type:'esa:identity:step',step},location.origin);
 let html=top();
 if(step===1)html+=`<div class="intro"><p class="eyebrow">BEFORE THE STORE. YOUR REASON.</p><h1>What describes you best?</h1><p><span class="intro-direction intro-discount" aria-label="Win up to 60% off"><span class="discount-prefix">Win up to</span><strong class="discount-number">60%</strong><span class="discount-suffix">off</span></span></p></div><div class="identities">${Object.entries(identities).map(([key,v],i)=>`<button class="identity" data-identity="${key}"><span class="card-index">0${i+1}<span class="identity-mark" aria-hidden="true">${['◌','↗','↝'][i]}</span></span><span class="identity-icon">${lineIcon(pathIcons[key])}</span><h2>${v.label}</h2><p>${v.subline}</p><span class="card-action">This is my path <b>${lineIcon('<path d="M5 12h14m-5-5 5 5-5 5"/>')}</b></span></button>`).join('')}</div><p class="quiet centered">Three choices. Your next step.</p>`;
 if(step===2)html+=`<div class="intro compact"><p class="eyebrow">${identities[state.identity].label}</p><h1>Pick your three.</h1><p>What you want. What you don’t want.<br>Both belong here.</p></div><div class="selection-bar"><span>Choose what feels like you</span><strong role="status" aria-live="polite">${state.picks.length} of 3</strong></div><div class="tiles">${identities[state.identity].tiles.map((t,i)=>{const yes=state.picks.includes(t.id);return `<div class="tile ${yes?'selected':''}"><button class="tile-pick" data-tile="${t.id}" aria-pressed="${yes}" ${!yes&&state.picks.length===3?'disabled':''}><span class="tile-number" aria-hidden="true">${yes?'✓':String(i+1).padStart(2,'0')}</span><span>${esc(t.text)}</span></button></div>`}).join('')}</div><div class="actions"><button class="primary" data-next="3" ${state.picks.length!==3?'disabled':''}>See my offer <span>→</span></button><p class="quiet">${state.picks.length===3?'Want to swap? Tap “not me” on a selected tile.':'Choose exactly three to continue.'}</p><button class="text-button" data-back="1">← Change my path</button></div>`;
 if(step===3){const o=offerFor(state.identity),money=n=>'R'+n.toLocaleString('en-US');html=`<section class="reward-screen" aria-label="Your thank-you offer"><p class="reward-kicker">A LITTLE THANK YOU FROM ESA</p><div class="reward-check" aria-hidden="true">✓</div><h1>Your offer is ready.</h1><div class="reward-said"><p>You told us</p><ul>${selected().map(t=>`<li>${esc(t.text)}</li>`).join('')}</ul></div><p class="reward-intro">${esc(bridgeFor(state.identity,selected()[0]))}</p><p class="reward-percent">${o.percent}%<span>OFF</span></p><p class="reward-package">${o.name}</p><p class="reward-price"><del>${money(o.price)}</del> <strong>${money(o.discounted)}</strong><span> once off · pay in full</span></p><p class="reward-code">Your code <strong>${o.code}</strong> is ready. We’ll apply it for you.</p><a class="primary checkout reward-cta" data-payment="full" href="${esc(checkoutURL())}">Use my ${o.percent}% off &amp; continue <span>→</span></a><div class="reward-bnpl"><strong>Get access now. Don’t pay it all upfront.</strong><p>Start building today and spread the cost with Buy Now, Pay Later.</p><a class="checkout reward-later" data-payment="later" href="${esc(checkoutURL(true))}">Get started. Pay over time →</a></div><p class="reward-fine">Subject to approval. Full price ${money(o.price)} applies. Repayments remain due regardless of sales.</p><button class="text-button" data-back="2">Edit my choices</button></section>`;}

 main.innerHTML=`${step===3?'':winsMarkup()}<div class="funnel-body">${html}</div>`;bind();if(step===2)updateSelection();if(step===3)void saleLater();if(!document.documentElement.classList.contains('identity-embedded'))mountWins(main);document.title=['Choose your path','Pick your three',offerFor(state.identity).name][step-1]+' | Ecom SA';
}
// The offer says by default that Pay Later is at the full price. Where the
// members site lets this package's sale price be paid over time, it says that
// instead. The Pay Later link needs no code: the checkout applies it.
async function saleLater(){
 const o=offerFor(state.identity),rand=c=>'R'+Math.floor(c/100).toLocaleString('en-US')+(c%100?'.'+String(c%100).padStart(2,'0'):'');
 try{
  const r=await fetch(`https://members.joinecomsa.co.za/api/buy?tier=${encodeURIComponent(o.tier)}&code=${encodeURIComponent(o.code)}`,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(12000)}),q=await r.json();
  if(!r.ok||q.pay_later!==true||!q.discount||!Number.isSafeInteger(q.amount)||q.amount<=0||step!==3||offerFor(state.identity)!==o)return;
  const set=(selector,text)=>{const el=main.querySelector(selector);if(el)el.textContent=text};
  set('.reward-price span',' once off · in full or over time');
  set('.reward-bnpl p',`Pay ${rand(q.amount)} over time: up to 6 interest-free payments from ${rand(Math.ceil(q.amount/6))} a month.`);
  set('.reward-fine','Subject to approval by Stitch. Repayments remain due regardless of sales.');
  const later=main.querySelector('.reward-later');if(later)later.dataset.sale='1';
 }catch{/* the cautious default stays */}
}
function checkoutURL(payLater=false){const u=offerCheckoutURL(state.identity,location.search,payLater);u.searchParams.set('tile_text',JSON.stringify(selected().map(t=>t.text)));return u.href;}
function updateSelection(){
 const n=state.picks.length;
 main.querySelectorAll('[data-tile]').forEach((b,i)=>{const yes=state.picks.includes(b.dataset.tile);b.setAttribute('aria-pressed',String(yes));b.disabled=!yes&&n===3;b.closest('.tile').classList.toggle('selected',yes);b.querySelector('.tile-number').textContent=yes?'✓':String(i+1).padStart(2,'0')});
 const status=main.querySelector('.selection-bar strong');status.textContent=n===3?'3 of 3 · ready':`${n} of 3`;
 const hint=main.querySelector('.selection-bar>span');hint.textContent=n===3?'Tap a selected tile to swap':'Choose what feels like you';
 const next=main.querySelector('[data-next]');next.disabled=n!==3;next.innerHTML=n===3?'See my offer <span>→</span>':`Choose ${3-n} ${n===2?'more':'options'} <span>→</span>`;
 const quiet=main.querySelector('.actions .quiet');if(quiet)quiet.textContent=n===3?'Tap a selected tile to change it.':'Choose exactly three to continue.';
}
function bind(){
 main.querySelectorAll('[data-identity]').forEach(b=>b.onclick=()=>{if(state.identity!==b.dataset.identity)state={version:1,identity:b.dataset.identity,picks:[],affirmed:[]};event('IdentityPick',{identity:state.identity});go(2)});
 main.querySelectorAll('[data-tile]').forEach(b=>b.onclick=()=>{const id=b.dataset.tile;if(state.picks.includes(id)){state.picks=state.picks.filter(x=>x!==id);state.affirmed=state.affirmed.filter(x=>x!==id)}else if(state.picks.length<3)state.picks.push(id);save();sync(true);updateSelection()});
 main.querySelectorAll('[data-next]').forEach(b=>b.onclick=()=>{const n=Number(b.dataset.next);if(n===3&&state.picks.length!==3)return;event(n===3?'IdentityTilesSelected':'IdentityReviewed');go(n)});
 main.querySelectorAll('[data-back]').forEach(b=>b.onclick=()=>go(Number(b.dataset.back)));
 main.querySelectorAll('[data-restart]').forEach(b=>b.onclick=restart);
 main.querySelectorAll('.checkout').forEach(a=>a.addEventListener('click',()=>{try{sessionStorage.removeItem('esa-offer-claimed')}catch{}const o=offerFor(state.identity);event('IdentityCheckoutClick',{tier:o.tier,payment:a.dataset.payment,value:a.dataset.payment==='later'&&!a.dataset.sale?o.price:o.discounted,currency:'ZAR'})}));
}
window.addEventListener('popstate',()=>{fromLocation();event('PageView');if(step===3)event('IdentityOfferView')});
fromLocation();event('PageView');if(step===3)event('IdentityOfferView');
