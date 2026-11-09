(() => {
// Published storefronts share pricing and checkout with the members application.
const MEMBERS_BUY_URL = 'https://members.joinecomsa.co.za/api/buy';
const rand = cents => 'R' + (cents / 100).toLocaleString('en-ZA', {minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2}).replace(/\s/g, ',');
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
  return {amount, listAmount, discount: data.discount || null, provider: product?.provider || data.provider || null};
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
  if (['joinecomsa.co.za','www.joinecomsa.co.za'].includes(location.hostname) && ['YOURNEXT40','BUILDFOR60','NEXTMOVE60','YOURNEXT30'].includes(code.trim().toUpperCase())) throw new Error('This promotion is not available on this storefront. Remove the code to continue at the regular price.');
  if (!code) return normaliseQuote(await memberCatalog(), tier);
  const response = await fetch(`${MEMBERS_BUY_URL}?tier=${encodeURIComponent(tier)}&code=${encodeURIComponent(code)}`, {
    cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(12000),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'We could not confirm the price. Please try again.');
  return normaliseQuote(data, tier);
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
  const query = new URLSearchParams(location.search);
  const saleEnded = ['joinecomsa.co.za','www.joinecomsa.co.za'].includes(location.hostname) || Date.now() >= 1796076000000;
  const linkCode = query.get('code')?.trim().toUpperCase();
  if (query.has('code') && !(saleEnded && ['BUILDFOR60', 'YOURNEXT40'].includes(linkCode))) {
    code.value = query.get('code').slice(0,40);
  }
  const funnelMode = !saleEnded && query.get('funnel') === 'esa_identity_v1';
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
  const sync = () => {validateDetails(); pay.disabled = busy || !quote || enteredCode() !== pricedCode || selectedTier() !== pricedTier || !form.checkValidity(); apply.disabled = busy; if (express) express.disabled = busy;};
  const refreshQuote = async () => {
    const id = ++request, requestedCode = enteredCode(), tier = selectedTier();
    if (pricedTier !== tier) listAmount = null;
    rejectedCode = ''; apply.textContent = 'Apply';
    quote = null; sync(); total.textContent = 'Checking price'; total.dataset.priceState = 'loading'; discountStatus.textContent = '';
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
        funnelSummary.querySelector('.funnel-saving').textContent=next.discount?(next.discount.label||next.discount.code)+' · '+rand(next.listAmount-next.amount)+' saved · Full price '+rand(next.listAmount)+' · Code '+next.discount.code+' applied':query.get('payment')==='pay-later'?'Full price. Pay Later subject to approval; the pay-in-full discount does not apply.':'Full price. No discount applied.';
      }

      discountStatus.textContent = next.discount ? `${next.discount.label || next.discount.code}: ${rand(next.listAmount - next.amount)} saved.` : requestedCode ? 'No discount was applied.' : '';
      pay.textContent = 'Continue to Stitch';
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
    if (event?.target === code) {
      rejectedCode = ''; apply.textContent = 'Apply';
      if (!enteredCode()) return refreshQuote();
    }
    if (enteredCode() !== pricedCode) {quote = null; total.textContent = 'Apply code to confirm total'; total.dataset.priceState = 'loading'; discountStatus.textContent = ''; }
    sync();
  });
  form.addEventListener('change', sync);
  form.addEventListener('focusin', sync);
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
      })});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Checkout could not open. Please try again.');
      const destination = paymentDestination(data.redirectUrl, data.provider || fresh.provider || 'stitch');
      if (form.isConnected) window.location.assign(destination);
    } catch (error) {message.textContent = error.message || 'Checkout could not open. Please try again.'; busy = false; sync();}
  });
  await refreshQuote();
}


async function loadPurchasePrices() {
  const status = document.querySelector('[data-catalog-status]');
  try {
    const data = await memberCatalog();
    for (const product of data.products || []) {
      document.querySelectorAll('[data-pay-later="'+product.tier+'"]')
        .forEach(element => {element.hidden = !product.pay_later;});
    }
    document.querySelectorAll('[data-tier-price]').forEach(element => {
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
    document.querySelectorAll('[data-tier-price]').forEach(element=>{element.textContent='Price unavailable';element.dataset.priceState='unavailable';});
    if (status) status.textContent=error.message;
  }
}
void loadPurchasePrices();
void setupMemberCheckout();

})();
