(() => {
  const deadline = Date.parse('2026-11-02T20:00:00+02:00');
  if (Date.now() >= deadline || document.getElementById('esa-nov2-offer')) return;
  // This code only applies to Community Access, never to another package.
  const path = location.pathname.replace(/\/$/, '') || '/';
  if (!['/', '/buy', '/community', '/buy/community', '/checkout/community'].includes(path)) return;

  const style = document.createElement('style');
  style.textContent = `
    body.esa-nov2-active{padding-top:var(--esa-nov2-height,76px)!important}
    body.esa-nov2-active .esa-header{top:calc(var(--esa-nov2-height,76px) + 16px)!important}
    #esa-nov2-offer{position:fixed;inset:0 0 auto;z-index:9999;box-sizing:border-box;background:linear-gradient(115deg,#f4faf7,#fff 50%,#e4f2eb);border-bottom:1px solid #b8d7c5;box-shadow:0 3px 18px #153f2412;color:#173a2b;font-family:Arial,sans-serif}
    #esa-nov2-offer .nov2-inner{max-width:1140px;margin:auto;padding:12px 24px;display:flex;align-items:center;justify-content:center;gap:24px}
    #esa-nov2-offer .nov2-copy{font-size:14px;line-height:1.5}
    #esa-nov2-offer strong{font-weight:750}
    #esa-nov2-offer .nov2-small{display:block;font-size:11px;color:#526b60}
    #esa-nov2-offer .nov2-clock{font-size:25px;font-weight:750;letter-spacing:1px;font-variant-numeric:tabular-nums;white-space:nowrap}
    #esa-nov2-offer .nov2-clock small{display:block;font-size:10px;letter-spacing:1.2px;font-weight:500;text-transform:uppercase;text-align:center}
    #esa-nov2-offer a{padding:11px 18px;background:#16724e;border:1px solid #106541;border-radius:999px;color:white;font-size:12px;font-weight:700;text-decoration:none;white-space:nowrap}
    #esa-nov2-offer a:focus-visible{outline:3px solid #173a2b;outline-offset:3px}
    @media(max-width:600px){#esa-nov2-offer .nov2-inner{padding:10px 16px;gap:10px;justify-content:space-between;flex-wrap:wrap}#esa-nov2-offer .nov2-copy{font-size:12px;flex:1}#esa-nov2-offer .nov2-clock{font-size:22px}#esa-nov2-offer a{padding:9px 12px}#esa-nov2-offer .nov2-small{font-size:10px}}
    @media(max-width:380px){#esa-nov2-offer a{display:none}}
  `;
  const banner = document.createElement('aside');
  banner.id = 'esa-nov2-offer';
  banner.setAttribute('aria-label', 'Community Access offer ends 2 November at 8pm South African time');
  banner.innerHTML = '<div class="nov2-inner"><div class="nov2-copy"><strong>Community Access · R849</strong><span class="nov2-small">Save R400 with <strong>NOV2</strong> · ends tonight, 8pm SAST</span></div><div class="nov2-clock" role="timer" aria-live="off"><span data-nov2-time></span><small>remaining</small></div><a href="/checkout/community/?code=NOV2">Get R849 access ↗</a></div>';
  const clock = banner.querySelector('[data-nov2-time]');
  let interval, observer;
  function remove() {
    clearInterval(interval);
    observer?.disconnect();
    banner.remove(); style.remove();
    document.body.classList.remove('esa-nov2-active');
    document.documentElement.style.removeProperty('--esa-nov2-height');
    document.removeEventListener('visibilitychange', tick);
    window.removeEventListener('pageshow', tick);
  }
  function tick() {
    const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    if (!remaining) { remove(); return false; }
    clock.textContent = [Math.floor(remaining / 3600), Math.floor(remaining / 60) % 60, remaining % 60].map(n => String(n).padStart(2, '0')).join(':');
    return true;
  }
  if (!tick()) return;
  document.head.append(style);
  document.body.prepend(banner);
  document.body.classList.add('esa-nov2-active');
  const measure = () => document.documentElement.style.setProperty('--esa-nov2-height', `${banner.getBoundingClientRect().height}px`);
  observer = new ResizeObserver(measure); observer.observe(banner); measure();
  interval = setInterval(tick, 1000);
  document.addEventListener('visibilitychange', tick);
  window.addEventListener('pageshow', tick);
})();
