/* Same-origin server checkout. No keys or card details enter this page. */
function yocoCheckout(key){
  const o=offers[key];
  if(key==='mentorship')return `<section class="checkout"><div class="wrap center"><div class="checkout-box"><span class="review-tag">AUTOMATIC MONTHLY BILLING</span><h1>One-on-one help.</h1><a class="text-link" href="#community">← Back to the community</a><p>${o.details}</p><div class="summary-row"><strong>${o.name}</strong><strong>${o.price}</strong></div><p>${o.billing}</p><p>Automatic monthly payments will use Skool. The separate mentorship plan and USD price still need approval; this option is not open for payment yet.</p>${purchaseDisclosure()}<button id="simulate-checkout" class="cta full" disabled data-yoco-product="mentorship">Billing setup pending</button><p class="fine">Nothing will be charged. Mentorship is never added to community access automatically.</p></div></div></section>`;
  return `<section class="checkout"><div class="wrap center"><a class="text-link" href="#${key}">← Back to the offer</a><div class="checkout-box"><span class="review-tag" data-payment-mode>SECURE YOCO CHECKOUT</span><h1>${key==='community'?'Your next step starts here.':'Book your Mastermind.'}</h1><p>${o.details}</p><div class="summary-row"><strong>${o.name}</strong><strong>${o.price}</strong></div><div class="summary-row"><span>Billing</span><span>${o.billing}</span></div>${key==='mastermind'?'<div class="summary-row"><span>Your session</span><strong data-session-long></strong></div><p class="fine">19:00–21:00 SAST · Booking closes <span data-cutoff-long></span>.</p>':''}<label class="payment-email">Email for your ${key==='mastermind'?'booking':'access'}<input id="payment-email" type="email" autocomplete="email" maxlength="254" required placeholder="you@example.com"></label>${purchaseDisclosure()}<p id="payment-message" role="status">Checking secure checkout availability…</p><button id="simulate-checkout" class="cta full" disabled data-yoco-product="${key}" aria-describedby="purchase-acceptance-note payment-message">Continue to Yoco ${arrow}</button><p class="fine">Card details are entered securely on Yoco—not on this site.</p></div></div></section>`;
}
function yocoReturn(){return '<section class="checkout"><div class="wrap center"><div class="checkout-box"><h1>Payment status.</h1><p id="payment-return-status" role="status">Checking your payment securely…</p><div id="community-access" hidden aria-label="Your community access"></div><button class="cta full" id="payment-status-refresh">Check again</button><a class="text-link" href="#home">Back to Ecom SA ↗</a></div></div></section>';}
async function setupYocoCheckout(){
  const button=document.querySelector('[data-yoco-product]');
  if(!button||button.dataset.yocoProduct==='mentorship')return;
  const email=document.getElementById('payment-email'),consent=document.getElementById('purchase-consent');
  const message=document.getElementById('payment-message'),mode=document.querySelector('[data-payment-mode]');
  const product=button.dataset.yocoProduct;
  let config,busy=false;
  const requestId=crypto.randomUUID();
  const sync=()=>{button.disabled=busy||!config?.ready||!consent.checked||!email.validity.valid||!email.value;};
  email.addEventListener('input',sync);consent.addEventListener('change',sync);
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
      const r=await fetch('/api/payments/checkout',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({product,email:email.value.trim(),acceptTerms:consent.checked,termsVersion:config.termsVersion,session,requestId})});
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
        access.replaceChildren(...links,note);access.hidden=false;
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
function routes(){return `<section class="section"><div class="wrap"><div class="section-head"><h2>Your idea. A clearer next step.</h2><p>Get the tools and community to start doing the work.</p></div><div class="routes home-offers"><article class="route-card primary"><span class="label">STOP PIECING IT TOGETHER ALONE</span><h3>Access the Community.</h3><p>Store-building lessons. A guided plan. AI prompts and Meta Ads training. People to share questions and wins with on WhatsApp and Discord.</p><div class="price">R849 <small>once off</small></div>${cta('Get Community Access — R849','checkout-community')}<a class="text-link" href="#community">See everything included ↗</a></article><article class="route-card"><span class="label">WANT A SMALLER FIRST STEP?</span><h3>Start with a Mastermind.</h3><p>Two hours, live. Understand the products, costs and first steps before you commit to more.</p><div class="price">R399 <small>once off · separate booking</small></div><a class="text-link" href="#mastermind">See the next Mastermind ↗</a></article></div></div></section>`;}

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
  let paused=!!motion?.matches,hovered=false,visible=true,opener=null;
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

