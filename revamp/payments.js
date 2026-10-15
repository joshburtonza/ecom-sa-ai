/* Same-origin server checkout. No keys or card details enter this page. */
function yocoCheckout(key){
  const o=offers[key];
  if(key==='mentorship')return `<section class="checkout"><div class="wrap center"><div class="checkout-box"><span class="review-tag">AUTOMATIC MONTHLY BILLING</span><h1>One-on-one help.</h1><a class="text-link" href="#community">← Back to the community</a><p>${o.details}</p><div class="summary-row"><strong>${o.name}</strong><strong>${o.price}</strong></div><p>${o.billing}</p><p>Automatic monthly payments will use Skool. The separate mentorship plan and USD price still need approval; this option is not open for payment yet.</p>${purchaseDisclosure()}<button id="simulate-checkout" class="cta full" disabled data-yoco-product="mentorship">Billing setup pending</button><p class="fine">Nothing will be charged. Mentorship is never added to community access automatically.</p></div></div></section>`;
  return `<section class="checkout"><div class="wrap center"><a class="text-link" href="#${key}">← Back to the offer</a><div class="checkout-box"><span class="review-tag" data-payment-mode>PAYMENT PREVIEW · LIVE PAYMENTS DISABLED</span><h1>${key==='community'?'Your next step starts here.':'Book your Mastermind.'}</h1><p>${o.details}</p><div class="summary-row"><strong>${o.name}</strong><strong>${o.price}</strong></div><div class="summary-row"><span>Billing</span><span>${o.billing}</span></div>${key==='mastermind'?'<div class="summary-row"><span>Your session</span><strong data-session-long></strong></div><p class="fine">19:00–21:00 SAST · Booking closes <span data-cutoff-long></span>.</p>':''}<label class="payment-email">Full name<input id="payment-name" type="text" autocomplete="name" maxlength="100" minlength="2" required placeholder="Your full name"></label><label class="payment-email">Email for your ${key==='mastermind'?'booking':'access'}<input id="payment-email" type="email" autocomplete="email" maxlength="254" required placeholder="you@example.com"></label><p class="fine">Use the same email to sign into your dashboard after purchase.</p><label class="payment-email">WhatsApp number<input id="payment-whatsapp" type="tel" autocomplete="tel" maxlength="25" minlength="7" required placeholder="+27"></label><p class="fine">For purchase and access support only. Not marketing consent.</p>${purchaseDisclosure()}<p id="payment-message" role="status">Checking secure checkout availability…</p><button id="simulate-checkout" class="cta full" disabled data-yoco-product="${key}" aria-describedby="purchase-acceptance-note payment-message">Continue to Yoco ${arrow}</button><p class="fine">Card details are entered securely on Yoco—not on this site.</p></div></div></section>`;
}
function yocoReturn(){return '<section class="checkout"><div class="wrap center"><div class="checkout-box"><h1>Payment status.</h1><p id="payment-return-status" role="status">Checking your payment securely…</p><div id="community-access" hidden aria-label="Your community access"></div><button class="cta full" id="payment-status-refresh">Check again</button><a class="text-link" href="#home">Back to Ecom SA ↗</a></div></div></section>';}
async function setupYocoCheckout(){
  const button=document.querySelector('[data-yoco-product]');
  if(!button||button.dataset.yocoProduct==='mentorship')return;
  const name=document.getElementById('payment-name'),whatsapp=document.getElementById('payment-whatsapp');
  const email=document.getElementById('payment-email'),consent=document.getElementById('purchase-consent');
  const message=document.getElementById('payment-message'),mode=document.querySelector('[data-payment-mode]');
  const product=button.dataset.yocoProduct;
  let config,busy=false;
  const requestId=crypto.randomUUID();
  const sync=()=>{button.disabled=busy||!config?.ready||!consent.checked||!email.validity.valid||!email.value||name.value.trim().length<2||!/^\+?[0-9 ()-]+$/.test(whatsapp.value.trim())||whatsapp.value.replace(/\D/g,'').length<7||whatsapp.value.replace(/\D/g,'').length>15;};
  name.addEventListener('input',sync);whatsapp.addEventListener('input',sync);email.addEventListener('input',sync);consent.addEventListener('change',sync);
  try {
    const r=await fetch('/api/payments/config',{credentials:'same-origin',cache:'no-store'});
    if(!r.ok)throw new Error();
    config=await r.json();
    config.ready=config.ready&&config.productReady?.[product]!==false;
    if(!button.isConnected)return;
    mode.textContent=config.mode==='live'?'SECURE YOCO CHECKOUT':'YOCO TEST CHECKOUT · NO LIVE PAYMENTS';
    message.textContent=config.ready?(config.mode==='live'?'One payment. No subscription.':'Test mode only. Do not use a real card.'):'Secure checkout is not ready yet. No payment can be taken here.';
  }catch{message.textContent='Secure checkout is unavailable. Please try again later.';}
  sync();
  button.addEventListener('click',async()=>{
    if(button.disabled)return;
    busy=true;sync();message.textContent='Opening secure Yoco checkout…';
    try{
      const session=product==='mastermind'?new Date(scheduleAt(Date.now()).session).toISOString():null;
      const r=await fetch('/api/payments/checkout',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({product,name:name.value.trim(),whatsapp:whatsapp.value.trim(),email:email.value.trim(),acceptTerms:consent.checked,termsVersion:config.termsVersion,session,requestId})});
      const result=await r.json();
      if(!r.ok)throw new Error(result.error||'Checkout could not open. Try again.');
      if(!button.isConnected)return;
      if(result.paid){location.hash='payment-return-'+result.orderId;return;}
      const target=new URL(result.redirectUrl);
      if(target.protocol!=='https:'||target.hostname!=='c.yoco.com'||target.username||target.password)throw new Error('Unexpected checkout destination.');
      location.assign(target.href);
    }catch(e){message.textContent=e.message||'Checkout could not open. Try again.';busy=false;sync();}
  });
}
async function setupPaymentReturn(){
  const status=document.getElementById('payment-return-status');if(!status)return;
  const id=location.hash.match(/^#payment-(?:return|cancelled|failed)-([0-9a-f-]+)$/i)?.[1];
  const refresh=document.getElementById('payment-status-refresh');
  const access=document.getElementById('community-access');
  const check=async()=>{
    refresh.disabled=true;
    access.replaceChildren();access.hidden=true;
    try{
      const r=await fetch('/api/payments/status?order='+encodeURIComponent(id||''),{credentials:'same-origin',cache:'no-store'});
      const result=await r.json();if(!r.ok)throw new Error();
      const prefix=result.mode==='test'?'Test payment: ':'';
      status.textContent=result.state==='paid'?prefix+(result.fulfilment==='review-session'?'Payment confirmed. The booking cutoff passed; your session needs review.':'Payment confirmed. Access or booking delivery is pending.'):'Payment is not confirmed yet. If you cancelled or payment failed, no access has been granted. Check again if you completed payment.';
      if(result.state==='paid'&&result.mode==='live'&&result.product==='community'&&result.access){
        const links=[['whatsapp','Join WhatsApp','chat.whatsapp.com'],['discord','Join Discord','discord.gg']].map(([key,label,host])=>{
          const url=new URL(result.access[key]);
          if(url.protocol!=='https:'||url.hostname!==host||url.username||url.password||url.port)throw new Error('Invalid access destination');
          const link=document.createElement('a');link.href=url.href;link.textContent=label;link.className='cta full';link.target='_blank';link.rel='noopener noreferrer';return link;
        });
        const note=document.createElement('p');note.textContent='Join both groups now and save them in your apps. Keep these member links private.';note.className='fine';
        const dashboard=document.createElement('a');dashboard.href='https://members.joinecomsa.co.za';dashboard.textContent='Open your dashboard';dashboard.className='cta full';
        note.textContent='Sign into your dashboard with the same email you purchased with. We will email a login code. No invitation code is needed. Access can take a few minutes to activate.';
        access.replaceChildren(dashboard,...links,note);access.hidden=false;
        status.textContent='Payment confirmed. Welcome to the community—join us below.';
      }else if(result.state==='paid'&&result.mode==='test'&&result.product==='community'){
        status.textContent='Test payment confirmed. Live community invites are not provided for test payments.';
      }
      if(result.state==='paid'&&result.mode==='live'&&result.product==='mastermind'&&result.bookingWhatsApp){
        const target=new URL(result.bookingWhatsApp);
        if(target.origin!=='https://chat.whatsapp.com'||target.username||target.password)throw new Error();
        const link=document.createElement('a');link.href=target.href;link.textContent='Join WhatsApp for session updates';link.className='cta full';link.target='_blank';link.rel='noopener noreferrer';
        const note=document.createElement('p');note.className='fine';note.textContent='Save your payment reference: '+id+'. Contact the team if you need help with your booking.';
        access.replaceChildren(link,note);access.hidden=false;
        if(result.fulfilment!=='review-session')status.textContent='Payment confirmed. Your Mastermind: '+new Intl.DateTimeFormat('en-ZA',{timeZone:'Africa/Johannesburg',weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date(result.session))+', 19:00–21:00 SAST. Join WhatsApp for session updates.';
      }
    }catch{status.textContent='We could not verify this payment. A return from Yoco does not confirm a purchase. Please try again.';}
    refresh.disabled=false;
  };
  refresh.addEventListener('click',check);await check();
}
