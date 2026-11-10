(() => {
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


async function loadPurchasePrices() {
  const status = document.querySelector('[data-catalog-status]');
  try {
    const data = await memberCatalog();
    for (const product of data.products || []) {
      document.querySelectorAll('[data-pay-later="'+product.tier+'"]')
        .forEach(element => {element.hidden = !product.pay_later;});
      // The example instalment comes from the live price, never a typed figure.
      document.querySelectorAll('[data-pay-later-example="'+product.tier+'"]')
        .forEach(element => {element.textContent = payLaterFrom(product.amount);});
    }
    document.querySelectorAll('[data-tier-price]').forEach(element => {
      // The checkout has already quoted this buyer's own price; keep it.
      if ('quoted' in element.dataset) return;
      const tier = element.dataset.tierPrice;
      try { element.textContent = rand(normaliseQuote(data,tier).amount); element.dataset.priceState = 'ready'; }
      catch { element.textContent = 'Price unavailable'; element.dataset.priceState = 'unavailable'; }
    });
    const community = data.products?.find(product=>product.tier==='community');
    if (community && document.querySelector('[data-price-rise]')) {
      const context = membershipPriceContext(community.amount);
      document.querySelectorAll('[data-price-rise]').forEach(element=>{element.textContent=context.next;element.hidden=!context.next;});
      document.querySelectorAll('[data-previous-price]').forEach(element=>{element.hidden=!context.previous;element.textContent=context.previous?rand(context.previous):'';});
    }
  } catch(error) {
    document.querySelectorAll('[data-tier-price]').forEach(element=>{if('quoted' in element.dataset)return;element.textContent='Price unavailable';element.dataset.priceState='unavailable';});
    if (status) status.textContent=error.message;
  }
}
void loadPurchasePrices();
void setupMemberCheckout();

})();
