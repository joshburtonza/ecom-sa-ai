// The free Tuesday webinar sign-up (/webinar/ on joinecomsa.co.za and ecomsa.store), in the
// order the owner's webinar playbook uses:
//   1. first name, surname, email, country (it sets the dialling code), WhatsApp
//      number and permission to send the joining details. Checked here; nothing
//      is saved yet.
//   2. about a minute of taps. Each chip question needs an answer (the start
//      question only once they say they are open to paying for help); their own
//      words and their handle are optional. Only then is the seat booked, with
//      one request to /api/sales-leads.
//   then the form turns into a ticket: the seat number the server counted (the
//   order they booked in for that session), the date and calendar links.
// The answers go into the lead's stage, budget and notes fields, which the
// members dashboard already shows.
//
// Where they came from: the campaign tags of their first visit are kept in this
// browser for 30 days, and a visit from an ad replaces an unpaid one (the ad
// wins). ESA's own posts can link here with ?src=instagram and the like; that
// is kept as utm_source=instagram, utm_medium=organic.
//
// The date is the next Tuesday at 19:00 SAST, the same rule the server uses to
// date the registration (worker/sales-leads.ts nextWebinar): once a session has
// started, the next one is a week later.
(() => {
  const d = document;
  const $ = (selector, root = d) => root.querySelector(selector);
  const $$ = (selector, root = d) => [...root.querySelectorAll(selector)];
  const HOUR = 3600e3, DAY = 24 * HOUR;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  const nextSession = (now = Date.now()) => {
    const local = new Date(now + 2 * HOUR);
    let start = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), 17); // 19:00 SAST
    start += ((2 - local.getUTCDay() + 7) % 7) * DAY; // this week's Tuesday
    if (start <= now) start += 7 * DAY;
    return start;
  };
  const format = (time, options) => new Intl.DateTimeFormat('en-ZA', {timeZone: 'Africa/Johannesburg', ...options}).format(new Date(time));
  const pad = value => String(value).padStart(2, '0');
  const fill = (selector, value) => $$(selector).forEach(element => { element.textContent = value; });

  // ---- the date and the countdown to the start
  let session = nextSession();
  const tick = () => {
    if (Date.now() >= session) session = nextSession();
    fill('[data-webinar-long]', format(session, {weekday: 'long', day: 'numeric', month: 'long'}));
    const left = Math.max(0, Math.floor((session - Date.now()) / 1000));
    fill('[data-wd]', pad(Math.floor(left / 86400)));
    fill('[data-wh]', pad(Math.floor((left % 86400) / 3600)));
    fill('[data-wm]', pad(Math.floor((left % 3600) / 60)));
    fill('[data-ws]', pad(left % 60));
  };
  tick();
  setInterval(tick, 1000);

  // ---- where they came from
  const KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'ttclid'];
  const KEPT = 'esa-webinar-source';
  const isAd = tags => Boolean(tags.fbclid || tags.ttclid || /^(paid|cpc|ppc|paid[_-]?social|ads?)$/i.test(tags.utm_medium || ''));
  const landed = (() => {
    const query = new URLSearchParams(location.search), tags = {};
    KEYS.forEach(key => { const value = (query.get(key) || '').trim(); if (value) tags[key] = value.slice(0, 300); });
    const src = (query.get('src') || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40);
    if (src && !tags.utm_source) { tags.utm_source = src; tags.utm_medium = tags.utm_medium || 'organic'; }
    return tags;
  })();
  const attribution = (() => {
    let kept = null;
    try { kept = JSON.parse(localStorage.getItem(KEPT) || 'null'); } catch { /* storage may be blocked */ }
    if (!kept || typeof kept !== 'object' || !kept.tags || typeof kept.tags !== 'object' || !(Date.now() - Number(kept.at) < 30 * DAY)) kept = null;
    let tags = kept ? kept.tags : {};
    if (Object.keys(landed).length && (!kept || (isAd(landed) && !isAd(kept.tags)))) {
      tags = landed;
      try { localStorage.setItem(KEPT, JSON.stringify({at: Date.now(), tags})); } catch { /* storage may be blocked */ }
    }
    const clean = {};
    KEYS.forEach(key => { if (typeof tags[key] === 'string' && tags[key]) clean[key] = tags[key].slice(0, 300); });
    return clean;
  })();
  // ESA's checkout pages are on ecomsa.store; links to them carry the same tags.
  if (Object.keys(attribution).length) $$('a[data-carry-tags]').forEach(link => {
    try {
      const url = new URL(link.href);
      Object.entries(attribution).forEach(([key, value]) => { if (!url.searchParams.has(key)) url.searchParams.set(key, value); });
      link.href = url.href;
    } catch { /* leave the link as it is */ }
  });

  // ---- the form
  const form = $('[data-webinar-form]');
  if (!form) return;
  const steps = $$('[data-step]', form);
  const details = $('[data-step="1"]', form);
  const message = $('[data-form-message]', form);
  const say = (text, error = false) => { message.textContent = text; message.classList.toggle('is-error', error); };
  const goTo = n => {
    steps.forEach(step => { step.hidden = step.dataset.step !== String(n); });
    $$('[data-step-dot]', form).forEach(dot => {
      const at = Number(dot.dataset.stepDot);
      dot.classList.toggle('is-done', at < n);
      if (at === n) dot.setAttribute('aria-current', 'step'); else dot.removeAttribute('aria-current');
    });
    const heading = $(`[data-step="${n}"] .register__title`, form);
    if (heading) heading.focus({preventScroll: true});
    form.scrollIntoView({block: 'start', behavior: reduced() ? 'auto' : 'smooth'});
    try { d.dispatchEvent(new CustomEvent('esa:lead-step', {detail: {kind: 'webinar', step: n}})); } catch { /* tracking must never break the form */ }
  };

  // The country sets the dialling code shown in front of the number.
  const country = form.elements.country, phone = form.elements.phone, dial = $('[data-dial-code]', form);
  const chosen = () => country.selectedOptions[0] || country.options[0];
  const dialCode = () => chosen().dataset.dial || '';
  const syncDial = () => {
    const code = dialCode();
    dial.textContent = code ? `+${code}` : '';
    dial.hidden = !code;
    phone.placeholder = code === '27' ? '82 123 4567' : code ? 'Your number' : '+ country code and number';
  };
  country.addEventListener('change', syncDial);
  syncDial();
  // The number as the team will dial it, e.g. +27 821234567. A leading 0 is the
  // local trunk prefix and is dropped; a number typed with + keeps its own code.
  // A South African mobile number has nine digits after the 0.
  const fullNumber = () => {
    const raw = phone.value.trim();
    if (/[^\d\s()+-]/.test(raw)) return '';
    const digits = raw.replace(/\D/g, '');
    if (raw.startsWith('+') || raw.startsWith('00')) {
      const international = raw.startsWith('00') ? digits.slice(2) : digits;
      return international.length >= 9 && international.length <= 15 ? `+${international}` : '';
    }
    const code = dialCode();
    if (!code) return '';
    let national = digits.replace(/^0+/, '');
    if (code === '27' && national.length === 11 && national.startsWith('27')) national = national.slice(2);
    const fits = code === '27' ? national.length === 9 : national.length >= 7 && national.length <= 12;
    return fits ? `+${code} ${national}` : '';
  };

  // Step 1: the browser's own checks, plus the ones the server makes.
  const next = () => {
    const first = form.elements.firstName, last = form.elements.surname;
    first.setCustomValidity(first.value.trim() ? '' : 'Enter your first name.');
    last.setCustomValidity(last.value.trim() ? '' : 'Enter your surname.');
    phone.setCustomValidity(fullNumber() ? '' : dialCode() ? 'Enter your WhatsApp number.' : 'Enter your WhatsApp number with its country code, starting with +.');
    const invalid = $$('input, select', details).find(field => !field.checkValidity());
    if (invalid) { invalid.reportValidity(); return; }
    say('');
    goTo(2);
  };
  $('[data-next]', form).addEventListener('click', next);
  $('[data-back]', form).addEventListener('click', () => { say(''); goTo(1); });

  // Step 2: the start question only shows to someone open to paying for help.
  const picked = name => $$(`input[name="${name}"]:checked`, form).map(input => input.value);
  const startWhen = $('[data-start-when]', form);
  const syncStart = () => {
    const show = ['yes', 'maybe'].includes(picked('open')[0]);
    startWhen.hidden = !show;
    if (!show) $$('input', startWhen).forEach(input => { input.checked = false; });
  };
  const unanswered = () => $$('[data-question]', form).find(group => !group.hidden && !$('input:checked', group));
  const MISSING = 'Answer each question to book your seat. Your own words and your handle are optional.';
  form.addEventListener('change', event => {
    if (event.target.name === 'open') syncStart();
    const group = event.target.closest && event.target.closest('[data-question]');
    if (group) group.classList.remove('is-missing');
    if (message.textContent === MISSING && !unanswered()) say('');
  });
  syncStart();

  const ticket = $('[data-webinar-ticket]');
  const after = $('[data-after-book]');

  // The seat number settles one digit at a time, left to right.
  const revealSeat = seat => {
    const row = $('[data-ticket-seat-row]'), digits = $('[data-ticket-seat]');
    if (!row || !digits) return;
    const final = String(seat).padStart(3, '0');
    fill('[data-ticket-seat-text]', `Seat ${seat}`);
    row.hidden = false;
    if (reduced()) { digits.textContent = final; return; }
    let elapsed = 0;
    const settle = i => 350 + i * 220;
    const timer = setInterval(() => {
      elapsed += 50;
      digits.textContent = [...final].map((digit, i) => (elapsed >= settle(i) ? digit : String(Math.floor(Math.random() * 10)))).join('');
      if (elapsed >= settle(final.length - 1)) { clearInterval(timer); digits.textContent = final; }
    }, 50);
  };

  let busy = false;
  const save = async () => {
    if (busy) return;
    busy = true;
    const data = new FormData(form);
    const text = key => String(data.get(key) || '').trim().replace(/\s+/g, ' ');
    const first = text('firstName').slice(0, 60), last = text('surname').slice(0, 60);
    const one = name => picked(name)[0] || '';
    // The notes, in the order the dashboard reads best: the answers, then the source, then their words.
    const lines = [`Country: ${chosen().dataset.name || 'Not given'}`];
    $$('[data-question]', form).forEach(group => {
      if (group.hidden) return;
      const answer = $$('input:checked', group).map(input => input.nextElementSibling.textContent.trim()).join(', ');
      if (answer) lines.push(`${group.dataset.note}: ${answer}`);
    });
    const handle = text('handle').slice(0, 60);
    if (handle) lines.push(`Handle: ${handle}`);
    lines.push(`Source: ${isAd(attribution) ? 'Ads' : 'Organic'}${attribution.utm_source ? ` (${attribution.utm_source})` : ''}`);
    const words = String(data.get('words') || '').trim().slice(0, 600);
    if (words) lines.push(`In their own words: ${words}`);
    const store = one('store');
    const stage = store === 'live' ? 'live' : store === 'building' ? 'building' : picked('doing').includes('business') ? 'business' : 'idea';
    const budget = ['open', 'start', 'pay'].filter(name => one(name)).map(name => `${name}:${one(name)}`).join(' ');
    // Ready to buy soon: open to paying, and starting within a day or willing to pay for The Unlock.
    const qualified = one('open') === 'yes' && (['today', 'tomorrow'].includes(one('start')) || one('pay') === 'yes');
    const buttons = $$('[data-save]', form);
    buttons.forEach(button => { button.disabled = true; });
    say('Booking your seat…');
    try {
      const response = await fetch('/api/sales-leads', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          kind: 'webinar', name: `${first} ${last}`.trim(), email: text('email'), phone: fullNumber(),
          website: String(data.get('website') || ''), contactConsent: data.has('contactConsent'), marketingConsent: data.has('marketingConsent'),
          stage, budget, notes: lines.join('\n').slice(0, 1200), attribution,
        }),
      });
      const value = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(value.error || 'We could not book your seat. Please try again.');
      const start = Date.parse(value.eventAt) || session;
      fill('[data-ticket-name]', `You're booked, ${first}.`);
      fill('[data-ticket-date]', format(start, {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'}));
      const stamp = time => new Date(time).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
      const title = 'Ecom SA free webinar';
      const about = 'Free live webinar, 19:00 to 21:00 SAST. The ESA team sends the joining details before the session.';
      const google = new URL('https://calendar.google.com/calendar/render');
      google.search = new URLSearchParams({action: 'TEMPLATE', text: title, dates: `${stamp(start)}/${stamp(start + 2 * HOUR)}`, details: about}).toString();
      const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ecom SA//Webinar//EN', 'BEGIN:VEVENT', `UID:${value.id || stamp(start)}@joinecomsa.co.za`,
        `DTSTAMP:${stamp(Date.now())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(start + 2 * HOUR)}`, `SUMMARY:${title}`,
        `DESCRIPTION:${about.replace(/[,;]/g, '\\$&')}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      $$('[data-ticket-google]').forEach(link => { link.href = google.href; });
      $$('[data-ticket-ics]').forEach(link => { link.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics); });
      form.hidden = true;
      ticket.hidden = false;
      if (after) after.hidden = false;
      const seat = Number(value.seat);
      if (Number.isSafeInteger(seat) && seat > 0) revealSeat(seat);
      // Booked: the seat buttons now lead back to the ticket, and the phone bar goes.
      $$('[data-seat-cta] > span').forEach(label => { label.textContent = 'See your ticket'; });
      const dock = $('[data-dock]');
      if (dock) dock.remove();
      ticket.focus({preventScroll: true});
      ticket.scrollIntoView({block: 'start'});
      try { d.dispatchEvent(new CustomEvent('esa:lead', {detail: {kind: 'webinar', id: value.id, qualified}})); } catch { /* tracking must never break the form */ }
    } catch (error) {
      say(error.message, true);
      buttons.forEach(button => { button.disabled = false; });
    } finally {
      busy = false;
    }
  };

  form.addEventListener('submit', event => {
    event.preventDefault();
    // Enter in a step 1 field means "next", not "book".
    if (!details.hidden) { next(); return; }
    $$('[data-question]', form).forEach(group => group.classList.remove('is-missing'));
    const missing = unanswered();
    if (missing) {
      missing.classList.add('is-missing');
      say(MISSING, true);
      missing.scrollIntoView({block: 'center', behavior: reduced() ? 'auto' : 'smooth'});
      $('input', missing).focus({preventScroll: true});
      return;
    }
    save();
  });
})();
