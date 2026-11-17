// The confirmation page after a Yoco payment (/booked/).
//
// Yoco sends a buyer back to the site with the order in the hash
// (#payment-return-<order>, or -cancelled- / -failed-); the home page forwards
// that here. This script asks the site's payment API what really happened to
// the order and shows the matching block. A redirect proves nothing: only the
// API's "paid" does, and it answers only the browser that made the order (a
// cookie the checkout set), so nothing here can be opened by guessing a link.
//
// Blocks, each marked data-when:
//   checking  not confirmed yet; asked again every few seconds for a minute
//   paid      a Mastermind seat, for the Wednesday on the order
//   review    a Mastermind seat paid after the booking cutoff; the team confirms the date
//   other     any other paid order (the Mastermind is the only one Yoco takes now)
//   unpaid    cancelled, failed, or still not confirmed after a minute
//   unknown   this browser cannot be matched to the order, or the check failed
(() => {
  const d = document;
  const root = d.querySelector('[data-booked]');
  if (!root) return;
  const $$ = selector => [...root.querySelectorAll(selector)];
  const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';
  const match = new RegExp(`^#payment-(return|cancelled|failed)-(${UUID})$`, 'i').exec(location.hash);
  const show = state => {
    root.dataset.state = state;
    $$('[data-when]').forEach(block => { block.hidden = !block.dataset.when.split(' ').includes(state); });
  };
  const fill = (selector, value) => $$(selector).forEach(element => { element.textContent = value; });
  if (!match) {
    // Opened directly, or with a reference this page cannot read.
    if (!/^#payment-/i.test(location.hash)) { location.replace('/mastermind/'); return; }
    fill('[data-booked-ref]', location.hash.replace(/^#payment-[a-z]+-/i, '').slice(0, 60) || 'unknown');
    show('unknown');
    return;
  }
  const kind = match[1].toLowerCase(), id = match[2].toLowerCase();
  fill('[data-booked-ref]', id);
  const withReference = 'https://wa.me/27812705358?text=' + encodeURIComponent(`Hi Ecom SA. My payment reference is ${id}.`);
  $$('[data-booked-wa-ref]').forEach(link => { link.href = withReference; });

  const HOUR = 3600e3;
  const stamp = time => new Date(time).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  // The order stores the class day as midnight SAST; the class runs 19:00 to 21:00.
  const calendar = session => {
    const start = Date.parse(session) + 19 * HOUR, end = Date.parse(session) + 21 * HOUR;
    const title = 'Ecom SA Mastermind (live on Zoom)';
    const details = 'Live two-hour class with Joshua Burton. Your Mastermind details are sent before the class. Questions: https://wa.me/27812705358';
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ecom SA//Mastermind//EN', 'BEGIN:VEVENT',
      `UID:${id}@ecomsa.store`, `DTSTAMP:${stamp(Date.now())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`,
      `SUMMARY:${title}`, `DESCRIPTION:${details.replace(/[,;]/g, '\\$&')}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const google = new URL('https://calendar.google.com/calendar/render');
    google.search = new URLSearchParams({action: 'TEMPLATE', text: title, dates: `${stamp(start)}/${stamp(end)}`, details}).toString();
    return {ics: 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics), google: google.href};
  };
  // An invitation link from the API is used only if it is exactly what it should be.
  const invite = (value, origin) => {
    try {
      const url = new URL(value);
      return url.origin === origin && !url.username && !url.password ? url.href : '';
    } catch { return ''; }
  };

  const paid = result => {
    if (Number.isSafeInteger(result.amount) && result.amount > 0) fill('[data-booked-amount]', 'R' + (result.amount / 100).toLocaleString('en-US'));
    $$('[data-booked-test]').forEach(note => { note.hidden = result.mode !== 'test'; });
    if (result.product === 'mastermind') {
      // The date and calendar links are extras: if one cannot be made, the
      // seat is still confirmed and the page still says so.
      try {
        const session = Date.parse(result.session);
        if (Number.isFinite(session)) {
          fill('[data-booked-date]', new Intl.DateTimeFormat('en-ZA', {timeZone: 'Africa/Johannesburg', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'}).format(session));
          const links = calendar(result.session);
          $$('[data-booked-ics]').forEach(link => { link.href = links.ics; });
          $$('[data-booked-google]').forEach(link => { link.href = links.google; });
        }
      } catch { /* keep the confirmation */ }
      const group = invite(result.bookingWhatsApp, 'https://chat.whatsapp.com');
      $$('[data-booked-whatsapp]').forEach(link => { link.hidden = !group; if (group) link.href = group; });
      $$('[data-booked-no-group]').forEach(note => { note.hidden = !!group; });
      show(result.fulfilment === 'review-session' ? 'review' : 'paid');
    } else {
      // Older community orders carry their invitations; nothing else does.
      const whatsapp = invite(result.access && result.access.whatsapp, 'https://chat.whatsapp.com');
      const discord = invite(result.access && result.access.discord, 'https://discord.gg');
      $$('[data-booked-access-whatsapp]').forEach(link => { link.hidden = !whatsapp; if (whatsapp) link.href = whatsapp; });
      $$('[data-booked-access-discord]').forEach(link => { link.hidden = !discord; if (discord) link.href = discord; });
      show('other');
    }
    // Tell the tracking script, which reports a live sale once per order. It may
    // load before or after this runs, so the sale is left where it can find it.
    const sale = {id, product: String(result.product || ''), amount: result.amount, mode: result.mode};
    window.esaPurchase = sale;
    try { d.dispatchEvent(new CustomEvent('esa:purchase', {detail: sale})); } catch { /* tracking must never break this page */ }
  };

  const unpaid = product => {
    // "Try again" goes back to the checkout this order came from.
    const retry = product === 'mastermind' ? ['/checkout/mastermind/', 'Try again · R399'] : product === 'community' ? ['/checkout/community/', 'Try again'] : ['/buy/', 'See the packages'];
    $$('[data-booked-retry-link]').forEach(link => { link.href = retry[0]; link.firstChild.textContent = retry[1] + ' '; });
    show('unpaid');
  };

  // Yoco's notice can arrive a few seconds after the buyer does, so a returning
  // buyer is checked every three seconds for a minute before being told it is
  // not confirmed. A cancelled or failed return is checked once.
  const MAX_TRIES = 20;
  let tries = 0, timer = null, busy = false;
  const check = async () => {
    if (busy) return;
    busy = true;
    clearTimeout(timer);
    $$('[data-booked-retry]').forEach(button => { button.disabled = true; });
    // Only the request decides "unknown": a session the API does not know
    // (401, 404), any other failure, or no answer at all.
    let result = null;
    try {
      const response = await fetch('/api/payments/status?order=' + encodeURIComponent(id), {credentials: 'same-origin', cache: 'no-store'});
      if (response.ok) result = await response.json();
    } catch { /* offline, or not JSON */ }
    busy = false;
    $$('[data-booked-retry]').forEach(button => { button.disabled = false; });
    if (!result || typeof result !== 'object') { show('unknown'); return; }
    if (result.state === 'paid') { paid(result); return; }
    tries += 1;
    if (kind === 'return' && tries < MAX_TRIES) { show('checking'); timer = setTimeout(check, 3000); }
    else unpaid(result.product);
  };
  $$('[data-booked-retry]').forEach(button => button.addEventListener('click', () => { tries = 0; show('checking'); check(); }));
  show('checking');
  check();
  // A different reference typed or pasted into the address of this tab is a
  // different order: start again from the top for it.
  addEventListener('hashchange', () => location.reload());
})();
