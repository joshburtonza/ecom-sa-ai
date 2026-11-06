(() => {
 const code='NEXTMOVE60',dialog=document.querySelector('.esa-offer-dialog');
 const read=k=>{try{return sessionStorage.getItem(k)}catch{return null}},save=(k,v)=>{try{sessionStorage.setItem(k,v)}catch{}};
 const params=new URLSearchParams(location.search);
 const payLater=params.get('payment')==='pay-later';
 if(payLater)save('esa-offer-claimed','');
 if(params.get('code')===code)save('esa-offer-claimed',code);
 function decorateLinks(){if(payLater)return;if(params.has('code')&&params.get('code')!==code)return;if(read('esa-offer-claimed')!==code)return;
  document.querySelectorAll('a[href]').forEach(a=>{const u=new URL(a.href,location.href);if(u.origin===location.origin&&/^\/(buy|checkout)\//.test(u.pathname)&&!u.pathname.includes('store-management')&&!u.searchParams.has('code')&&u.searchParams.get('payment')!=='pay-later'){u.searchParams.set('code',code);a.href=u.pathname+u.search+u.hash;}});
 }
 decorateLinks();
 // Existing purchase controller reads ?code before quoting. Do not submit or replace another code.
 if(!payLater&&read('esa-offer-claimed')===code&&!params.has('code')&&document.querySelector('form.member-payment-form')){const u=new URL(location.href);u.searchParams.set('code',code);location.replace(u.href);return;}
 const form=document.querySelector('form.member-payment-form');
 if(form&&params.get('code')===code){
  const notice=document.createElement('p');notice.className='esa-pay-choice';
  notice.append('60% off is for payment in full. Card, supported wallets or Capitec Pay only. ');
  const alternative=document.createElement('a');const u=new URL(location.href);u.searchParams.delete('code');u.searchParams.set('payment','pay-later');alternative.href=u.href;alternative.textContent='Use Pay Later at the normal price instead →';notice.append(alternative);
  const field=form.querySelector('[data-discount-status]');(field?.parentNode||form).append(notice);
 }
 if(!dialog)return;
 let previousFocus;
 function open(){if(document.querySelector('dialog[open]')&&!dialog.open)return;previousFocus=document.activeElement;dialog.showModal();save('esa-offer-seen','1');document.documentElement.classList.add('esa-offer-is-open');}
 function close(){dialog.close();}
 document.querySelectorAll('[data-esa-offer-open]').forEach(b=>b.addEventListener('click',open));
 dialog.querySelector('.esa-offer-close').addEventListener('click',close);
 dialog.addEventListener('close',()=>{document.documentElement.classList.remove('esa-offer-is-open');previousFocus?.focus();});
 dialog.addEventListener('click',e=>{if(e.target===dialog)close();});
 if(!read('esa-offer-seen'))setTimeout(()=>{if(document.visibilityState==='visible'&&!document.querySelector('dialog[open]')&&!Array.from(document.querySelectorAll('video')).some(v=>!v.paused))open();},18000);
 let picks=0;
 dialog.querySelectorAll('[data-pick]').forEach(b=>b.addEventListener('click',()=>{if(b.disabled||picks>=3)return;b.disabled=true;b.classList.add('revealed');b.textContent='60%';b.setAttribute('aria-label','60% off revealed');picks++;dialog.querySelector('.esa-pick-status').textContent=`${picks} of 3 revealed`;
 if(picks===3){dialog.querySelectorAll('[data-pick]').forEach(x=>x.disabled=true);setTimeout(()=>{dialog.querySelector('.esa-pick-grid').hidden=true;dialog.querySelector('[data-offer-intro]').hidden=true;dialog.querySelector('.esa-pick-status').hidden=true;dialog.querySelector('#esa-offer-title').textContent='Your 60% is unlocked.';dialog.querySelector('.esa-offer-choices').hidden=false;dialog.querySelector('[data-choice]').focus();},450);}}));
 const recommendations={course:['Playbook','Build alongside the lessons, at your pace.'],community:['The Unlock','Bring the questions that stopped you. Get the lessons, tools and community.'],'store-5000':['We Build It and More','A store build, 30 days of management and one month of mentorship.'],'store-review':['Reality Check','Get a direct review of your store and a clearer next step.']};
 dialog.querySelectorAll('[data-choice]').forEach(b=>b.addEventListener('click',async()=>{const tier=b.dataset.choice,[name,copy]=recommendations[tier];save('esa-offer-choice',tier);save('esa-offer-claimed',code);decorateLinks();dialog.querySelector('.esa-offer-choices').hidden=true;dialog.querySelector('.esa-offer-result').hidden=false;dialog.querySelector('[data-recommend]').textContent=name;dialog.querySelector('[data-recommend-copy]').textContent=copy;
 const go=dialog.querySelector('.esa-offer-go');go.href=(tier==='community'?'/checkout/community/':'/buy/'+tier+'/')+'?code='+code;dialog.querySelector('.esa-offer-bnpl').href=(tier==='community'?'/checkout/community/':'/buy/'+tier+'/')+'?payment=pay-later';go.textContent='Use my 60% offer ↗';go.focus();
 try{const res=await fetch('https://members.joinecomsa.co.za/api/buy?tier='+tier+'&code='+code);if(!res.ok)throw Error('quote');const q=await res.json();if(q.discount?.code!==code)throw Error('discount');go.textContent='Get '+name+' · '+new Intl.NumberFormat('en-ZA',{style:'currency',currency:'ZAR'}).format(q.amount/100)+' ↗';}catch{go.textContent='Check my offer at checkout ↗';}
 }));
})();
