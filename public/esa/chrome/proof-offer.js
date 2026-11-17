(() => {
 if (location.hostname === 'joinecomsa.co.za') {
   document.querySelectorAll('.esa-identity-modal,.esa-offer-tab,.esa-black-friday,[data-esa-offer-open],[data-sale-end]').forEach(el=>el.remove());
   document.documentElement.classList.remove('esa-offer-is-open');
   return;
 }
 const saleEnd=1796076000000;
 const salePanels=document.querySelectorAll('[data-sale-end]');
 function refreshSale(){for(const panel of salePanels)panel.hidden=Date.now()>=Number(panel.dataset.saleEnd);}
 refreshSale();
 // While the sale runs, buttons that have a sale link use it.
 if(Date.now()<saleEnd)document.querySelectorAll('a[data-sale-href]').forEach(a=>{a.href=a.dataset.saleHref;const label=[...a.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());if(label&&a.dataset.saleLabel)label.textContent=a.dataset.saleLabel+' ';});
 document.addEventListener('visibilitychange',refreshSale);
 const remaining=saleEnd-Date.now();
 if(remaining>0&&remaining<=2147483647)setTimeout(refreshSale,remaining);
 const dialog=document.querySelector('.esa-identity-modal');if(!dialog)return;
 if(Date.now()>=saleEnd){document.querySelectorAll('[data-esa-offer-open]').forEach(button=>{button.hidden=true});return;}
 const frame=dialog.querySelector('[data-identity-frame]'),key='esa-identity-welcome-seen',dismissKey='esa-identity-dismissed-at';
 let previousFocus,arrivalTimer;
 const read=(store,k)=>{try{return store.getItem(k)}catch{return null}};
 const put=(store,k,v)=>{try{store.setItem(k,v)}catch{}};
 const seen=()=>read(sessionStorage,key)||Date.now()-Number(read(localStorage,dismissKey)||0)<86400000;
 // A visitor who picked a path on the page starts at their three choices.
 function prepare(identity){if(frame.getAttribute('src')&&!identity)return;const u=new URL('/esa/identity/',location.origin);u.search=location.search;u.searchParams.set('embed','1');if(identity){u.searchParams.set('identity',identity);u.searchParams.set('step','2');}else u.searchParams.set('step',read(sessionStorage,'esa-identity-resume-step')||'1');frame.src=u.href;}
 function open(event){if(Date.now()>=saleEnd||dialog.open||document.querySelector('dialog[open]'))return;clearTimeout(arrivalTimer);prepare(event?.currentTarget?.dataset?.identity);previousFocus=document.activeElement;dialog.showModal();dialog.focus({preventScroll:true});document.documentElement.classList.add('esa-offer-is-open');put(sessionStorage,key,'1');}
 const close=()=>dialog.close();
 document.querySelectorAll('[data-esa-offer-open]').forEach(b=>b.addEventListener('click',open));
 document.querySelectorAll('[data-identity-open]').forEach(a=>a.addEventListener('click',e=>{if(Date.now()>=saleEnd)return;e.preventDefault();open(e)}));
 dialog.querySelectorAll('[data-offer-dismiss],.esa-offer-close').forEach(b=>b.addEventListener('click',close));
 dialog.addEventListener('close',()=>{put(localStorage,dismissKey,String(Date.now()));document.documentElement.classList.remove('esa-offer-is-open');previousFocus?.focus({preventScroll:true})});
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
 window.addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==frame.contentWindow)return;if(e.data==='esa:identity:close')close();if(e.data?.type==='esa:identity:step'&&[1,2,3].includes(e.data.step)){dialog.dataset.step=String(e.data.step);put(sessionStorage,'esa-identity-resume-step',String(e.data.step))}});
 function attempt(){if(seen()||document.visibilityState!=='visible')return;const busy=document.querySelector('dialog[open]')||[...document.querySelectorAll('video,audio')].some(v=>!v.paused&&!v.ended)||document.activeElement?.matches('input,textarea,select,[contenteditable="true"]');if(busy){arrivalTimer=setTimeout(attempt,2000);return}open();}
 // The owner asked on 17 Nov 2026 for the quiz to arrive sooner: two seconds
 // after landing, not five. It still waits for a film, an open dialog or a
 // form field in use, shows once per visit, and stays away for a day once closed.
 function arrival(){clearTimeout(arrivalTimer);if(!seen()&&document.visibilityState==='visible')arrivalTimer=setTimeout(attempt,2000)}
 // Warm the iframe before the reveal so the first choice does not flash empty.
 setTimeout(()=>{if(!seen()&&document.visibilityState==='visible')prepare()},300);
 arrival();document.addEventListener('visibilitychange',arrival);
})();