function introVideo(){return `<aside class="intro-video-card" aria-label="Joshua’s Ecom SA introduction"><div class="video-heading"><p class="eyebrow">Hear it from Joshua</p><span>3 min 12 sec</span></div><div class="video-shell"><video autoplay muted loop controls playsinline preload="metadata" aria-label="Ecom SA introduction with Joshua" data-intro-video><source src="/esa/media/ecom-sa-intro.mp4" type="video/mp4">Your browser does not support embedded video. <a href="/esa/media/ecom-sa-intro.mp4">Open the video</a>.</video></div><div class="video-caption"><strong>The person behind Ecom SA.</strong><button type="button" class="video-sound" data-video-sound>Unmute to hear Joshua ↗</button><span data-video-status role="status" hidden></span></div></aside>`;}
function home(){return `${memberWinsSection()}<section class="hero hero-home"><div class="wrap hero-grid"><div><p class="eyebrow">Access the Community · R849 once off</p><h1>Stop trying to<br>figure it out<br><em>alone.</em></h1><p class="lead">You want to start an online store. But every video gives you another answer. Get a clear build plan, store lessons, AI prompts, Meta Ads training and a community to share questions with.</p>${cta('Get Community Access — R849','checkout-community')}<p class="fine">Pay once. No recurring community fee. Store costs and ad spend are extra.</p><a class="text-link" href="#mastermind">Not ready? Start with a live Mastermind — R399 ↗</a><div class="micro-row"><span>Beginner-friendly lessons</span><span>WhatsApp + Discord access</span><span>South African community</span></div></div>${introVideo()} </div></section><div class="slim-strip"><div class="wrap"><b>Keep the job. Start the work.</b><span>Build toward more options, not an overnight escape.</span></div></div>${steps('The problem isn’t a lack of videos.','It’s knowing which step matters next.',[['Pick a direction.','Understand the product, the customer and the costs before paying for a pile of tools.'],['Build something real.','Turn the idea into an offer and a store. Get help with the parts that slow you down.'],['Learn what works.','Read the numbers. Fix the weak spots. Put your next rand behind a better decision.']])}${proof()}${routes()}${faq([['Is R849 a monthly fee?','No. Community access is one payment of R849. Optional personal mentorship is separate and never added automatically.'],['What if I’m not ready to join?','Start with the R399 live Mastermind to understand the products, costs and first steps. It is a separate booking, not included in community access.'],['Can you promise I’ll make money?','No. Product demand, costs, execution and advertising affect results. This takes work; we cannot promise an income.']])}${closing('Stop piecing it together.<br>Start with people around you.','Lessons. Tools. WhatsApp and Discord community. R849 once off.','Get Community Access — R849','checkout-community')}`;}
function eventCard(){return `<aside class="event-card"><div class="ticket-top"><span class="label">YOUR NEXT MASTERMIND</span><span class="ticket-mark" aria-hidden="true">ESA ↗</span></div><h2 data-session-long></h2><p class="meta">19:00–21:00 SAST · 2 hours on Zoom</p><div class="card-price"><strong>R399</strong><small>Once off<br>No subscription</small></div><p class="countdown-label">Bookings close in</p><div class="countdown" role="timer" aria-label="Time until booking closes"><div><b data-days>—</b><small>DAYS</small></div><div><b data-hours>—</b><small>HOURS</small></div><div><b data-minutes>—</b><small>MINS</small></div><div><b data-seconds>—</b><small>SECS</small></div></div>${cta('Book this Wednesday — R399','checkout-mastermind','full')}<p class="fine">Booking closes <span data-cutoff-long></span>.</p><p class="fine cutoff-note">After the cutoff, bookings move to the following Wednesday. Live only; no replay.</p></aside>`;}
function mastermind(){return `<section class="hero event-hero"><div class="wrap hero-grid"><div><p class="eyebrow">Ecom SA · live mastermind</p><h1>Want to start.<br>Scared to waste<br><em>your money?</em></h1><p class="lead">Before you pay for stock, ads or another course, understand the business. Spend two live hours with Johannes and Joshua. Bring the questions you haven’t found straight answers to.</p><div class="micro-row"><span style="color:#d9e5d3">Beginners welcome</span><span style="color:#d9e5d3">South African examples</span></div></div>${eventCard()}</div></section>${steps('Leave knowing what comes next.','A practical first step—not a store built for you.',[['What should I sell?','How to think about products, suppliers and whether there is room to make money.'],['What will it cost?','The costs of a store, a customer and an order. Sales are not the same thing as profit.'],['What do I do first?','A clear sequence, the Brand Startup Checklist and live questions with the people teaching.']])}<section class="section proof"><div class="wrap split-copy"><div><p class="eyebrow">Two people. Different strengths.</p><h2>Johannes de Wet</h2><p>Funnel, offer and brand. The structure behind a sale, and the order to build it in.</p></div><div><p class="eyebrow">Your questions are part of the class</p><h2>Joshua Burton</h2><p>AI and e-commerce execution. Using tools to get work done, then understanding the numbers behind it.</p></div></div></section>${faq([['What does R399 include?','The 2-hour live session, live questions, the Brand Startup Checklist and access to the Ecom SA WhatsApp community. Paid community access and store builds are separate.'],['Is there a sales pitch?','There is an optional offer at the end. You do not have to buy it. The class and checklist are what your R399 pays for.'],['What if I can’t attend?','There is no replay. Only book a Wednesday you can attend. The date and booking cutoff are shown above. Contact the team before booking if you need help choosing your date.'],['How much money will I need afterwards?','More than the class price. Depending on your approach, budget for Shopify, a domain, stock or supplier costs, fulfilment and marketing. There is no verified all-in starter budget to promise here.']])}${closing('A plan beats another saved video.','Two hours. Your questions. A clearer next step.','Review my seat — R399','checkout-mastermind')}`;}
function community(){return `<section class="hero"><div class="wrap hero-grid"><div><p class="eyebrow">Access the Community · R849 once off</p><h1>Stop starting over.<br><em>Start with a plan.</em></h1><p class="lead">The store idea is there. The next step isn’t. Get the lessons, tools and community in one place—so you can stop piecing it together alone.</p>${cta('Access the Community — R849','checkout-community')}<p class="fine">One payment. No recurring community fee.<br>Want one-on-one help later? Mentorship is a separate, optional R499/month upgrade.</p></div><aside class="starter-card"><p class="eyebrow">Your starting kit</p><h2>Less guessing.<br>More doing.</h2><ul><li><strong>A clear build plan.</strong> Know what to work on next.</li><li><strong>Store-building lessons.</strong> Turn the idea into a working store.</li><li><strong>AI prompts.</strong> Get past the blank page.</li><li><strong>Meta Ads training.</strong> Learn what to test and what the numbers mean.</li><li><strong>The community.</strong> Share questions and wins with other South African builders.</li></ul><div class="community-total"><span>All together. One payment.</span><strong>R849</strong></div><p class="fine">The 21-day plan is a work plan, not a guaranteed sales deadline. Shopify, products and ad spend are extra.</p></aside></div></section><section class="section" id="mentorship"><div class="wrap mentorship-grid"><div><p class="eyebrow">Optional upgrade · only when you want it</p><h2>“I need someone<br>to look at <em>my store.</em>”</h2><p>You don’t need another general answer. You want help with the thing that’s holding you up.</p><p>That’s where one-on-one mentorship comes in. Personal guidance for your store, your ads and your next decision.</p></div><aside class="mentor-card"><span class="label">ONE-ON-ONE MENTORSHIP</span><div class="price">R499 <small>/ month</small></div><ul class="tick-list"><li>Bring the store you’re working on.</li><li>Talk through the ads you want to improve.</li><li>Leave with a clearer next step.</li></ul>${cta('Explore one-on-one help','checkout-mentorship','dark full')}<p class="fine">Separate, opt-in monthly billing. Never added automatically.</p><p class="mentor-scope">Mentorship enrolment is not open yet. Ask the team about availability.</p></aside></div></section>${faq([['Is R849 a monthly fee?','No. R849 is a once-off payment for Access the Community. Optional one-on-one mentorship is R499/month and requires a separate choice.'],['Do I have to buy mentorship?','No. Community access stands on its own. Choose mentorship only if you want personal guidance; it is not added to your purchase.'],['Is the R399 Mastermind included?','No. The live Mastermind is a separate, R399 once-off booking. Choose the offer that fits what you need now.'],['Will you build my store for R849?','No. This is the learning content, tools and community to help you do the work. Build My Store is a separate service from R1,999.']])}${closing('You’ve saved enough ideas.<br>Give one a proper start.','Lessons. Tools. Community. R849 once off.','Access the Community — R849','checkout-community')}`;}
function doneForYou(){return `<section class="hero compact-hero"><div class="wrap"><p class="eyebrow">Done-for-you · fulfilled by Done4U E-Commerce</p><h1>You want to sell.<br><em>Not fight with a theme.</em></h1><p class="lead">Send the product. Get the store built and handed over in your name. You run the business; the team handles the setup.</p><div class="micro-row"><span>Ownership transferred to you</span><span>5-day target after payment & complete brief</span></div><div class="package-grid"><article class="package"><span class="label">THE STORE</span><h2>Get the setup done.</h2><p>For when you need the store—not the extras.</p><div class="amount">R1,999</div><p class="fine">Once off · Shopify and running costs extra</p><ul class="tick-list"><li>Shopify theme, store and product pages</li><li>Product copy, images and banners</li><li>Policy pages and mobile checks</li><li>Transfer into your ownership</li></ul>${cta('Review my store build','checkout-store','dark full')}</article><article class="package dark"><span class="label">STORE + LAUNCH CREATIVE</span><h2>Get the ads made, too.</h2><p>The store plus creative assets for your launch.</p><div class="amount">R4,999</div><p class="fine">Once off · Advertising spend not included</p><ul class="tick-list"><li>Everything in the R1,999 store build</li><li>Your domain connected</li><li>5 static ad creatives</li><li>2 video ad creatives</li></ul>${cta('Review store + creative','checkout-complete','full')}</article></div><p class="notice">You’re buying a build service, not guaranteed sales. Shopify, domains, paid apps, products, advertising and Ecom SA community access are separate costs.</p></div></section>${steps('You bring the product.<br>The team brings the build.','A five-day delivery target starts after payment and a complete product brief.',[['Agree the brief.','Confirm the product, scope and what the team needs from you. No guessing about what is included.'],['Review the store.','The Done4U team handles the design, copy, product visuals and mobile layout.'],['Take ownership.','The store is transferred to you. Running it and making sales still require work.']])}${faq([['Who builds the store?','Done4U E-Commerce fulfils the service. Ecom SA community access is separate. The service provider, delivery scope and terms should be shown again before payment.'],['Do I own the finished store?','Yes. The store is transferred into your name. Your Shopify subscription and ongoing running costs are yours.'],['What if I don’t have a product yet?','Ask the team about fit before buying. They can offer input, but the final product and business decision remain yours.'],['Can I just get ads?','The current offer also lists five static ads for R1,000 once off. See the review checkout below; ad spend and media buying are not included.']])}<section class="section proof"><div class="wrap section-head"><div><p class="eyebrow">Already have your store?</p><h2>Five static ads. R1,000.</h2></div>${cta('Review the ad package','checkout-ads','dark')}</div></section>${closing('Get past the setup.<br>Get on with the business.','Choose the scope that fits. The store is yours.','Review the R1,999 build','checkout-store')}`;}
const offers={mastermind:{name:'Mastermind',price:'R399',billing:'One payment. No subscription.',next:'Yoco hosted checkout',details:'2 hours live, checklist and WhatsApp community. Live only; no replay.'},community:{name:'Access the Community',price:'R849',billing:'One payment. No recurring community fee.',next:'Community payment provider — to confirm',details:'Guided build plan, store lessons, AI prompts, Meta Ads training and community access. Optional R499/month mentorship is separate and is not added to this purchase.'},mentorship:{name:'One-on-one mentorship',price:'R499 / month',billing:'Optional recurring monthly payment. Separate opt-in; never automatic.',next:'Mentorship payment provider — to confirm',details:'Personal guidance for your store, ads and next steps. Session frequency, length, support availability and renewal/cancellation terms must be confirmed before this offer can go live.'},store:{name:'The Store',price:'R1,999',billing:'One payment. Running costs separate.',next:'Done4U Shopify checkout',details:'Store design, copy, imagery, policies, mobile checks and ownership transfer.'},complete:{name:'Store + launch creative',price:'R4,999',billing:'One payment. Ad spend and running costs separate.',next:'Done4U Shopify checkout',details:'The store build, domain connection, five static creatives and two video creatives.'},ads:{name:'Five static ads',price:'R1,000',billing:'One payment. Advertising spend not included.',next:'Done4U Shopify checkout',details:'Five static ad creatives. This does not include running your campaigns.'}};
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
function contact(){return `<section class="checkout"><div class="wrap center"><div class="checkout-box"><p class="eyebrow">Ask before you buy</p><h1>Not sure which route fits?</h1><p>The proposed WhatsApp handoff starts with your question—not a claim that we can make you money.</p><div class="notice">“Hi Ecom SA. I’m trying to choose between the Mastermind, community access and a store build. Can you help me understand which fits?”</div><p class="fine">Review only. This does not open WhatsApp or send a message.</p>${cta('Compare the three options','home','dark')}</div></div></section>`;}
function terms(){return `<section class="audit"><div class="wrap center"><span class="review-tag">DRAFT DISCLOSURES · NOT FINAL LEGAL TERMS</span><h1>The costs should<br>never be a surprise.</h1><h2>Mastermind</h2><p>R399 once off. A live-only session. Booking closes Tuesday at 22:00 SAST for the next Wednesday. The refund policy below applies, subject to statutory rights. Transfer, cancellation and confirmation procedures require approval before release.</p><h2>Access the Community</h2><p>R849 once off. No recurring community fee. Includes the listed learning content, tools and community access. The refund policy below applies, subject to statutory rights. Access duration and fulfilment must be confirmed before launch. This is the proposed new-customer offer; existing members’ arrangements are unchanged.</p><h2>Optional one-on-one mentorship</h2><p>R499/month, separately selected. It is not bundled into the R849 purchase or started automatically. Session frequency, length, between-session support, renewal timing and cancellation terms require confirmation before release. The refund policy below applies, subject to statutory rights.</p><h2>Build My Store</h2><p>Fulfilled by Done4U E-Commerce. R1,999 for the store, R4,999 for the store plus launch creative, or R1,000 for five static ads. The delivery target starts after payment and all required product information. Shopify, domains, apps, products, fulfilment, marketing and community access are separate.</p><h2>Refunds and purchase acceptance</h2><p><strong>No refunds, except where required by law.</strong> This is the owner’s policy for Ecom SA’s Mastermind, community access and mentorship. There is no money-back or earnings guarantee. It does not restrict statutory cooling-off, cancellation or remedies for non-performance, defective services or misrepresentation where applicable.</p><p>Read the Terms &amp; Conditions and refund policy before paying. Acceptance must be explicit before checkout; completing payment confirms the purchase on the accepted terms, without waiving statutory rights. Store-build and ad-creative services require their provider’s confirmed terms.</p><p>Launch review required: a South African legal adviser must assess the digital content and each service separately, including cooling-off exceptions and consent for early performance. The live checkout must validate acceptance and record the accepted terms version and time against the order. This local preview records test checkout attempts only; it does not establish an approved live purchase agreement.</p><h2>Results and privacy</h2><p>No promised income, profit or first-sale date. The supplied sales graph is an individual, unaudited example—not a typical outcome. This preview has no analytics. When test checkout is configured, it records the email, accepted terms and test payment references. Card details are entered on Yoco, not collected here.</p><div class="notice">Before publication: confirm the selling legal entity, company registration details, support details, privacy notice, provider responsibilities and complete terms. This page must not be deployed as a finished policy.</div></div></section>`;}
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
function render(){cleanupMemberWins();const raw=releaseRoute();const aliases={masterclass:'mastermind',membership:'community','checkout-masterclass':'checkout-mastermind','checkout-membership':'checkout-community'};const requested=aliases[raw]||raw;const paymentReturn=/^payment-(return|cancelled|failed)-[0-9a-f-]+$/i.test(requested);const route=paymentReturn||Object.hasOwn(pages,requested)||/^checkout-(mastermind|community|mentorship|store|complete|ads)$/.test(requested)?requested:'home';main.innerHTML=paymentReturn?yocoReturn():route.startsWith('checkout-')?checkout(route.slice(9)):pages[route]();document.querySelectorAll('nav a').forEach(a=>{if(a.hash==='#'+route)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});const map={home:['R849 once off','Get Community Access','checkout-community'],mastermind:['R399 once off','Review my seat','checkout-mastermind'],community:['R849 once off','Access the Community','checkout-community'],'done-for-you':['From R1,999','Review store build','checkout-store']};const headerCta=document.querySelector('.header-cta');if(headerCta){headerCta.href=route==='home'?'#checkout-community':'#mastermind';headerCta.innerHTML=route==='home'?'Get Community Access <span>↗</span>':'Start here <span>↗</span>';}const m=map[route];mobileAction.hidden=!m;mobileAction.innerHTML=m?`<span><strong>${m[0]}</strong>One payment</span>${cta(m[1],m[2])}`:'';document.title=`Ecom SA · ${route==='home'?'Start something of your own':route.replaceAll('-',' ')}`;setupCheckoutConsent();setupYocoCheckout();setupPaymentReturn();setupIntroVideo();cleanupMemberWins=setupMemberWins();tick();window.scrollTo(0,0);if(!initial)main.focus({preventScroll:true});initial=false;}

