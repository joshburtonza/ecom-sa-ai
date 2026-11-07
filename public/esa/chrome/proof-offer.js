(() => {
 const dialog=document.querySelector('.esa-identity-modal');if(!dialog)return;
 const key='esa-identity-welcome-seen';let previousFocus;
 const seen=()=>{try{return sessionStorage.getItem(key)}catch{return null}};
 function open(){if(dialog.open||document.querySelector('dialog[open]'))return;
  const frame=dialog.querySelector('[data-identity-frame]');
  if(!frame.getAttribute('src')){const u=new URL('/esa/identity/',location.origin);u.search=location.search;u.searchParams.set('embed','1');u.searchParams.set('step','1');frame.src=u.href;}
  previousFocus=document.activeElement;dialog.showModal();dialog.focus({preventScroll:true});document.documentElement.classList.add('esa-offer-is-open');try{sessionStorage.setItem(key,'1')}catch{}
 }
 const close=()=>dialog.close();
 document.querySelectorAll('[data-esa-offer-open]').forEach(b=>b.addEventListener('click',open));
 dialog.querySelectorAll('[data-offer-dismiss],.esa-offer-close').forEach(b=>b.addEventListener('click',close));
 dialog.addEventListener('close',()=>{document.documentElement.classList.remove('esa-offer-is-open');previousFocus?.focus()});
 dialog.addEventListener('click',e=>{if(e.target===dialog)close()});
 window.addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==dialog.querySelector('iframe').contentWindow)return;if(e.data==='esa:identity:close')close();if(e.data?.type==='esa:identity:step'&&[1,2,3].includes(e.data.step))dialog.dataset.step=String(e.data.step)});
 let arrivalTimer;
 function arrival(){clearTimeout(arrivalTimer);if(!seen()&&document.visibilityState==='visible')arrivalTimer=setTimeout(()=>{if(!seen()&&document.visibilityState==='visible')open()},5000)}
 arrival();document.addEventListener('visibilitychange',arrival);
})();
