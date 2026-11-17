/* Same-origin server checkout. No keys or card details enter this page. */
function yocoCheckout(key){
  const o=offers[key];
  if(key==='mentorship')return `<section class="checkout"><div class="wrap center"><div class="checkout-box"><span class="review-tag">AUTOMATIC MONTHLY BILLING</span><h1>One-on-one help.</h1><a class="text-link" href="#community">← Back to the community</a><p>${o.details}</p><div class="summary-row"><strong>${o.name}</strong><strong>${o.price}</strong></div><p>${o.billing}</p><p>Automatic monthly payments will use Skool. The separate mentorship plan and USD price still need approval; this option is not open for payment yet.</p>${purchaseDisclosure()}<button id="simulate-checkout" class="cta full" disabled data-yoco-product="mentorship">Billing setup pending</button><p class="fine">Nothing will be charged. Mentorship is never added to community access automatically.</p></div></div></section>`;
  return `<section class="checkout"><div class="wrap center"><a class="text-link" href="#${key}">← Back to the offer</a><div class="checkout-box"><span class="review-tag" data-payment-mode>SECURE YOCO CHECKOUT</span><h1>${key==='community'?'Your next step starts here.':'Book your Mastermind.'}</h1><p>${o.details}</p><div class="summary-row"><strong>${o.name}</strong><strong>${o.price}</strong></div><div class="summary-row"><span>Billing</span><span>${o.billing}</span></div>${key==='mastermind'?'<div class="summary-row"><span>Your session</span><strong data-session-long></strong></div><p class="fine">19:00–21:00 SAST · Booking closes <span data-cutoff-long></span>.</p>':''}<label class="payment-email">Full name<input id="payment-name" type="text" autocomplete="name" maxlength="100" minlength="2" required placeholder="Your full name"></label><label class="payment-email">Email for your ${key==='mastermind'?'booking':'access'}<input id="payment-email" type="email" autocomplete="email" maxlength="254" required placeholder="you@example.com"></label><p class="fine">Use the same email to sign into your dashboard after purchase.</p><label class="payment-email">WhatsApp number<input id="payment-whatsapp" type="tel" autocomplete="tel" maxlength="25" minlength="7" required placeholder="+27"></label><p class="fine">For purchase and access support only. Not marketing consent.</p>${purchaseDisclosure()}<p id="payment-message" role="status">Checking secure checkout availability…</p><button id="simulate-checkout" class="cta full" disabled data-yoco-product="${key}" aria-describedby="purchase-acceptance-note payment-message">Continue to Stitch ${arrow}</button><p class="fine">Card details are entered securely on Yoco—not on this site.</p></div></div></section>`;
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

/* Local proposal. No analytics. Payment UI uses a same-origin, test-only local backend. */
const main = document.getElementById('content');
const mobileAction = document.getElementById('mobile-action');
const proofImage = '/esa/assets/shopify-proof.png';
const arrow = '<span aria-hidden="true">↗</span>';
function cta(text, route='mastermind', extra=''){return `<a class="cta ${extra}" href="#${route}">${text}${arrow}</a>`;}
function faq(items){return `<section class="section"><div class="wrap faqs"><div><p class="eyebrow">Fair questions</p><h2>Before you<br>spend a rand.</h2></div><div class="faq-items">${items.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></div></section>`;}
function steps(title,subtitle,items){return `<section class="section"><div class="wrap"><div class="section-head"><h2>${title}</h2><p>${subtitle}</p></div><div class="steps">${items.map(([h,p],i)=>`<article class="step"><span class="num">0${i+1}</span><h3>${h}</h3><p>${p}</p></article>`).join('')}</div></div></section>`;}
function proof(){return `<section class="section proof"><div class="wrap proof-grid"><div><p class="eyebrow">The work behind the screenshot</p><h2>Ask about the costs.<br>Not just the sales.</h2><p>Big numbers are easy to post. What did the stock cost? What did the ads cost? What was left?</p><p>Those are the questions worth learning to ask.</p></div><figure><img src="${proofImage}" width="753" height="301" alt="Founder-supplied Shopify screenshot showing R295,739.90 total sales from 18 June to 21 August 2026"><figcaption>Founder-supplied example · 18 Jun–21 Aug 2026.<br><strong>Total sales, not profit.</strong> Not independently audited, a typical result, or a promise of what you will earn.</figcaption></figure></div></section>`;}
function closing(title,text,label,route){return `<section class="closing"><div class="wrap"><div><h2>${title}</h2><p>${text}</p></div>${cta(label,route)}</div></section>`;}
function routes(){return `<section class="section"><div class="wrap"><div class="section-head"><h2>Choose the help you need right now.</h2><p>Learn to build it yourself, or get help with the technical setup.</p></div><div class="routes home-offers"><article class="route-card primary"><span class="label">STOP PIECING IT TOGETHER ALONE</span><h3>Access the Community.</h3><p>Want to learn to do it yourself? Work through store-building lessons, use the tools and ask questions in WhatsApp and Discord when you need another perspective.</p><div class="price">R849 <small>once off</small></div>${cta('Get Community Access — R849','checkout-community')}<a class="text-link" href="#community">See everything included ↗</a><p class="fine">Prefer help with the technical setup? <a href="/done-for-you">Compare store-build services</a>.</p></article></div></div></section>`;}

const memberWins = [{"name":"Janko","file":"janko-20260903.png","posted":"2026-09-03","alt":"Janko’s Shopify analytics, 19 August to 3 September 2026, showing ZAR 103,329 total sales.","tone":"light","src":"/esa/assets/member-wins/janko-20260903.png"},{"name":"Franz","file":"franz-20260831.png","posted":"2026-08-31","alt":"Franz’s member-shared dashboard showing R50,004 total sales and 69 orders.","src":"/esa/assets/member-wins/franz-20260831.png"},{"name":"Janko","file":"janko-20260826-parcels.jpeg","supplied":"2026-09-06","alt":"Janko’s photo of packed orange courier bags, supplied by the site owner.","tone":"parcel","src":"/esa/assets/member-wins/janko-20260826-parcels.jpeg"},{"name":"Derik","file":"derik-supplied-20260906-01.png","supplied":"2026-09-06","role":"operator","alt":"Derik’s operator dashboard showing R12,486 total sales and 233 sessions. Today is selected; the plotted graph measures sessions, not sales.","src":"/esa/assets/member-wins/derik-supplied-20260906-01.png"},{"name":"Desiré","file":"desire-20260810.jpg","posted":"2026-08-10","alt":"Desiré’s 90-day Shopify graph showing R31,297 total sales and 55 orders.","src":"/esa/assets/member-wins/desire-20260810.jpg"},{"name":"Genevieve","file":"genevieve-20260820.png","posted":"2026-08-20","alt":"Genevieve’s Shopify overview showing ZAR 4,585 total sales and four orders.","tone":"light","src":"/esa/assets/member-wins/genevieve-20260820.png"},{"name":"Mohamed","file":"mohamed-20260906-02.jpg","posted":"2026-09-06","alt":"Mohamed’s order notification showing R878 for two items, with identifying details already obscured.","src":"/esa/assets/member-wins/mohamed-20260906-02.jpg"},{"name":"Janko","file":"janko-20260830-day.jpeg","supplied":"2026-09-06","alt":"Janko’s Shopify dashboard showing R12,693 total sales and seven orders with Today selected.","src":"/esa/assets/member-wins/janko-20260830-day.jpeg"},{"name":"𝕎𝕂_𝕀𝕋𝕊ℕ𝕀𝕂ℕ𝔸𝕂𝕊™","file":"niknaks-20260809.jpg","posted":"2026-08-09","alt":"WK_ITSNIKNAKS’s first-order post showing an R378 Shopify notification.","tone":"portrait","src":"/esa/assets/member-wins/niknaks-20260809.jpg"},{"name":"Derik","file":"derik-supplied-20260906-02.png","supplied":"2026-09-06","role":"operator","alt":"Derik’s operator dashboard showing R1,597 total sales, three orders and 231 sessions. Today is selected; the plotted graph measures sessions, not sales.","src":"/esa/assets/member-wins/derik-supplied-20260906-02.png"},{"name":"Janko","file":"janko-20260819.png","posted":"2026-08-19","alt":"Janko’s first-day dashboard showing R3,747 total sales and three orders.","src":"/esa/assets/member-wins/janko-20260819.png"},{"name":"Franz","file":"franz-20260811.png","posted":"2026-08-11","alt":"Franz’s 30-day dashboard showing R20,187 total sales and 27 orders.","src":"/esa/assets/member-wins/franz-20260811.png"},{"name":"Janko","file":"janko-20260904-parcels.jpeg","supplied":"2026-09-06","alt":"Janko’s photo of parcels laid out across his desk, supplied by the site owner.","tone":"parcel","src":"/esa/assets/member-wins/janko-20260904-parcels.jpeg"},{"name":"Genevieve","file":"genevieve-20260813.jpg","posted":"2026-08-13","alt":"Genevieve’s first-sale notification showing R1,079.10.","tone":"notification","src":"/esa/assets/member-wins/genevieve-20260813.jpg"},{"name":"Mohamed","file":"mohamed-20260906-01.jpg","posted":"2026-09-06","alt":"Mohamed’s 4 September Shopify order notification showing R450, with identifying details already obscured.","src":"/esa/assets/member-wins/mohamed-20260906-01.jpg"},{"name":"Franz","file":"franz-20260825.png","posted":"2026-08-25","alt":"Franz’s Shopify overview showing R41,072 total sales and 54 orders.","src":"/esa/assets/member-wins/franz-20260825.png"},{"name":"Janko","file":"janko-20260830-week.jpeg","supplied":"2026-09-06","alt":"Janko’s seven-day Shopify dashboard showing R41,220 total sales and 29 orders.","src":"/esa/assets/member-wins/janko-20260830-week.jpeg"},{"name":"Derik","file":"derik-supplied-20260906-03.png","supplied":"2026-09-06","role":"operator","alt":"Derik’s operator order-notification screenshot with store names already obscured. Individual order amounts are not profit or independently verified payments.","src":"/esa/assets/member-wins/derik-supplied-20260906-03.png"}];
function memberWinDateLabel(win){
  const date=win.posted||win.supplied;
  return (win.posted?'Shared ':'Supplied by site owner ')+new Intl.DateTimeFormat('en-ZA',{day:'numeric',month:'long',year:'numeric',timeZone:'Africa/Johannesburg'}).format(new Date(date+'T12:00:00Z'));
}
function memberWinsSection(){
  return '<section class="member-wins" aria-labelledby="wins-heading" aria-roledescription="carousel" data-wins>'+
    '<div class="wins-top"><div><span class="wins-kicker">MEMBERS &amp; OPERATORS</span><h2 id="wins-heading">Community <em>wins.</em></h2></div>'+
    '<div class="wins-controls"><button type="button" data-wins-prev aria-label="Previous member result">←</button><button type="button" data-wins-toggle aria-label="Pause automatic rotation">Pause</button><button type="button" data-wins-next aria-label="Next member result">→</button></div></div>'+
    '<div class="wins-viewport" data-wins-viewport role="group" aria-label="Member result screenshots. Swipe to browse.">'+
    memberWins.map((win,i)=>'<figure class="win-card '+(win.tone||'dark')+'"><button type="button" class="win-image" data-win-index="'+i+'" aria-label="Enlarge '+win.name+'’s result"><img src="'+win.src+'" alt="'+win.alt+'" decoding="async" loading="'+(i<4?'eager':'lazy')+'"><span class="win-expand" aria-hidden="true">↗</span>'+(win.role==='operator'?'<span class="win-role">Operator result</span>':'')+'</button><figcaption>'+win.name+'</figcaption></figure>').join('')+
    '</div><div class="wins-bottom"><p>Community-shared results. Sales ≠ profit. Individual outcomes, not typical or guaranteed.</p><span>Swipe or tap to explore ↗</span></div>'+
    '<dialog class="win-dialog" data-win-dialog aria-labelledby="win-dialog-name"><div class="win-dialog-top"><strong id="win-dialog-name"></strong><button type="button" data-win-close aria-label="Close result">Close ×</button></div><img data-win-full alt=""><p data-win-date></p><p>Community-shared result. Not independently audited. Sales are not profit or a promise of earnings.</p></dialog></section>';
}
function loopWinPosition(current,cycle){
  if(cycle<=0)return 0;
  return cycle+((current-cycle)%cycle+cycle)%cycle;
}
function setupMemberWins(){
  const section=document.querySelector('[data-wins]');
  if(!section)return ()=>{};
  const viewport=section.querySelector('[data-wins-viewport]');
  const toggle=section.querySelector('[data-wins-toggle]');
  const dialog=section.querySelector('[data-win-dialog]');
  const motion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  // Surround the original cards with identical visual copies. Recentring by
  // exactly one set keeps the visible cards in place, rather than rewinding.
  const originals=Array.from(viewport.querySelectorAll('.win-card'));
  if(!originals.length)return ()=>{};
  const copies=()=>originals.map(card=>{
    const copy=card.cloneNode(true);
    copy.setAttribute('aria-hidden','true');
    copy.querySelectorAll('button').forEach(button=>button.tabIndex=-1);
    return copy;
  });
  const before=copies(),after=copies();
  viewport.prepend(...before);viewport.append(...after);
  let cycle=0,settleTimer;
  const measure=()=>originals[0].getBoundingClientRect().left-before[0].getBoundingClientRect().left;
  const recenter=()=>{
    clearTimeout(settleTimer);
    const left=loopWinPosition(viewport.scrollLeft,cycle);
    if(Math.abs(left-viewport.scrollLeft)>1)viewport.scrollTo({left,behavior:'instant'});
  };
  const resize=()=>{
    const position=cycle?((viewport.scrollLeft-cycle)/cycle):0;
    cycle=measure();
    viewport.scrollTo({left:loopWinPosition(cycle*(1+position),cycle),behavior:'instant'});
  };
  resize();
  const settled=()=>{
    clearTimeout(settleTimer);
    // Long touch/trackpad gestures also loop before reaching a physical edge.
    if(viewport.scrollLeft<cycle/2||viewport.scrollLeft>cycle*2.5)recenter();
    else settleTimer=setTimeout(recenter,150);
  };
  viewport.addEventListener('scroll',settled,{passive:true});
  viewport.addEventListener('scrollend',recenter);
  window.addEventListener('resize',resize);
  let paused=!!motion?.matches||window.matchMedia('(max-width: 700px)').matches,hovered=false,visible=true,opener=null;
  const sync=()=>{toggle.textContent=paused?'Play':'Pause';toggle.setAttribute('aria-label',paused?'Start automatic rotation':'Pause automatic rotation');viewport.setAttribute('aria-live',paused?'polite':'off');};
  const pause=()=>{paused=true;sync();};
  const move=(direction=1)=>{
    const first=viewport.querySelector('.win-card');
    const step=first.getBoundingClientRect().width+16;
    recenter();
    viewport.scrollTo({left:viewport.scrollLeft+step*direction,behavior:motion?.matches?'instant':'smooth'});
  };
  section.querySelector('[data-wins-prev]').addEventListener('click',()=>{pause();move(-1);});
  section.querySelector('[data-wins-next]').addEventListener('click',()=>{pause();move(1);});
  toggle.addEventListener('click',()=>{paused=!paused;sync();});
  viewport.addEventListener('pointerenter',()=>{hovered=true;});
  viewport.addEventListener('pointerleave',()=>{hovered=false;});
  viewport.addEventListener('pointerdown',pause);
  section.addEventListener('focusin',pause);
  viewport.addEventListener('wheel',pause,{passive:true});
  viewport.addEventListener('keydown',event=>{
    if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();pause();move(event.key==='ArrowRight'?1:-1);}
  });
  viewport.addEventListener('click',event=>{
    const button=event.target.closest('[data-win-index]');
    if(!button)return;
    const win=memberWins[Number(button.dataset.winIndex)];
    if(!win)return;
    pause();opener=button;
    const full=dialog.querySelector('[data-win-full]');
    full.src=win.src;full.alt=win.alt;
    dialog.querySelector('#win-dialog-name').textContent=win.name;
    dialog.querySelector('[data-win-date]').textContent=memberWinDateLabel(win)+(win.role==='operator'?' · Operator result, not a student outcome.':'');
    dialog.showModal();
  });
  section.querySelector('[data-win-close]').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
  dialog.addEventListener('close',()=>opener?.focus({preventScroll:true}));
  const motionChanged=()=>{if(motion.matches)pause();};
  motion?.addEventListener?.('change',motionChanged);
  const observer=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;}):null;
  observer?.observe(section);
  const timer=setInterval(()=>{if(!paused&&!hovered&&visible&&!document.hidden&&!dialog.open)move();},4500);
  sync();
  return ()=>{clearInterval(timer);clearTimeout(settleTimer);window.removeEventListener('resize',resize);viewport.removeEventListener('scroll',settled);viewport.removeEventListener('scrollend',recenter);observer?.disconnect();motion?.removeEventListener?.('change',motionChanged);if(dialog.open)dialog.close();before.concat(after).forEach(card=>card.remove());};
}
let cleanupMemberWins=()=>{};