// Production-only integration of the approved design. No invitation URLs here.
const releasePaths={home:'/',mastermind:'/mastermind/',community:'/community/','done-for-you':'/done-for-you',contact:'/contact/',terms:'/terms/','checkout-mastermind':'/checkout/mastermind/','checkout-community':'/checkout/community/','checkout-mentorship':'/checkout/mentorship/','checkout-store':'/checkout/store/','checkout-complete':'/checkout/complete/','checkout-ads':'/checkout/ads/'};
function releaseRoute(){
  const hash=location.hash.slice(1);
  if(hash && hash!=='content')return hash;
  return Object.entries(releasePaths).find(([,path])=>path===location.pathname)?.[0]||'home';
}
function purchaseDisclosure(){return '<label class="purchase-consent"><input type="checkbox" id="purchase-consent" required><span id="purchase-acceptance-note">I have read and accept the <a href="/terms/" target="_blank" rel="noopener">Terms &amp; Conditions</a>.</span></label>';}
function contact(){return `<section class="checkout"><div class="wrap center"><div class="checkout-box"><p class="eyebrow">Ask before you buy</p><h1>Not sure which route fits?</h1><p>Tell us where you’re stuck. We’ll help you understand your next step.</p><a class="cta full" href="https://wa.me/27812705358?text=Hi%20Ecom%20SA.%20Can%20you%20help%20me%20choose%20the%20right%20option%3F" target="_blank" rel="noopener noreferrer">Ask the team on WhatsApp ↗</a></div></div></section>`;}
function terms(){return `<section class="audit"><div class="wrap center"><p class="eyebrow">Purchase terms · 8 September 2026</p><h1>Know what you’re buying.</h1><h2>Mastermind — R399 once off</h2><p>A two-hour live class on the Wednesday shown at checkout, 19:00–21:00 SAST. Includes live questions, the Brand Startup Checklist and WhatsApp community access. No replay. Bookings close Tuesday at 22:00 SAST, then move to the following Wednesday. Contact us before buying if you cannot attend. A payment received after the cutoff needs a session review by the team.</p><h2>Community access — R849 once off</h2><p>One payment for the listed store-building lessons, guided build plan, AI prompts, Meta Ads training and community access. After verified payment, use the confirmation page to join WhatsApp and Discord. Save the groups in your apps. If you lose the confirmation page or need help joining, contact the team with your payment reference. The Mastermind, store builds and personal mentorship are separate purchases. Existing members’ billing arrangements are unchanged.</p><h2>Optional mentorship</h2><p>Personal mentorship is a separate opt-in offer. It is never added to a community purchase. Automatic billing will be handled through Skool; the mentorship subscription is not open for purchase on this website yet. Confirm its final currency, price, scope, renewal and cancellation terms before subscribing.</p><h2>Store builds and creative services</h2><p>Done4U E-Commerce fulfils these services under its checkout terms: store R1,999; store plus launch creative R4,999; five static ads R1,000. The five-day target begins after payment and a complete brief. Shopify, domains, paid apps, products, fulfilment and advertising spend are extra. Community access is not included.</p><h2>Refunds and acceptance</h2><p><strong>No refunds, except where required by law.</strong> There is no money-back or earnings guarantee. This policy does not limit your statutory consumer rights or remedies for non-performance, defective services or misrepresentation. Read these terms before paying. Your explicit acceptance is recorded with your order; completing payment confirms your purchase on those terms.</p><h2>Results and running costs</h2><p>Sales screenshots are individual examples, not profit, typical outcomes or guaranteed earnings. You are responsible for your business decisions and costs. The work plan is not a guaranteed first-sale deadline.</p><h2>Privacy and payments</h2><p>We record your checkout email, purchase, payment references and the terms you accepted to confirm payment and help with access. Card details are entered on Yoco, not on this website. A secure browser cookie protects your payment confirmation; another device may need assistance from the team. This site uses Meta Pixel for advertising measurement. Joining WhatsApp or Discord is your choice and is subject to that platform’s privacy settings and terms; other group members may see your profile and, on WhatsApp, your phone number. Contact us for purchase, access or personal-information requests.</p><a class="cta full" href="/contact/">Contact Ecom SA ↗</a></div></section>`;}
const originalCheckout=checkout;
checkout=function(key){
  if(['mastermind','community'].includes(key))return yocoCheckout(key);
  if(key==='mentorship')return `<section class="checkout"><div class="wrap center"><div class="checkout-box"><h1>Want one-on-one help?</h1><p>Mentorship is a separate, optional subscription. We’re finalising the Skool plan; it is not added to your R849 payment.</p><a class="cta full" href="/contact/">Ask about mentorship ↗</a></div></div></section>`;
  const targets={store:'https://www.done4u-ecomm.co.za/cart/47961809584291:1',complete:'https://www.done4u-ecomm.co.za/cart/47961809649827:1',ads:'https://www.done4u-ecomm.co.za/checkouts/cn/hWNFLZd3OVMHPzZigfFmIR7L/en-za?_r=AQABIBv2wl2O0WghOUcZqeGCSdoFe_m6dYu11FdliRNlyjE&cart_link_id=C5qAHWZ2'};
  const offer=offers[key];if(!offer||!targets[key])return home();
  return `<section class="checkout"><div class="wrap center"><div class="checkout-box"><p class="eyebrow">Fulfilled by Done4U E-Commerce</p><h1>${offer.name}</h1><p>${offer.details}</p><div class="summary-row"><strong>${offer.price}</strong><span>${offer.billing}</span></div><p>Review the provider’s terms and the total before paying. This service is not charged through Ecom SA’s Yoco checkout.</p><a class="cta full" href="${targets[key]}" rel="noopener noreferrer">Continue to Done4U ↗</a></div></div></section>`;
};
function releaseHtml(html){return html.replace(/href="#([a-z-]+)"/g,(match,key)=>releasePaths[key]?`href="${releasePaths[key]}"`:match).replaceAll('assets/','/esa/assets/').replaceAll('media/','/esa/media/');}
const originalRender=render;
render=function(){
  originalRender();
  document.querySelectorAll('a[href^="#"]').forEach(a=>{const target=releasePaths[a.getAttribute('href').slice(1)];if(target)a.href=target;});
  const route=releaseRoute();
  document.querySelectorAll('nav a').forEach(a=>{if(a.pathname===releasePaths[route])a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
};

window.addEventListener('hashchange',render);render();setInterval(tick,1000);
if(!window.fbq){const n=window.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments);};if(!window._fbq)window._fbq=n;n.push=n;n.loaded=true;n.version='2.0';n.queue=[];const script=document.createElement('script');script.async=true;script.src='https://connect.facebook.net/en_US/fbevents.js';document.head.appendChild(script);n('init','2082331702411905');n('track','PageView');}