function introVideo(){return `<aside class="intro-video-card" aria-label="Joshua’s Ecom SA introduction"><div class="video-heading"><p class="eyebrow">Hear it from Joshua</p><span>3 min 12 sec</span></div><div class="video-shell"><video autoplay muted loop controls playsinline preload="none" aria-label="Ecom SA introduction with Joshua" data-intro-video><source src="/esa/media/ecom-sa-intro.mp4" type="video/mp4">Your browser does not support embedded video. <a href="/esa/media/ecom-sa-intro.mp4">Open the video</a>.</video></div><div class="video-caption"><strong>The person behind Ecom SA.</strong><button type="button" class="video-sound" data-video-sound>Unmute to hear Joshua ↗</button><span data-video-status role="status" hidden></span></div></aside>`;}
function home(){return `${memberWinsSection()}<section class="hero hero-home"><div class="wrap hero-grid"><div><p class="eyebrow">Access the Community · R849 once off</p><h1>Build your<br>online store.<br><em>Know your next step.</em></h1><p class="lead">You want to start an online store. But every video gives you another answer. Get a clear build plan, store lessons, AI prompts, Meta Ads training and a community to share questions with.</p>${cta('Get Community Access — R849','checkout-community')}<p class="fine">Pay once. No recurring community fee. Store costs and ad spend are extra.</p><div class="direct-contact"><a class="cta secondary whatsapp-direct" href="https://wa.me/27812705358?text=Hi%20Joshua%2C%20I%20saw%20Ecom%20SA%20and%20want%20to%20start%20an%20online%20store.%20Can%20we%20chat%3F" target="_blank" rel="noopener noreferrer">Chat with me on WhatsApp <span aria-hidden="true">↗</span></a><a class="direct-call" href="tel:+27812705358">Prefer a call? <strong>081 270 5358</strong></a></div></div>${introVideo()} </div></section><div class="slim-strip"><div class="wrap"><b>Keep the job. Start the work.</b><span>Build toward more options, not an overnight escape.</span></div></div>${steps('The problem isn’t a lack of videos.','It’s knowing which step matters next.',[['Pick a direction.','Understand the product, the customer and the costs before paying for a pile of tools.'],['Build something real.','Turn the idea into an offer and a store. Get help with the parts that slow you down.'],['Learn what works.','Read the numbers. Fix the weak spots. Put your next rand behind a better decision.']])}${proof()}${routes()}${faq([['Is R849 a monthly fee?','No. Community access is one payment of R849. Optional personal mentorship is separate and never added automatically.'],['What if I’m not ready to join?','Ask us which route fits your situation before you pay. Tell us what you have tried, what you are unsure about and whether you want to learn the setup or get help building it.'],['Can you promise I’ll make money?','No. Product demand, costs, execution and advertising affect results. This takes work; we cannot promise an income.']])}${closing('Stop piecing it together.<br>Start with people around you.','Lessons. Tools. WhatsApp and Discord community. R849 once off.','Get Community Access — R849','checkout-community')}`;}
function eventCard(){return `<aside class="event-card"><div class="ticket-top"><span class="label">YOUR NEXT MASTERMIND</span><span class="ticket-mark" aria-hidden="true">ESA ↗</span></div><h2 data-session-long></h2><p class="meta">19:00–21:00 SAST · 2 hours on Zoom</p><div class="card-price"><strong>R399</strong><small>Once off<br>No subscription</small></div><p class="countdown-label">Bookings close in</p><div class="countdown" role="timer" aria-label="Time until booking closes"><div><b data-days>—</b><small>DAYS</small></div><div><b data-hours>—</b><small>HOURS</small></div><div><b data-minutes>—</b><small>MINS</small></div><div><b data-seconds>—</b><small>SECS</small></div></div>${cta('Book this Wednesday — R399','checkout-mastermind','full')}<p class="fine">Booking closes <span data-cutoff-long></span>.</p><p class="fine cutoff-note">After the cutoff, bookings move to the following Wednesday. Live only; no replay.</p></aside>`;}
function mastermind(){return `<section class="hero event-hero"><div class="wrap hero-grid"><div><p class="eyebrow">Ecom SA · live mastermind</p><h1>E-commerce basics.<br>Ask questions<br><em>before you spend.</em></h1><p class="lead">Unsure what to sell, what it will cost or which step comes first? Spend two live hours with Johannes and Joshua working through the questions that are stopping you from starting.</p><div class="micro-row"><span style="color:#d9e5d3">Beginners welcome</span><span style="color:#d9e5d3">South African examples</span></div></div>${eventCard()}</div></section>${steps('Leave knowing what comes next.','A practical first step—not a store built for you.',[['What should I sell?','How to think about products, suppliers and whether there is room to make money.'],['What will it cost?','The costs of a store, a customer and an order. Sales are not the same thing as profit.'],['What do I do first?','A clear sequence, the Brand Startup Checklist and live questions with the people teaching.']])}<section class="section proof"><div class="wrap split-copy"><div><p class="eyebrow">Two people. Different strengths.</p><h2>Johannes de Wet</h2><p>Funnel, offer and brand. The structure behind a sale, and the order to build it in.</p></div><div><p class="eyebrow">Your questions are part of the class</p><h2>Joshua Burton</h2><p>AI and e-commerce execution. Using tools to get work done, then understanding the numbers behind it.</p></div></div></section>${faq([['What does R399 include?','The 2-hour live session, live questions, the Brand Startup Checklist and access to the Ecom SA WhatsApp community. Paid community access and store builds are separate.'],['Is there a sales pitch?','There is an optional offer at the end. You do not have to buy it. The class and checklist are what your R399 pays for.'],['What if I can’t attend?','There is no replay. Only book a Wednesday you can attend. The date and booking cutoff are shown above. Contact the team before booking if you need help choosing your date.'],['How much money will I need afterwards?','More than the class price. Depending on your approach, budget for Shopify, a domain, stock or supplier costs, fulfilment and marketing. There is no verified all-in starter budget to promise here.']])}${closing('A plan beats another saved video.','Two hours. Your questions. A clearer next step.','Review my seat — R399','checkout-mastermind')}`;}
function community(){return `<section class="hero"><div class="wrap hero-grid"><div><p class="eyebrow">Access the Community · R849 once off</p><h1>Stop starting over.<br><em>Start with a plan.</em></h1><p class="lead">The store idea is there. The next step isn’t. Get the lessons, tools and community in one place—so you can stop piecing it together alone.</p>${cta('Access the Community — R849','checkout-community')}<p class="fine">One payment. No recurring community fee.<br>Want one-on-one help later? Mentorship is a separate, optional R499/month upgrade.</p></div><aside class="starter-card"><p class="eyebrow">Your starting kit</p><h2>Less guessing.<br>More doing.</h2><ul><li><strong>A clear build plan.</strong> Know what to work on next.</li><li><strong>Know what to work on next.</strong> Turn the idea into a working store.</li><li><strong>AI prompts.</strong> Get past the blank page.</li><li><strong>Meta Ads training.</strong> Learn what to test and what the numbers mean.</li><li><strong>The community.</strong> Share questions and wins with other South African builders.</li></ul><div class="community-total"><span>All together. One payment.</span><strong>R849</strong></div><p class="fine">The 21-day plan is a work plan, not a guaranteed sales deadline. Shopify, products and ad spend are extra.</p></aside></div></section><section class="section" id="mentorship"><div class="wrap mentorship-grid"><div><p class="eyebrow">Optional upgrade · only when you want it</p><h2>“I need someone<br>to look at <em>my store.</em>”</h2><p>You don’t need another general answer. You want help with the thing that’s holding you up.</p><p>That’s where one-on-one mentorship comes in. Personal guidance for your store, your ads and your next decision.</p></div><aside class="mentor-card"><span class="label">ONE-ON-ONE MENTORSHIP</span><div class="price">R499 <small>/ month</small></div><ul class="tick-list"><li>Bring the store you’re working on.</li><li>Talk through the ads you want to improve.</li><li>Leave with a clearer next step.</li></ul>${cta('Explore one-on-one help','checkout-mentorship','dark full')}<p class="fine">Separate, opt-in monthly billing. Never added automatically.</p><p class="mentor-scope">Mentorship enrolment is not open yet. Ask the team about availability.</p></aside></div></section>${faq([['Is R849 a monthly fee?','No. R849 is a once-off payment for Access the Community. Optional one-on-one mentorship is R499/month and requires a separate choice.'],['Do I have to buy mentorship?','No. Community access stands on its own. Choose mentorship only if you want personal guidance; it is not added to your purchase.'],['Is the R399 Mastermind included?','No. The live Mastermind is a separate, R399 once-off booking. Choose the offer that fits what you need now.'],['Will you build my store for R849?','No. This is the learning content, tools and community to help you do the work. Build My Store is a separate service from R3,500.']])}${closing('You’ve saved enough ideas.<br>Give one a proper start.','Lessons. Tools. Community. R849 once off.','Access the Community — R849','checkout-community')}`;}
function doneForYou(){return `<section class="hero compact-hero"><div class="wrap"><p class="eyebrow">Done-for-you · fulfilled by Done4U E-Commerce</p><h1>You want to sell.<br><em>Not fight with a theme.</em></h1><p class="lead">Send the product. Get the store built and handed over in your name. You run the business; the team handles the setup.</p><div class="micro-row"><span>Ownership transferred to you</span><span>5-day target after payment & complete brief</span></div><div class="package-grid"><article class="package"><span class="label">THE STORE</span><h2>Get the setup done.</h2><p>For when you need the store—not the extras.</p><div class="amount">R3,500</div><p class="fine">Once off · Shopify and running costs extra</p><ul class="tick-list"><li>Shopify theme, store and product pages</li><li>Product copy, images and banners</li><li>Policy pages and mobile checks</li><li>Transfer into your ownership</li></ul>${cta('Review my store build','checkout-store','dark full')}</article><article class="package dark"><span class="label">STORE + LAUNCH CREATIVE</span><h2>Get the ads made, too.</h2><p>The store plus creative assets for your launch.</p><div class="amount">R6,000</div><p class="fine">Once off · Advertising spend not included</p><ul class="tick-list"><li>Everything in the R3,500 store build</li><li>Your domain connected</li><li>5 static ad creatives</li><li>2 video ad creatives</li></ul>${cta('Review store + creative','checkout-complete','full')}</article></div><p class="notice">You’re buying a build service, not guaranteed sales. Shopify, domains, paid apps, products, advertising and Ecom SA community access are separate costs.</p></div></section>${steps('You bring the product.<br>The team brings the build.','A five-day delivery target starts after payment and a complete product brief.',[['Agree the brief.','Confirm the product, scope and what the team needs from you. No guessing about what is included.'],['Review the store.','The Done4U team handles the design, copy, product visuals and mobile layout.'],['Take ownership.','The store is transferred to you. Running it and making sales still require work.']])}${faq([['Who builds the store?','Done4U E-Commerce fulfils the service. Ecom SA community access is separate. The service provider, delivery scope and terms should be shown again before payment.'],['Do I own the finished store?','Yes. The store is transferred into your name. Your Shopify subscription and ongoing running costs are yours.'],['What if I don’t have a product yet?','Ask the team about fit before buying. They can offer input, but the final product and business decision remain yours.'],['Can I just get ads?','The current offer also lists five static ads for R1,000 once off. See the review checkout below; ad spend and media buying are not included.']])}<section class="section proof"><div class="wrap section-head"><div><p class="eyebrow">Already have your store?</p><h2>Five static ads. R1,000.</h2></div>${cta('Review the ad package','checkout-ads','dark')}</div></section>${closing('Get past the setup.<br>Get on with the business.','Choose the scope that fits. The store is yours.','Review the R3,500 build','checkout-store')}`;}
const offers={mastermind:{name:'Mastermind',price:'R399',billing:'One payment. No subscription.',next:'Yoco hosted checkout',details:'Bring your questions about products, costs and first steps. Includes two live hours, the checklist and WhatsApp community access. Live only; no replay.'},community:{name:'Access the Community',price:'R849',billing:'One payment. No recurring community fee.',next:'Community payment provider — to confirm',details:'Guided build plan, store lessons, AI prompts, Meta Ads training and community access. Optional R499/month mentorship is separate and is not added to this purchase.'},mentorship:{name:'One-on-one mentorship',price:'R499 / month',billing:'Optional recurring monthly payment. Separate opt-in; never automatic.',next:'Mentorship payment provider — to confirm',details:'Personal guidance for your store, ads and next steps. Session frequency, length, support availability and renewal/cancellation terms must be confirmed before this offer can go live.'},store:{name:'The Store',price:'R3,500',billing:'One payment. Running costs separate.',next:'Done4U Shopify checkout',details:'Store design, copy, imagery, policies, mobile checks and ownership transfer.'},complete:{name:'Store + launch creative',price:'R6,000',billing:'One payment. Ad spend and running costs separate.',next:'Done4U Shopify checkout',details:'The store build, domain connection, five static creatives and two video creatives.'},ads:{name:'Five static ads',price:'R1,000',billing:'One payment. Advertising spend not included.',next:'Done4U Shopify checkout',details:'Five static ad creatives. This does not include running your campaigns.'}};
function purchaseDisclosure(){
  return '<label class="purchase-consent"><input type="checkbox" id="purchase-consent" required><span id="purchase-acceptance-note">I have read and accept the <a href="#terms">Terms &amp; Conditions</a>.</span></label>'+
    '<p class="fine">Preview only: these are draft terms. This checkbox does not create a purchase or record legal acceptance.</p>';
}
function setupCheckoutConsent(){
  const checkbox=document.getElementById('purchase-consent');
  const button=document.getElementById('simulate-checkout');
  if(button?.dataset?.yocoProduct)return;
  const result=document.getElementById('checkout-result');
  if(!checkbox||!button||!result)return;
  let completed=false;
  const sync=()=>{button.disabled=completed||!checkbox.checked;};
  checkbox.addEventListener('change',sync);
  button.addEventListener('click',()=>{
    if(!checkbox.checked||completed)return;
    completed=true;result.hidden=false;button.textContent='Preview completed ✓';sync();
  });
  sync();
}
function checkout(key){if(["mastermind","community","mentorship"].includes(key))return yocoCheckout(key);const o=offers[key]||offers.mastermind;return `<section class="checkout"><div class="wrap center"><a class="text-link" href="#${key==='mastermind'?'mastermind':(key==='community'||key==='mentorship')?'community':'done-for-you'}">← Back to the offer</a><div class="checkout-box"><span class="review-tag">PREVIEW CHECKOUT · NO PAYMENT POSSIBLE</span><h1>Know what you’re buying.</h1><p>${o.details}</p><div class="summary-row"><strong>${o.name}</strong><strong>${o.price}</strong></div>${key==='mastermind'?'<div class="summary-row"><span>Your session</span><strong data-session-long></strong></div><p class="fine">19:00–21:00 SAST · Booking closes <span data-cutoff-long></span>.</p>':''}<div class="summary-row"><span>Billing</span><span>${o.billing}</span></div><div class="summary-row"><span>Next, after approval</span><span>${o.next}</span></div>${purchaseDisclosure(key)}<p class="fine">No guaranteed earnings. Review the final provider terms before paying. This mockup does not collect details or create a checkout session.</p><button id="simulate-checkout" class="cta full" disabled aria-describedby="purchase-acceptance-note">Simulate the next step ${arrow}</button><div id="checkout-result" class="toast" role="status" hidden>Preview complete. The approved site would take you to the named payment provider here. Nothing was charged or submitted.</div></div></div></section>`;}
function contact(){return `<section class="checkout"><div class="wrap center"><div class="checkout-box"><p class="eyebrow">Ask before you buy</p><h1>What is stopping you from starting?</h1><p>The proposed WhatsApp handoff starts with your question—not a claim that we can make you money.</p><div class="notice">“Hi Ecom SA. I’m trying to choose between the Mastermind, community access and a store build. Can you help me understand which fits?”</div><p class="fine">Review only. This does not open WhatsApp or send a message.</p>${cta('Compare the three options','home','dark')}</div></div></section>`;}
function terms(){return `<section class="audit"><div class="wrap center"><span class="review-tag">DRAFT DISCLOSURES · NOT FINAL LEGAL TERMS</span><h1>The costs should<br>never be a surprise.</h1><h2>Mastermind</h2><p>R399 once off. A live-only session. Booking closes Tuesday at 22:00 SAST for the next Wednesday. The refund policy below applies, subject to statutory rights. Transfer, cancellation and confirmation procedures require approval before release.</p><h2>Access the Community</h2><p>R849 once off. No recurring community fee. Includes the listed learning content, tools and community access. The refund policy below applies, subject to statutory rights. Access duration and fulfilment must be confirmed before launch. This is the proposed new-customer offer; existing members’ arrangements are unchanged.</p><h2>Optional one-on-one mentorship</h2><p>R499/month, separately selected. It is not bundled into the R849 purchase or started automatically. Session frequency, length, between-session support, renewal timing and cancellation terms require confirmation before release. The refund policy below applies, subject to statutory rights.</p><h2>Build My Store</h2><p>Fulfilled by Done4U E-Commerce. R3,500 for the store, R6,000 for the store plus launch creative, or R1,000 for five static ads. The delivery target starts after payment and all required product information. Shopify, domains, apps, products, fulfilment, marketing and community access are separate.</p><h2>Refunds and purchase acceptance</h2><p><strong>No refunds, except where required by law.</strong> This is the owner’s policy for Ecom SA’s Mastermind, community access and mentorship. There is no money-back or earnings guarantee. It does not restrict statutory cooling-off, cancellation or remedies for non-performance, defective services or misrepresentation where applicable.</p><p>Read the Terms &amp; Conditions and refund policy before paying. Acceptance must be explicit before checkout; completing payment confirms the purchase on the accepted terms, without waiving statutory rights. Store-build and ad-creative services require their provider’s confirmed terms.</p><p>Launch review required: a South African legal adviser must assess the digital content and each service separately, including cooling-off exceptions and consent for early performance. The live checkout must validate acceptance and record the accepted terms version and time against the order. This local preview records test checkout attempts only; it does not establish an approved live purchase agreement.</p><h2>Results and privacy</h2><p>No promised income, profit or first-sale date. The supplied sales graph is an individual, unaudited example—not a typical outcome. This preview has no analytics. When test checkout is configured, it records the email, accepted terms and test payment references. Card details are entered on Yoco, not collected here.</p><div class="notice">Before publication: confirm the selling legal entity, company registration details, support details, privacy notice, provider responsibilities and complete terms. This page must not be deployed as a finished policy.</div></div></section>`;}
function scheduleAt(now){const day=86400000;const local=new Date(now+7200000);let session=Date.UTC(local.getUTCFullYear(),local.getUTCMonth(),local.getUTCDate()+(3-local.getUTCDay()+7)%7)-7200000;let cutoff=session-7200000;if(now>=cutoff){session+=7*day;cutoff+=7*day;}return{session,cutoff};}
function tick(){const now=Date.now();const s=scheduleAt(now);const sessionLabel=new Intl.DateTimeFormat('en-ZA',{timeZone:'Africa/Johannesburg',weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(s.session);const cutoffLabel=new Intl.DateTimeFormat('en-ZA',{timeZone:'Africa/Johannesburg',weekday:'long',day:'numeric',month:'short'}).format(s.cutoff)+' at 22:00 SAST';document.querySelectorAll('[data-session-long]').forEach(e=>e.textContent=sessionLabel);document.querySelectorAll('[data-cutoff-long]').forEach(e=>e.textContent=cutoffLabel);const seconds=Math.max(0,Math.floor((s.cutoff-now)/1000));const vals={days:Math.floor(seconds/86400),hours:Math.floor(seconds/3600)%24,minutes:Math.floor(seconds/60)%60,seconds:seconds%60};for(const[k,v]of Object.entries(vals))document.querySelectorAll(`[data-${k}]`).forEach(e=>e.textContent=String(v).padStart(2,'0'));}
const pages={home,mastermind,community,'done-for-you':doneForYou,contact,terms};
function setupIntroVideo(){
  const video=document.querySelector('[data-intro-video]');
  const button=document.querySelector('[data-video-sound]');
  const status=document.querySelector('[data-video-status]');
  if(!video||!button)return;
  video.muted=true;
  video.defaultMuted=true;
  const sync=()=>{button.textContent=video.paused?'Play Joshua’s introduction ↗':video.muted?'Unmute to hear Joshua ↗':'Mute video';button.setAttribute('aria-label',button.textContent);};
  for(const event of ['play','pause','volumechange'])video.addEventListener(event,sync);
  video.addEventListener('error',()=>{status.hidden=false;status.textContent='The video could not load. Refresh the preview or open the video directly.';});
  button.addEventListener('click',()=>{video.muted=video.paused?false:!video.muted;if(video.paused)video.play().catch(()=>{sync();video.focus();});sync();});
  video.play().then(sync).catch(sync);
}
let initial=true;
function render(){cleanupMemberWins();const raw=releaseRoute();const aliases={masterclass:'mastermind',membership:'community','checkout-masterclass':'checkout-mastermind','checkout-membership':'checkout-community'};const requested=aliases[raw]||raw;const paymentReturn=/^payment-(return|cancelled|failed)-[0-9a-f-]+$/i.test(requested);const route=paymentReturn||Object.hasOwn(pages,requested)||/^checkout-(mastermind|community|mentorship|store|complete|ads)$/.test(requested)?requested:'home';if(!initial||main.dataset.staticRoute!==route)main.innerHTML=paymentReturn?yocoReturn():route.startsWith('checkout-')?checkout(route.slice(9)):pages[route]();document.querySelectorAll('nav a').forEach(a=>{if(a.hash==='#'+route)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});const map={home:['R849 once off','Get Community Access','checkout-community'],mastermind:['R399 once off','Review my seat','checkout-mastermind'],community:['R849 once off','Access the Community','checkout-community'],'done-for-you':['From R3,500','Review store build','checkout-store']};const headerCta=document.querySelector('.header-cta');if(headerCta){headerCta.href=route==='home'?'#checkout-community':'#mastermind';headerCta.innerHTML=route==='home'?'Get Community Access <span>↗</span>':'Start here <span>↗</span>';}const m=map[route];mobileAction.hidden=!m;mobileAction.innerHTML=m?`<span><strong>${m[0]}</strong>One payment</span>${cta(m[1],m[2])}`:'';document.title=`Ecom SA · ${route==='home'?'Start something of your own':route.replaceAll('-',' ')}`;setupCheckoutConsent();setupYocoCheckout();setupPaymentReturn();setupIntroVideo();cleanupMemberWins=setupMemberWins();tick();window.scrollTo(0,0);if(!initial)main.focus({preventScroll:true});initial=false;}

// Production-only integration of the approved design. No invitation URLs here.
const releasePaths={home:'/',mastermind:'/mastermind/',community:'/community/','done-for-you':'/done-for-you',contact:'/contact/',terms:'/terms/','checkout-mastermind':'/checkout/mastermind/','checkout-community':'/checkout/community/','checkout-mentorship':'/checkout/mentorship/','checkout-store':'/checkout/store/','checkout-complete':'/checkout/complete/','checkout-ads':'/checkout/ads/'};
function releaseRoute(){
  if(location.pathname==='/esa/community-landing.htm')return 'community';
  const hash=location.hash.slice(1);
  if(hash && hash!=='content')return hash;
  return Object.entries(releasePaths).find(([,path])=>path===location.pathname)?.[0]||'home';
}
function purchaseDisclosure(){return '<label class="purchase-consent"><input type="checkbox" id="purchase-consent" required><span id="purchase-acceptance-note">I have read and accept the <a href="/terms/" target="_blank" rel="noopener">Terms &amp; Conditions</a>.</span></label>';}
function contact(){return `<section class="checkout"><div class="wrap center"><div class="checkout-box"><p class="eyebrow">Ask before you buy</p><h1>What is stopping you from starting?</h1><p>Not sure whether to learn it yourself or get a store built? Tell us what you have tried, where you are stuck and what help you need. Ask before choosing a package.</p><a class="cta full" href="https://wa.me/27812705358?text=Hi%20Ecom%20SA.%20Can%20you%20help%20me%20choose%20the%20right%20option%3F" target="_blank" rel="noopener noreferrer">Ask the team on WhatsApp ↗</a></div></div></section>`;}
function terms(){return `<section class="audit"><div class="wrap center">
  <p class="eyebrow">Purchase terms · 10 September 2026</p><h1>Know what you’re buying.</h1>
  <h2>Mastermind — R399 once off</h2>
  <p>A two-hour live class on the Wednesday shown at checkout, 19:00–21:00 SAST. Includes live questions, the Brand Startup Checklist and WhatsApp community access. No replay.</p>
  <p>Bookings close Tuesday at 22:00 SAST, then move to the following Wednesday. Contact us before buying if you cannot attend. A payment received after the cutoff needs a session review by the team.</p>
  <h2>Community access — R849 once off</h2>
  <p>One payment for the listed store-building lessons, guided build plan, AI prompts, Meta Ads training and community access.</p>
  <p>After verified payment, we activate dashboard membership for your checkout email and send a welcome email. Sign in with that same email address to receive your login code.</p>
  <p>Use the confirmation page to join WhatsApp and Discord. Save the groups in your apps. If you lose the confirmation page or need help joining, contact the team with your payment reference.</p>
  <p>The Mastermind, store builds and personal mentorship are separate purchases. Existing members’ billing arrangements are unchanged.</p>
  <h2>Optional mentorship</h2>
  <p>Personal mentorship is a separate opt-in offer. It is never added to a community purchase.</p>
  <p>Automatic billing will be handled through Skool; the mentorship subscription is not open for purchase on this website yet. Confirm its final currency, price, scope, renewal and cancellation terms before subscribing.</p>
  <h2>Store builds and creative services</h2>
  <p>Done4U E-Commerce fulfils these services with payment through the Ecom SA members checkout: store R3,500; store plus launch creative R6,000; launch ads R1,000.</p>
  <p>The five-day target begins after payment and a complete brief. Shopify, domains, paid apps, products, fulfilment and advertising spend are extra. Community access is not included.</p>
  <h2>Refunds and acceptance</h2>
  <p>The optional express upgrade costs R1,000 extra on the Store Build or Complete package. The Shopify store is delivered within six hours after payment is verified and working Shopify collaborator access and a complete brand/product brief have been received. Arrange access immediately after payment; do not send passwords or login codes. The six-hour deadline covers the Shopify store only, not launch creative, advertising or other services.</p>
  <p><strong>No refunds, except where required by law.</strong> There is no money-back or earnings guarantee. This policy does not limit your statutory consumer rights or remedies for non-performance, defective services or misrepresentation.</p>
  <p>Read these terms before paying. You must accept these terms before continuing; completing payment confirms your purchase on those terms.</p>
  <h2>Results and running costs</h2>
  <p>Sales screenshots are individual examples, not profit, typical outcomes or guaranteed earnings. You are responsible for your business decisions and costs. The work plan is not a guaranteed first-sale deadline.</p>
  <h2>Privacy and payments</h2>
  <p>We record your name, checkout email, optional WhatsApp number, purchase and payment references to confirm payment, activate dashboard access and help with purchase support.</p>
  <p>We send transactional access emails; providing a WhatsApp number does not opt you into marketing.</p>
  <p>Card details are entered on Stitch, not on this website. A secure browser cookie protects your payment confirmation; another device may need assistance from the team.</p>
  <p>This site uses Meta Pixel for advertising measurement.</p>
  <p>Joining WhatsApp or Discord is your choice and is subject to that platform’s privacy settings and terms; other group members may see your profile and, on WhatsApp, your phone number.</p>
  <p>Contact us for purchase, access or personal-information requests.</p>
  <a class="cta full" href="/contact/">Contact Ecom SA ↗</a></div></section>`;}
checkout=function(key){
  if(['community','store','complete','ads'].includes(key))return memberCheckout(key);
  if(key==='mastermind')return yocoCheckout(key);
  if(key==='mentorship')return `<section class="checkout"><div class="wrap center"><div class="checkout-box"><h1>Need help with your specific situation?</h1><p>Mentorship is a separate, optional subscription. We’re finalising the Skool plan; it is not added to your R849 payment.</p><a class="cta full" href="/contact/">Ask about mentorship ↗</a></div></div></section>`;
  return home();
};
function releaseHtml(html){return html.replace(/href="#([a-z-]+)"/g,(match,key)=>releasePaths[key]?`href="${releasePaths[key]}"`:match).replaceAll('assets/','/esa/assets/').replaceAll('media/','/esa/media/');}
const originalRender=render;
render=function(){
  originalRender();
  document.querySelectorAll('a[href^="#"]').forEach(a=>{const target=releasePaths[a.getAttribute('href').slice(1)];if(target)a.href=target;});
  const route=releaseRoute();
  document.querySelectorAll('nav a').forEach(a=>{if(a.pathname===releasePaths[route])a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
};

const BUY_COPY = {"community":{"eyebrow":"MEMBERSHIP","headline":"Learn to build your online store.","blurb":"You do not need to piece every step together alone. Learn how to set up your store, understand your numbers and ask for help when you get stuck. One payment. No monthly membership fee.","sections":[{"title":"Know what to work on next","summary":"From store setup to understanding your first orders","items":[{"label":"AI Store Setup","detail":"Work through the setup instead of staring at an unfinished store. Use AI to help with the work, not replace your decisions."},{"label":"Build a Store That Converts","detail":"Learn to explain your product, review your pricing and make checkout easier for customers."},{"label":"Sales and Scaling","detail":"Learn what to review after an order before deciding to spend more."},{"label":"17 lessons + new releases","detail":"Watch on your phone. New lessons are added to your account at no extra charge."}]},{"title":"Understand what is happening in your store","summary":"Make decisions from your numbers, not guesswork","items":[{"label":"Live Shopify dashboard","detail":"Check your connected Shopify orders and revenue without piecing together separate screens."},{"label":"Store analytics","detail":"See which products sell so you can decide what deserves attention."},{"label":"Stock and fulfilment boards","detail":"Keep track of stock and unshipped orders as sales come in."},{"label":"Performance tracking","detail":"Compare your store's numbers over time before deciding what to change."},{"label":"Ad Studio","detail":"Request feedback on your ad creative before putting money behind it."}]},{"title":"Ask instead of staying stuck","summary":"Share the question or store page you need help with","items":[{"label":"The community channels","detail":"Show what you are working on and ask other members for feedback."},{"label":"Direct access for questions","detail":"Ask about the step you do not understand before committing more time or money."},{"label":"The live sales board","detail":"Explore member-shared source totals with context. Sales are not profit, sources can overlap, and results are not guaranteed."}]}],"bonuses":[{"label":"The momentum board","detail":"Track your progress alongside other members."},{"label":"Members directory","detail":"Find other members to exchange questions and experience with."}],"compare":{"title":"Prefer a done-for-you service?","rows":[{"label":"Paying us to build one store for you","amount":"R3,500","detail":"A separate service, not included in membership."},{"label":"Paying us to build it and make the ad creative","amount":"R6,000"}],"footer":"Membership is the learn-it-yourself option: R849 once off. Store builds are separate."}},"store":{"eyebrow":"DONE FOR YOU","headline":"Your store, built and handed over","blurb":"Get help with the setup that is holding you back: products, pages, payments and shipping in your own Shopify account. A handover walkthrough helps you understand what has been built.","sections":[{"title":"The store build","summary":"Pages, products, payments and shipping","items":[{"label":"Complete Shopify store","detail":"Get your theme, navigation and pages set up so you are not figuring out every technical step yourself."},{"label":"Products loaded, priced and written","detail":"Give customers a clear explanation of your products, with descriptions and pricing set up in your store."},{"label":"Payments, shipping and checkout","detail":"Tested with a real transaction before it reaches you."},{"label":"Mobile-first layout","detail":"Product pages and checkout designed for phone shoppers."}]},{"title":"Ownership and handover","summary":"Your account, dashboard and walkthrough","items":[{"label":"Your own Shopify account","detail":"You own it outright. No agency holding the keys."},{"label":"Connected to the Ecom SA dashboard","detail":"Your numbers track from day one instead of starting blind."},{"label":"Store walkthrough","detail":"Learn where to make everyday changes after handover."}]}],"compare":{"title":"Worth knowing","rows":[{"label":"Add the launch creative","amount":"R6,000","detail":"Choose the Complete package for the store and launch creative."},{"label":"Add launch ads","amount":"R1,000","detail":"We build and launch the campaigns on your account."}]}},"complete":{"eyebrow":"DONE FOR YOU — COMPLETE","headline":"Your store + launch creative","blurb":"Need help with both the store and what to say in your ads? Get the Shopify build, product creative and a launch plan in one service. Your accounts stay yours. Ad spend is extra.","sections":[{"title":"Everything in the Store Build","summary":"Shopify setup, handover and dashboard","items":[{"label":"Complete Shopify store + handover","detail":"Products, payments, shipping and checkout, tested and in your own account."},{"label":"Connected to your Ecom SA dashboard","detail":"Tracking live from the first order."}]},{"title":"Plus the creative","summary":"Ad assets, copy and a launch plan","items":[{"label":"Product launch creative","detail":"Get product-focused ad assets so you are not starting your launch creative from a blank page."},{"label":"Ad copy for your market","detail":"South African buyers, South African pricing, South African objections."},{"label":"Campaign structure","detail":"Understand how your campaigns are organised before deciding what to spend."},{"label":"Step-by-step launch plan","detail":"What to turn on, what to watch, and when to change something."}]}],"compare":{"title":"Other service options","rows":[{"label":"Done4U Store Build","amount":"R3,500"},{"label":"Done4U Launch Ads","amount":"R1,000"}],"footer":"The Complete package includes the store and launch creative for R6,000. These are separate service options, not a savings comparison."}},"ads":{"eyebrow":"LAUNCH ADS","headline":"Launch ads for your store","blurb":"Already have a store, but unsure how to set up the ads? Get campaign setup, creative, tracking checks and handover on your own ad account. Advertising spend is separate.","sections":[{"title":"What we do","summary":"Campaigns, creative, tracking and handover","items":[{"label":"Campaign setup and launch","detail":"Your account, your data, your audiences. You keep all of it."},{"label":"Ad creative and copy","detail":"Written and built for the products you are actually selling."},{"label":"Tracking checks","detail":"We check tracking before advertising spend starts."},{"label":"Campaign handover notes","detail":"What each campaign is for and what to do when the numbers move."}]}],"note":"Ad spend is billed by the platform directly and is not included here."}};
// Published storefronts share pricing and checkout with the members application.
const MEMBERS_BUY_URL = 'https://members.joinecomsa.co.za/api/buy';
const rand = cents => 'R' + (cents / 100).toLocaleString('en-ZA', {minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2}).replace(/\s/g, ',');
const payLaterFrom = cents => { const each = Math.ceil(cents / 6); return 'R' + Math.floor(each / 100).toLocaleString('en-US') + (each % 100 ? '.' + String(each % 100).padStart(2, '0') : ''); };
const escapeCopy = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DISPLAY_PRICES = {"community":300000,"store":875000,"store-express":975000,"complete":600000,"complete-express":700000,"store-5000":1875000,"launch":1500000,"store-management":189900,"mastermind":39900,"store-review":30000,"ads":100000,"course":84900,"mentorship":104900,"mentorship-1":104900,"mentorship-2":189900,"mentorship-3":249900};
const priceSpan = tier => `<span data-tier-price="${tier}">${rand(DISPLAY_PRICES[tier])}</span>`;
const priceRise = () => '';

// Historical prices are not a current sale. There is no scheduled increase.
function membershipPriceContext() { return {previous: null, next: ''}; }

function normaliseQuote(data, tier) {
  if (data.available === false) throw new Error('Secure checkout is temporarily unavailable.');
  const product = data.products?.find(item => item.tier === tier);
  const amount = product ? product.amount : data.amount;
  const listAmount = product ? product.amount : (data.list_amount ?? amount);
  if (!Number.isSafeInteger(amount) || amount <= 0 || !Number.isSafeInteger(listAmount) || listAmount < amount) {
    throw new Error('We could not confirm the price. Please try again.');
  }
  return {amount, listAmount, discount: data.discount || null, provider: product?.provider || data.provider || null, payLater: (product ? product.pay_later : data.pay_later) === true};
}

function paymentDestination(raw, provider) {
  const destination = new URL(raw);
  const hosts = provider === 'stitch' ? ['express.stitch.money'] : [];
  if (destination.protocol !== 'https:' || !hosts.includes(destination.hostname) || destination.username || destination.password || destination.port) throw new Error('Unexpected checkout destination.');
  return destination.href;
}

// Share only a currently running catalog request. Settled prices are never cached.
let catalogRequest = null;
function memberCatalog() {
  if (!catalogRequest) {
    catalogRequest = (async () => {
      const response = await fetch(MEMBERS_BUY_URL, {
        cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(12000),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'We could not confirm the price. Please try again.');
      return data;
    })().finally(() => { catalogRequest = null; });
  }
  return catalogRequest;
}

async function memberQuote(tier, code = '') {
  if (location.hostname === 'joinecomsa.co.za' && ['YOURNEXT40','BUILDFOR60','NEXTMOVE60','YOURNEXT30'].includes(code.trim().toUpperCase())) throw new Error('This promotion is not available on this storefront. Remove the code to continue at the regular price.');
  if (!code) return normaliseQuote(await memberCatalog(), tier);
  const response = await fetch(`${MEMBERS_BUY_URL}?tier=${encodeURIComponent(tier)}&code=${encodeURIComponent(code)}`, {
    cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(12000),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'We could not confirm the price. Please try again.');
  return normaliseQuote(data, tier);
}

// Meta's browser id (_fbp) and ad click id (_fbc), sent with the order so the
// members API can attach them to its server-side InitiateCheckout and Purchase.
// Without them Meta receives the sale but cannot tie it to the ad that earned
// it. An ad click whose cookie was not written (blocked, or the pixel had not
// loaded yet) is rebuilt from the fbclid in the landing URL, in Meta's format.
function metaSignals() {
  const out = {};
  try {
    const cookie = name => (document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)')) || [])[1] || '';
    const shape = /^fb\.\d\.\d{10,13}\.[A-Za-z0-9_.-]{1,400}$/;
    const fbp = cookie('_fbp');
    let fbc = cookie('_fbc');
    if (!fbc) {
      const clickId = new URLSearchParams(location.search).get('fbclid');
      if (clickId && /^[A-Za-z0-9_-]{10,400}$/.test(clickId)) fbc = 'fb.1.' + Date.now() + '.' + clickId;
    }
    if (shape.test(fbp)) out.fbp = fbp;
    if (shape.test(fbc)) out.fbc = fbc;
  } catch { /* an ads signal must never stop a payment */ }
  return out;
}

// TikTok's equivalents, sent with the order for the same reason: ttclid is the
// ad click id and _ttp the browser id. The click id is only ever in the landing
// URL, so track.js keeps it for seven days and it is read back here.
function tiktokSignals() {
  const out = {};
  try {
    const cookie = name => (document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)')) || [])[1] || '';
    let ttclid = new URLSearchParams(location.search).get('ttclid');
    if (!ttclid) {
      const kept = JSON.parse(localStorage.getItem('esa_ttclid') || 'null');
      if (kept && Date.now() - kept.at < 7 * 24 * 3600 * 1000) ttclid = kept.id;
    }
    // Last, the pixel's own cookie. It holds <click id>.<13-digit ms>; TikTok
    // matches on the click id alone, so the time it was written is dropped.
    if (!ttclid) ttclid = cookie('ttclid').replace(/\.\d{13}$/, '');
    // The browser id is sent as the cookie holds it: <id>.tt.1.<ms>, dots included.
    const ttp = cookie('_ttp');
    if (/^[A-Za-z0-9_.-]{10,600}$/.test(ttclid || '')) out.ttclid = ttclid;
    if (/^[A-Za-z0-9_.-]{10,120}$/.test(ttp)) out.ttp = ttp;
  } catch { /* an ads signal must never stop a payment */ }
  return out;
}

function valueStack(tier) {
  const copy = BUY_COPY[tier];
  const items = list => `<ul class="value-items">${list.map(item => `<li><strong>${escapeCopy(item.label)}</strong>${item.detail ? `<p>${escapeCopy(item.detail)}</p>` : ''}</li>`).join('')}</ul>`;
  return `<div class="value-stack">${copy.sections.map(section => `<section class="value-group"><h3>${escapeCopy(section.title)}</h3><p class="benefit-preview">${escapeCopy(section.summary || '')}</p>${items(section.items)}</section>`).join('')}
    ${copy.bonuses ? `<section class="value-group"><h3>Member extras</h3><p class="benefit-preview">Progress tracking and member connections</p>${items(copy.bonuses)}</section>` : ''}
    ${copy.compare ? `<section class="value-compare"><h3>${escapeCopy(copy.compare.title)}</h3>${copy.compare.rows.map(row => `<div class="value-comparison"><div><strong>${escapeCopy(row.label)}</strong>${row.detail ? `<p>${escapeCopy(row.detail)}</p>` : ''}</div><strong>${escapeCopy(row.amount)}</strong></div>`).join('')}${copy.compare.footer ? `<p class="comparison-footer">${escapeCopy(copy.compare.footer).replace('R849', priceSpan('community'))}</p>` : ''}</section>` : ''}
    ${copy.note ? `<p class="notice">${escapeCopy(copy.note)}</p>` : ''}</div>`;
}

function memberOffer(tier = 'community') {
  const copy = BUY_COPY[tier];
  return `<section class="hero compact-hero"><div class="wrap offer-heading"><p class="eyebrow">Ecom SA · ${escapeCopy(copy.eyebrow)}</p><h1>${escapeCopy(copy.headline)}</h1><div class="offer-price"><strong>${priceSpan(tier)}</strong><span>once off</span></div>${tier === 'community' ? priceRise() : ''}<p class="lead">${escapeCopy(copy.blurb)}</p>${cta('Continue to checkout', 'checkout-' + tier)}<p class="fine">One payment. Shopify, products and ad spend are extra.</p></div></section><section class="section"><div class="wrap offer-details">${valueStack(tier)}</div></section>${closing('Know what you are choosing.', 'Review what is included, ask anything you are unsure about, then choose your next step. Store and advertising costs remain separate.', 'Continue to checkout', 'checkout-' + tier)}`;
}

function expressDetails(tier, checkout = false) {
  if (!['store','complete'].includes(tier)) return '';
  const terms = 'The 6-hour window starts after verified payment, working Shopify collaborator access and your complete brand/product brief. Arrange access immediately after payment. Never send passwords or login codes. Shopify store only; launch creative and ads are not accelerated.';
  return checkout
    ? `<div class="express-option"><label class="purchase-consent"><input type="checkbox" name="express" data-express><span><strong>Add 6-hour Shopify delivery — R1,000 extra</strong></span></label><p class="fine">${terms}</p></div>`
    : `<div class="express-option"><h3>Need your Shopify store in 6 hours?</h3><p>Add express delivery for <strong>R1,000 once off</strong>. Optional on this package.</p><p class="fine">${terms}</p><a class="text-link" href="/checkout/${tier}/?express=1">Choose express delivery ↗</a></div>`;
}

function storefrontDoneForYou() {
  return `<section class="hero compact-hero"><div class="wrap offer-heading"><p class="eyebrow">Ecom SA · Done4U E-Commerce</p><h1>Your Shopify store.<br><em>Built with you in mind.</em></h1><p class="lead">If the technical setup is holding you back, choose help with the build. Need creative too, or already have a store? Compare the three services below before you pay.</p><div class="offer-options">${['store','complete','ads'].map(tier => `<a href="/checkout/${tier}/"><span>${escapeCopy(BUY_COPY[tier].eyebrow)}</span><strong>${priceSpan(tier)}</strong><span>View what is included ↗</span></a>`).join('')}</div><p class="fine">One payment per service. Community access, Shopify and advertising spend are separate.</p></div></section>${['store','complete','ads'].map(tier => `<section class="section service-section"><div class="wrap offer-details"><p class="eyebrow">${escapeCopy(BUY_COPY[tier].eyebrow)}</p><h2>${escapeCopy(BUY_COPY[tier].headline)}</h2><div class="offer-price"><strong>${priceSpan(tier)}</strong><span>once off</span></div><p class="lead">${escapeCopy(BUY_COPY[tier].blurb)}</p>${valueStack(tier)}${expressDetails(tier)}${cta('Continue to checkout','checkout-'+tier)}</div></section>`).join('')}`;
}

function memberCheckout(tier) {
  const copy = BUY_COPY[tier];
  return `<section class="checkout member-checkout"><div class="wrap member-checkout-grid"><div class="checkout-details"><a class="text-link" href="${tier === 'community' ? '/community/' : '/done-for-you'}">← Back to the offer</a><p class="eyebrow">Ecom SA · ${escapeCopy(copy.eyebrow)}</p><h1>${escapeCopy(copy.headline)}</h1><div class="offer-price"><strong>${priceSpan(tier)}</strong><span>once off</span></div>${tier === 'community' ? priceRise() : ''}<p class="lead">${escapeCopy(copy.blurb)}</p><details class="checkout-inclusions"><summary>Everything included</summary>${valueStack(tier)}</details></div><form class="member-payment-form" data-member-tier="${tier}"><h2>Your details</h2>${expressDetails(tier, true)}<label class="payment-email" for="payment-name">Full name<input id="payment-name" name="buyer_name" type="text" autocomplete="name" maxlength="100" minlength="3" required placeholder="Your full name"></label><label class="payment-email" for="payment-email">Email<input id="payment-email" name="email" type="email" autocomplete="email" maxlength="254" required placeholder="you@example.com"></label>${tier === 'community' ? '<p class="fine">Use an email you can open now. Your purchase confirmation and sign-in code go here.</p>' : ''}<label class="payment-email" for="payment-whatsapp">WhatsApp number<input id="payment-whatsapp" name="whatsapp" type="tel" autocomplete="tel" maxlength="25" minlength="7" required placeholder="+27"></label><p class="fine">For purchase and access support only. Not marketing consent.</p><label class="payment-email" for="payment-code">Discount code (optional)</label><div class="discount-control"><input id="payment-code" name="code" type="text" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false"><button type="button" data-apply-code>Apply</button></div><p class="discount-status" role="status" data-discount-status></p><div class="summary-row"><span>Total · ZAR</span><strong data-checkout-total>Checking price</strong></div>${purchaseDisclosure()}<p id="payment-message" role="status">Checking secure checkout availability…</p><button id="member-pay" class="cta full" type="submit" disabled>Continue to Stitch ${arrow}</button><p class="fine" data-provider-note>Payment opens securely on Stitch. Your confirmation follows after verified payment.</p></form></div></section>`;
}

async function setupMemberCheckout() {
  const form = document.querySelector('[data-member-tier]');
  if (!form) return;
  const baseTier = form.dataset.memberTier, pay = form.querySelector('#member-pay');
  // Consent is separate from required purchase terms and never preselected.
  const reminderLabel = document.createElement('label');
  reminderLabel.style.cssText = 'display:flex;gap:10px;align-items:flex-start;font-size:12px;line-height:19px;margin:18px 0;color:#58695f';
  const reminderInput = document.createElement('input');
  reminderInput.type = 'checkbox'; reminderInput.name = 'recovery_consent';
  reminderInput.style.cssText = 'flex:0 0 auto;width:16px;height:16px;margin-top:2px;accent-color:#126b48';
  const reminderCopy = document.createElement('span');
  reminderCopy.textContent = 'Email me up to two reminders about this checkout if I don’t complete it. Optional; unsubscribe anytime.';
  reminderLabel.append(reminderInput, reminderCopy); pay.before(reminderLabel);
  const code = form.querySelector('#payment-code'), apply = form.querySelector('[data-apply-code]');
  const message = form.querySelector('#payment-message'), discountStatus = form.querySelector('[data-discount-status]');
  const total = form.querySelector('[data-checkout-total]');
  const express = form.querySelector('[data-express]');
  if (express) express.checked = new URLSearchParams(location.search).get('express') === '1';
  const providerNote = form.querySelector('[data-provider-note]');
  // The headline price is the price this buyer pays. A code applied in the form
  // used to leave the full price showing at the top of the page.
  const headline = form.closest?.('.member-checkout-grid')?.querySelector('.checkout-details .offer-price [data-tier-price]');
  const showHeadline = next => {
    if (!headline || express?.checked) return;
    const box = headline.closest('.offer-price');
    let was = box.querySelector('del[data-list-price]'), note = box.parentNode.querySelector('[data-offer-deadline]');
    headline.textContent = rand(next.amount); headline.dataset.priceState = 'ready'; headline.dataset.quoted = '';
    if (!next.discount || next.listAmount <= next.amount) { was?.remove(); note?.remove(); return; }
    if (!was) { was = document.createElement('del'); was.dataset.listPrice = ''; box.prepend(was); }
    was.textContent = rand(next.listAmount); was.setAttribute('aria-label', 'Full price ' + rand(next.listAmount));
    if (!note) { note = document.createElement('p'); note.className = 'offer-deadline'; note.dataset.offerDeadline = ''; box.after(note); }
    const code = String(next.discount.code || '').toUpperCase(), label = next.discount.label || code;
    note.textContent = 'You save ' + rand(next.listAmount - next.amount) + (label ? ' (' + label + ')' : '') + '.'
      // Some sale prices can be paid over time (the members site says which),
      // so "pay in full" is only said where that is the condition.
      + (['BUILDFOR60', 'YOURNEXT40'].includes(code) ? ' Black Friday price: ' + (next.payLater ? 'order' : 'pay in full') + ' by 30 November 2026.' : '');
  };
  const query = new URLSearchParams(location.search);
  const saleEnded = location.hostname === 'joinecomsa.co.za' || Date.now() >= 1796076000000;
  const linkCode = query.get('code')?.trim().toUpperCase();
  if (query.has('code') && !(saleEnded && ['BUILDFOR60', 'YOURNEXT40'].includes(linkCode))) {
    code.value = query.get('code').slice(0,40);
  }
  // A Pay Later link carries no code, because most sale prices must be paid in
  // full. Where the members site lets this package's sale price be paid over
  // time, the buyer who chose to pay over time gets the sale price as well.
  if (!saleEnded && !code.value && query.get('payment') === 'pay-later') {
    const saleCode = ['community', 'course', 'store-review'].includes(baseTier) ? 'YOURNEXT40' : 'BUILDFOR60';
    try { const sale = await memberQuote(baseTier, saleCode); if (sale.discount && sale.payLater) code.value = saleCode; } catch { /* no sale price for this package */ }
  }
  const funnelMode = !saleEnded && query.get('funnel') === 'esa_identity_v1';
  // An empty code box invites a buyer to leave and hunt for a code. It stays
  // one tap away; a code that arrived with the link is shown as before.
  const codeLabel = form.querySelector('label[for="payment-code"]'), codeBox = code.parentNode;
  if (codeLabel && codeBox && !code.value) {
    const reveal = document.createElement('button');
    reveal.type = 'button'; reveal.className = 'code-reveal'; reveal.textContent = 'Have a discount code?';
    codeLabel.hidden = codeBox.hidden = true;
    reveal.addEventListener('click', () => { codeLabel.hidden = codeBox.hidden = false; reveal.remove(); code.focus(); });
    codeLabel.before(reveal);
  }
  // "I can't afford it right now" is the reason buyers give most. Pay Later
  // answers it, so say whether it applies to this exact total. The members API
  // reports it per quote: most discounted totals lose it, some keep it.
  const laterNote = document.createElement('p');
  laterNote.className = 'pay-later-note'; laterNote.hidden = true;
  const laterText = document.createElement('span'), laterSwitch = document.createElement('button');
  laterSwitch.type = 'button'; laterSwitch.className = 'pay-later-switch'; laterSwitch.hidden = true;
  laterSwitch.textContent = 'Pay over time instead';
  laterSwitch.onclick = () => { code.value = ''; refreshQuote(); };
  laterNote.append(laterText, laterSwitch);
  pay.before(laterNote);
  // Stitch's own wording for its interest-free split of two to six payments.
  const payLaterExample = amount => 'up to 6 interest-free payments from ' + payLaterFrom(amount) + ' a month. Subject to approval by Stitch. Payments stay due whether or not your store makes sales.';
  const showPayLater = next => {
    laterSwitch.hidden = true;
    if (next.payLater) {
      laterText.textContent = 'Want to pay over time? Choose Pay Later on the Stitch page: ' + payLaterExample(next.amount);
      laterNote.hidden = false;
      return;
    }
    laterNote.hidden = true;
    if (!next.discount) return;
    // This discounted total cannot be paid over time; the full price may be.
    const tier = selectedTier();
    memberCatalog().then(data => {
      const product = data.products?.find(item => item.tier === tier);
      if (quote !== next || product?.pay_later !== true) return;
      laterText.textContent = 'Pay Later is not available with this discount. At the full price of ' + rand(product.amount) + ' you can pay over time: ' + payLaterExample(product.amount) + ' ';
      laterSwitch.hidden = false; laterNote.hidden = false;
    }).catch(() => {});
  };
  // The pay button stays off until the details are valid. Say what is missing,
  // so a greyed-out button is never a dead end.
  const consent = form.querySelector('#purchase-consent');
  const payHint = document.createElement('p');
  payHint.className = 'pay-hint'; payHint.hidden = true;
  pay.before(payHint);
  let touched = false;
  const missing = () => {
    const {buyer_name: name, email, whatsapp: phone} = form.elements;
    return name.validationMessage || email.validationMessage || phone.validationMessage
      || (consent && !consent.checked ? 'Tick the box to accept the Terms & Conditions.' : '');
  };
  let funnelSummary;
  if(funnelMode){
    document.documentElement.classList.add('esa-combined-checkout');
    const names={community:'The Unlock',store:'We Build It','store-5000':'We Build It and More'};
    funnelSummary=document.createElement('section');funnelSummary.className='funnel-checkout-summary';
    funnelSummary.innerHTML='<p class="eyebrow">04 / 04 · YOUR CHOICES &amp; YOUR OFFER</p><ul class="funnel-choices"></ul><h1></h1><p class="funnel-original" hidden></p><p class="funnel-quote">Confirming your offer…</p><p class="funnel-saving"></p><p class="funnel-included"></p><div class="funnel-pay-later"><strong>Get access now. Don’t pay it all upfront.</strong><p>Start building today and spread the cost with Buy Now, Pay Later.</p><a class="funnel-payment-switch"></a><small>Subject to approval. Full price applies. Repayments remain due regardless of sales.</small></div>';
    try{const choices=JSON.parse(query.get('tile_text')||'[]');if(Array.isArray(choices))choices.slice(0,3).filter(t=>typeof t==='string').forEach(t=>{const li=document.createElement('li');li.textContent=t.slice(0,250);funnelSummary.querySelector('.funnel-choices').append(li);});}catch{}
    funnelSummary.querySelector('h1').textContent=names[baseTier]||'Your ESA package';
    funnelSummary.querySelector('.funnel-included').textContent=baseTier==='store'?'Your Shopify store built + 3 months of mentorship.':baseTier==='community'?'Lessons, store tools, Discord and WhatsApp community.':'Store build + 30 days management + 1 month mentorship.';
    const switchLink=funnelSummary.querySelector('a'),switchURL=new URL(location.href),later=query.get('payment')==='pay-later';
    if(later){switchURL.searchParams.delete('payment');switchURL.searchParams.set('code',baseTier==='community'?'YOURNEXT40':'BUILDFOR60');switchLink.textContent='Pay in full with my discount →';}
    else{switchURL.searchParams.delete('code');switchURL.searchParams.set('payment','pay-later');switchLink.textContent='Get started. Pay over time →';}
    switchLink.href=switchURL.href;
    form.prepend(funnelSummary);
    const inclusions=document.querySelector('.checkout-inclusions');if(inclusions){inclusions.open=false;form.append(inclusions);}
  }

  const cancellation = query.get('cancelled') === '1' ? 'Payment cancelled. You have not completed this purchase. ' : query.get('failed') === '1' ? 'Payment did not complete. Please try again. ' : '';
  const selectedTier = () => baseTier + (express?.checked ? '-express' : '');
  let quote = null, pricedCode = '', pricedTier = '', busy = false, request = 0;
  let rejectedCode = '', listAmount = null;
  const enteredCode = () => code.value.trim().toUpperCase();
  const validateDetails = () => {
    const name = form.elements.buyer_name, email = form.elements.email, phone = form.elements.whatsapp;
    name.setCustomValidity(name.value.trim().replace(/\s+/g, ' ').length >= Math.max(3,name.minLength || 3) ? '' : 'Enter your full name (at least 3 characters).');
    email.setCustomValidity(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()) ? '' : 'Enter a valid email address.');
    const number = phone.value.trim(), digits = number.replace(/\D/g, '');
    phone.setCustomValidity((!number && !phone.required) || (/^\+?[0-9 ()-]+$/.test(number) && digits.length >= 7 && digits.length <= 15) ? '' : 'Enter a valid WhatsApp number, including the country code.');
  };
  const sync = () => {
    validateDetails();
    const priced = !busy && quote && enteredCode() === pricedCode && selectedTier() === pricedTier;
    pay.disabled = !priced || !form.checkValidity();
    const hint = touched && priced && pay.disabled ? missing() : '';
    payHint.textContent = hint; payHint.hidden = !hint;
    apply.disabled = busy; if (express) express.disabled = busy;
  };
  const refreshQuote = async () => {
    const id = ++request, requestedCode = enteredCode(), tier = selectedTier();
    if (pricedTier !== tier) listAmount = null;
    rejectedCode = ''; apply.textContent = 'Apply';
    quote = null; sync(); total.textContent = 'Checking price'; total.dataset.priceState = 'loading'; discountStatus.textContent = '';
    laterNote.hidden = true;
    try {
      const next = await memberQuote(tier, requestedCode);
      if (id !== request || !form.isConnected || requestedCode !== enteredCode() || tier !== selectedTier()) return null;
      if (next.provider && next.provider !== 'stitch') throw new Error('Checkout is being updated. Please try again shortly.');
      quote = next; pricedCode = requestedCode; pricedTier = tier;
      listAmount = next.listAmount;
      total.textContent = rand(next.amount);
      total.dataset.priceState = 'ready';
      if(funnelSummary){
        funnelSummary.querySelector('.funnel-quote').textContent=rand(next.amount)+' once off';
        const original=funnelSummary.querySelector('.funnel-original');original.replaceChildren();original.hidden=!next.discount;if(next.discount){const label=document.createElement('span');label.textContent='Full price ';const del=document.createElement('del');del.textContent=rand(next.listAmount);original.append(label,del);} 
        // Where the sale price itself can be paid over time, there is nothing to
        // switch between: one price, paid in full or over time on Stitch's page.
        const laterBox=funnelSummary.querySelector('.funnel-pay-later'),both=!!next.discount&&next.payLater;
        laterBox.querySelector('a').hidden=both;
        laterBox.querySelector('p').textContent=both?'Pay '+rand(next.amount)+' over time: up to 6 interest-free payments from '+payLaterFrom(next.amount)+' a month. Choose Pay Later on the Stitch page.':'Start building today and spread the cost with Buy Now, Pay Later.';
        laterBox.querySelector('small').textContent=both?'Subject to approval by Stitch. Repayments remain due regardless of sales.':'Subject to approval. Full price applies. Repayments remain due regardless of sales.';
        funnelSummary.querySelector('.funnel-saving').textContent=next.discount?(next.discount.label||next.discount.code)+' · '+rand(next.listAmount-next.amount)+' saved · Full price '+rand(next.listAmount)+' · Code '+next.discount.code+' applied':query.get('payment')==='pay-later'?'Full price. Pay Later subject to approval; the pay-in-full discount does not apply.':'Full price. No discount applied.';
      }

      discountStatus.textContent = next.discount ? `${next.discount.label || next.discount.code}: ${rand(next.listAmount - next.amount)} saved.` : requestedCode ? 'No discount was applied.' : '';
      pay.textContent = 'Pay ' + rand(next.amount) + ' securely';
      showHeadline(next);
      showPayLater(next);
      if (providerNote) providerNote.textContent = 'Payment opens securely on Stitch. Your confirmation and access details follow after verified payment.';
      message.textContent = cancellation + (baseTier === 'mentorship' ? 'One month of access. No automatic renewal.' : express?.checked ? 'Includes 6-hour Shopify delivery. One payment.' : 'One payment. No subscription.');
      return next;
    } catch (error) {
      if (id === request && form.isConnected && requestedCode === enteredCode() && tier === selectedTier()) {
        if (requestedCode && error.message === 'That code is not valid for this purchase.') {
          rejectedCode = requestedCode;
          discountStatus.textContent = 'This code cannot be used for this package. Remove it or try another code.';
          message.textContent = 'Remove the code to confirm your total and continue.';
          total.textContent = listAmount ? rand(listAmount) : 'Confirm price without code';
          total.dataset.priceState = 'needs-confirmation';
          apply.textContent = 'Remove code';
        } else {
          message.textContent = error.message === 'Failed to fetch' ? 'Unable to connect. Check your connection, then tap Retry price.' : error.message || 'Checkout is unavailable. Please try again.';
          total.textContent = 'Price unavailable'; total.dataset.priceState = 'unavailable';
          apply.textContent = 'Retry price';
        }
      }
      return null;
    } finally {if (id === request) sync();}
  };
  form.addEventListener('input', event => {
    touched = true;
    if (event?.target === code) {
      rejectedCode = ''; apply.textContent = 'Apply';
      if (!enteredCode()) return refreshQuote();
    }
    if (enteredCode() !== pricedCode) {quote = null; total.textContent = 'Apply code to confirm total'; total.dataset.priceState = 'loading'; discountStatus.textContent = ''; }
    sync();
  });
  form.addEventListener('change', () => { touched = true; sync(); });
  form.addEventListener('focusin', () => { touched = true; sync(); });
  window.addEventListener?.('pageshow', sync);
  express?.addEventListener('change', refreshQuote);
  apply.addEventListener('click', () => {
    if (rejectedCode && rejectedCode === enteredCode()) code.value = '';
    return refreshQuote();
  });
  code.addEventListener('keydown', event => {if (event.key === 'Enter') {event.preventDefault(); refreshQuote();}});
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (pay.disabled || !form.reportValidity()) return;
    const displayedAmount = quote.amount;
    busy = true; sync();
    // Reconfirm the displayed total before creating a checkout at a date boundary.
    const fresh = await refreshQuote();
    if (!fresh || fresh.amount !== displayedAmount) {
      if (fresh) message.textContent = 'The price has changed. Review the new total, then continue.';
      busy = false; sync(); return;
    }
    if (!form.isConnected || !form.reportValidity()) {busy = false; sync(); return;}
    message.textContent = 'Opening secure payment…';
    try {
      const response = await fetch(MEMBERS_BUY_URL, {method:'POST', credentials:'omit', headers:{'Content-Type':'application/json'}, signal:AbortSignal.timeout(20000), body:JSON.stringify({
        tier:pricedTier, buyer_name:form.elements.buyer_name.value.trim(), email:form.elements.email.value.trim(), whatsapp:form.elements.whatsapp.value.trim(), code:pricedCode,
        recovery_consent: reminderInput.checked,
        ...metaSignals(),
        ...tiktokSignals(),
      })});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Checkout could not open. Please try again.');
      const destination = paymentDestination(data.redirectUrl, data.provider || fresh.provider || 'stitch');
      if (form.isConnected) window.location.assign(destination);
    } catch (error) {message.textContent = error.message || 'Checkout could not open. Please try again.'; busy = false; sync();}
  });
  // Say what happens after the button, so paying is not a leap of faith. Each
  // step is what the members site does after payment: its access email, its
  // thank-you page and its handover email.
  const journey = ['community', 'course', 'mentorship'].includes(baseTier.replace(/-\d$/, '')) ? [
    'Pay on Stitch’s secure page.',
    'Your confirmation and sign-in code arrive at the email you entered. Nothing within the hour? Message us.',
    'Sign in with that email and open My Courses. Start with one lesson.',
    baseTier === 'course' ? 'Revisit any lesson as you build.' : 'Ask in the Discord and WhatsApp groups when you are stuck. We reply in about 15 minutes on average.',
  ] : baseTier === 'store-review' ? [
    'Pay on Stitch’s secure page.',
    'Your WhatsApp link for the review follows after payment.',
    'Send Josh your store link and your questions. He tells you what to fix first.',
  ] : [
    'Pay on Stitch’s secure page.',
    'Your confirmation and next steps arrive at the email you entered.',
    'We contact you for your brief and Shopify collaborator access. Never a password.',
    // The 5 to 7 days is the owner's commitment for We Build It only.
    baseTier === 'store' ? 'We build it in 5 to 7 days from your complete brief (6 hours with express delivery), with an update every 2 to 3 days.' : 'We build it and keep you updated.',
    'We walk you through the handover. The store stays yours.',
  ];
  const steps = document.createElement('ol');
  steps.className = 'after-pay';
  steps.ariaLabel = 'What happens next';
  for (const text of journey) { const step = document.createElement('li'); step.textContent = text; steps.append(step); }
  const stepsTitle = document.createElement('p');
  stepsTitle.className = 'after-pay-title'; stepsTitle.textContent = 'What happens next';
  // Trust in a real person is a reason people buy; keep Josh one tap away.
  const ask = document.createElement('p'), askLink = document.createElement('a');
  ask.className = 'after-pay-ask'; ask.textContent = 'A question before you pay? ';
  askLink.href = 'https://wa.me/27812705358'; askLink.textContent = 'WhatsApp Josh'; askLink.target = '_blank'; askLink.rel = 'noopener';
  ask.append(askLink);
  const afterPay = providerNote?.after ? providerNote : pay;
  afterPay.after?.(stepsTitle, steps, ask);
  // On a phone the form follows the price; what is included and the proof come
  // after it. The stylesheet already shows them in that order, so this move only
  // makes reading and keyboard order match what is on screen.
  if (!funnelMode && window.matchMedia?.('(max-width:700px)').matches) {
    const after = document.createElement('div');
    after.className = 'checkout-after';
    document.querySelectorAll?.('.checkout-details > .lead, .checkout-details > .checkout-preview, .checkout-details > .checkout-inclusions, .checkout-details > .esa-package-proof')
      .forEach(node => after.append(node));
    // Josh's video follows the form too: a buyer at the checkout sees where to
    // pay first, and the reasons are one scroll below.
    const film = form.closest?.('.member-checkout')?.querySelector('.build-checkout-vsl');
    if (film) after.prepend(film);
    if (after.childNodes.length) form.after(after);
  }
  await refreshQuote();
}

function storefrontHtml(html) {
  return html
    .replace(/(<a class="cta[^"]*"[^>]*>)([^<]*R849[^<]*)/g, '$1<span class="price-label">$2</span>')
    .replace(/(<summary>)([^<]*R849[^<]*)(<\/summary>)/g, '$1<span>$2</span>$3')
    .replaceAll('R849', priceSpan('community'));
}
function heroMembershipSummary() {
  const copy = BUY_COPY.community;
  const groups = [...copy.sections, {title:'Also included', items:copy.bonuses}];
  return `<aside class="hero-membership-summary" aria-labelledby="hero-benefits-title"><h2 id="hero-benefits-title">Everything you get</h2>${groups.map(group => `<div class="hero-benefit-group"><h3>${escapeCopy(group.title)}</h3><ul>${group.items.map(item => `<li><span>${escapeCopy(item.label)}</span><strong>Included</strong></li>`).join('')}</ul></div>`).join('')}<div class="hero-benefit-total"><span>Your membership</span><strong>${priceSpan('community')} <small>once off</small></strong></div></aside>`;
}
function homepageMembershipStack() {
  return `<section class="section membership-inclusions" aria-labelledby="membership-inclusions-title"><div class="wrap membership-inclusions-inner"><p class="eyebrow">Included with ESA membership</p><h2 id="membership-inclusions-title">Everything you get.</h2><p class="lead">Lessons, store tools and support. All included in one membership.</p>${valueStack('community')}<div class="membership-stack-join"><div class="offer-price"><strong>${priceSpan('community')}</strong><span>once off. No monthly membership fee.</span></div>${cta('Get Community Access', 'checkout-community')}<p class="fine">Mastermind sessions, Done4U services and personal mentorship are separate. Shopify, products and ad spend are extra.</p></div></div></section>`;
}
const previousHome = pages.home;
pages.home = () => storefrontHtml(previousHome())
  .replace('You want to start an online store. But every video gives you another answer. Get a clear build plan, store lessons, AI prompts, Meta Ads training and a community to share questions with.', 'Watched the videos, but still unsure what to sell or where to start? Follow practical lessons, work through your store setup and ask questions in a South African community.')
  .replace(introVideo(), `<div class="hero-right-column">${introVideo()}${southAfricaVideo()}${heroMembershipSummary()}</div>`)
  .replace('<p class="fine">Pay once.', priceRise() + '<p class="fine">Pay once.')
  .replace('<div class="slim-strip">', homepageMembershipStack() + '<div class="slim-strip">')
  .replace('<div class="price"><span data-tier-price="community">', '<div class="price"><span data-tier-price="community">');
pages.community = () => memberOffer('community');
pages['done-for-you'] = storefrontDoneForYou;
const previousTerms = pages.terms;
pages.terms = () => storefrontHtml(previousTerms());

let priceRefreshTimer;
async function setupStorefrontPrices() {
  clearTimeout(priceRefreshTimer);
  const nodes = [...document.querySelectorAll('[data-tier-price]')];
  if (!nodes.length) return;
  try {
    const response = await fetch(MEMBERS_BUY_URL, {cache:'no-store', credentials:'omit', signal:AbortSignal.timeout(12000)});
    if (!response.ok) throw new Error('Price unavailable');
    const catalog = await response.json();
    for (const tier of new Set(nodes.map(node => node.dataset.tierPrice))) {
      const price = normaliseQuote(catalog, tier);
      nodes.filter(node => node.dataset.tierPrice === tier && node.isConnected).forEach(node => {node.textContent = rand(price.amount);});
      if (tier === 'community' && nodes.some(node => node.isConnected && node.dataset.tierPrice === tier)) {
        const context = membershipPriceContext(price.amount);
        document.querySelectorAll('[data-price-rise]').forEach(node => {node.textContent = context.next; node.hidden = !context.next;});
        if (document.querySelector('.hero-home') || document.querySelector('.offer-heading')?.textContent.includes('MEMBERSHIP') || document.querySelector('[data-member-tier="community"]')) {
          document.querySelectorAll('[data-previous-price]').forEach(node => {node.hidden = !context.previous; node.textContent = context.previous ? rand(context.previous) : '';});
        }
      }
    }
  } catch {
    nodes.filter(node => node.isConnected).forEach(node => {node.textContent = 'Price unavailable';});
    document.querySelectorAll('[data-price-rise], [data-previous-price]').forEach(node => {node.hidden = true;});
  }
  if (nodes.some(node => node.isConnected)) priceRefreshTimer = setTimeout(setupStorefrontPrices, 60000);
}

function introVideo() {return `<aside class="intro-video-card" aria-label="Joshua's Ecom SA introduction"><div class="video-heading"><p class="eyebrow">Hear it from Joshua</p><span>3 min 12 sec</span></div><div class="video-shell"><video controls playsinline preload="none" poster="/esa/media/ecom-sa-intro-poster.jpg" width="960" height="540" aria-label="Ecom SA introduction with Joshua" data-intro-video><source src="/esa/media/ecom-sa-intro-light.mp4" type="video/mp4">Your browser does not support embedded video. <a href="/esa/media/ecom-sa-intro-light.mp4">Open the video</a>.</video></div><div class="video-caption"><strong>The person behind Ecom SA.</strong><button type="button" class="video-sound" data-video-sound>Play Joshua's introduction ↗</button><span data-video-status role="status" hidden></span></div></aside>`;}
function southAfricaVideo() {
  return `<aside class="intro-video-card" aria-label="E-commerce in South Africa video"><div class="video-heading"><p class="eyebrow">E-commerce in South Africa</p><span>7 min 12 sec</span></div><div class="video-shell"><video controls playsinline preload="none" poster="/esa/media/ecommerce-south-africa-poster.jpg" width="960" height="540" aria-label="E-commerce in South Africa" data-south-africa-video><source src="/esa/media/ecommerce-south-africa.mp4" type="video/mp4">Your browser does not support embedded video. <a href="/esa/media/ecommerce-south-africa.mp4">Open the video</a>.</video></div><div class="video-caption"><button type="button" class="video-sound" data-south-africa-play>Play video ↗</button><span data-south-africa-status role="status" hidden></span></div></aside>`;
}
function setupSouthAfricaVideo() {
  const video = document.querySelector('[data-south-africa-video]');
  if (!video) return;
  const button = document.querySelector('[data-south-africa-play]');
  const status = document.querySelector('[data-south-africa-status]');
  const sync = () => {button.textContent = video.paused ? 'Play video ↗' : 'Pause video';};
  video.addEventListener('play', sync);
  video.addEventListener('pause', sync);
  video.addEventListener('error', () => {status.hidden = false; status.textContent = 'The video could not load. Please try again.';});
  button.addEventListener('click', () => {
    if (video.paused) video.play().catch(() => {status.hidden = false; status.textContent = 'Press play on the video to try again.';});
    else video.pause();
  });
  const players = [...document.querySelectorAll('.hero-right-column video')];
  players.forEach(player => player.addEventListener('play', () => {
    players.forEach(other => {if (other !== player) other.pause();});
  }));
}
function setupIntroVideo() {
  const video = document.querySelector('[data-intro-video]'), button = document.querySelector('[data-video-sound]'), status = document.querySelector('[data-video-status]');
  if (!video || !button) return;
  const sync = () => {button.textContent = video.paused ? "Play Joshua's introduction ↗" : 'Pause introduction';};
  video.addEventListener('play', sync); video.addEventListener('pause', sync);
  video.addEventListener('error', () => {status.hidden = false; status.textContent = 'The video could not load. Please try again.';});
  button.addEventListener('click', () => {if (video.paused) video.play().catch(() => {status.hidden = false; status.textContent = 'Press play on the video to try again.';}); else video.pause();});
}

const beforeStorefrontRender = render;
let mobileLayoutCleanup = () => {};
function setupMobileLayout() {
  mobileLayoutCleanup();
  const phone = window.matchMedia('(max-width: 700px)');
  const update = () => {
    const hero = document.querySelector('.hero-home');
    document.querySelectorAll('.value-group, .hero-benefit-group, .value-compare').forEach(group => {
      const existing = group.querySelector(':scope > details.mobile-benefit-group');
      if (phone.matches && !existing) {
        const heading = group.querySelector(':scope > h3');
        if (!heading) return;
        const details = document.createElement('details');
        details.className = 'mobile-benefit-group';
        const summary = document.createElement('summary');
        const label = document.createElement('span');
        label.className = 'benefit-summary-label';
        label.append(heading);
        const preview = group.querySelector(':scope > .benefit-preview');
        if (preview) label.append(preview);
        summary.append(label);
        details.append(summary, ...group.childNodes);
        group.append(details);
      } else if (!phone.matches && existing) {
        const summary = existing.querySelector('summary');
        group.append(...summary.querySelector('.benefit-summary-label').childNodes);
        summary.remove();
        group.append(...existing.childNodes);
        existing.remove();
      }
    });
    document.querySelectorAll('.site-header nav a').forEach(link => {
      link.dataset.fullLabel ||= link.textContent;
      const labels = {'/mastermind/':'Mastermind','/community/':'Membership','/done-for-you':'Store build'};
      link.textContent = phone.matches ? labels[link.pathname] || link.dataset.fullLabel : link.dataset.fullLabel;
    });
    const header = document.querySelector('.header-cta');
    if (hero && header?.firstChild?.nodeType === Node.TEXT_NODE) {
      header.dataset.fullLabel ||= header.firstChild.textContent;
      header.firstChild.textContent = phone.matches ? 'Join ESA ' : header.dataset.fullLabel;
    }
  };
  update();
  phone.addEventListener('change', update);
  const visible = new Set();
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {if (entry.intersectionRatio >= .5) visible.add(entry.target); else visible.delete(entry.target);});
    mobileAction.classList.toggle('is-redundant', visible.size > 0);
  }, {threshold:[0,.5,1]});
  const target = mobileAction.querySelector('a')?.pathname;
  if (target) document.querySelectorAll('main a.cta').forEach(link => {if(link.pathname === target) observer.observe(link);});
  mobileLayoutCleanup = () => {phone.removeEventListener('change',update);observer.disconnect();mobileAction.classList.remove('is-redundant');};
}
render = function() {
  beforeStorefrontRender();
  mobileAction.innerHTML = storefrontHtml(mobileAction.innerHTML);
  setupMemberCheckout();
  setupStorefrontPrices();
  setupMobileLayout();
  setupSouthAfricaVideo();
};

window.addEventListener('hashchange',render);render();setInterval(tick,1000);
if(!window.fbq){const n=window.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments);};if(!window._fbq)window._fbq=n;n.push=n;n.loaded=true;n.version='2.0';n.queue=[];const script=document.createElement('script');script.async=true;script.src='https://connect.facebook.net/en_US/fbevents.js';document.head.appendChild(script);n('init','2082331702411905');n('track','PageView');}
