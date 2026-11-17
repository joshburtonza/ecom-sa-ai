// Builds the redesign's inner pages: the offers page, the done-for-you page
// and the three checkout previews. The home page (redesign/index.html) is
// written by hand.
//
// Package facts live once, in `packages` below, and feed every page.
// Packages from R8,749 up lead with "Talk to Josh first"; paying straight
// away stays available as the second action.
//
// Checkout pages keep the checkout <main> exactly as the live site renders it
// (redesign/fixtures/*.html are saved copies of those rendered pages), so every
// id, name and data hook the payment script relies on is preserved. They are
// previews: the live payment script is not loaded and the form cannot submit.
//
// Run from the project root: node redesign/build-pages.mjs
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';

const root = 'redesign';
const SALE_END = '1796076000000'; // 30 November 2026, end of day, South African time
const WHATSAPP = 'https://wa.me/27812705358';
const talk = name => `${WHATSAPP}?text=${encodeURIComponent(`Hi Josh, I'd like to talk about ${name} before I buy.`)}`;
const icon = name => `<svg class="i"><use href="#i-${name}"/></svg>`;

// ---------------------------------------------------------------- packages
const packages = {
  unlock: {
    tier: 'community', badge: 'Start here', tag: 'Build it with us.', name: 'The Unlock',
    desc: 'Build your store properly this time, with people to ask when you get stuck.',
    price: 'R2,999', period: 'Once off. No monthly fee.', later: 'R499.84/m',
    points: ['Step-by-step lessons to build your store with AI', 'Discord and WhatsApp for when you are stuck. Replies in about 15 minutes on average', 'Reviews of student stores, and feedback on your ads', 'Your orders, stock and sales in one dashboard'],
    buy: {label: 'Unlock my store', href: '/checkout/community/', saleHref: '/checkout/community/?code=YOURNEXT40', saleLabel: 'Claim 40% off · Pay in full'},
    win: 'Your access email arrives straight after you pay.', talkLink: true,
    payLater: {href: '/checkout/community/?payment=pay-later'},
    saleNote: '40% off ends 30 November 2026 when you pay in full. Pay Later is at the full price.',
    scope: 'No done-for-you build or private mentorship. Want it built for you? See We Build It.',
  },
  playbook: {
    tier: 'course', tag: 'The lessons on their own.', name: 'Playbook',
    desc: 'Build your store with AI at your own pace, lesson by lesson.',
    price: 'R849', period: 'Once off.', later: 'R141.50/m',
    points: ['Self-paced video lessons and prompts', 'Store setup, product pages, payments and delivery', 'Marketing, Meta ads and reading your sales'],
    buy: {label: 'Get Playbook', href: '/buy/course/', saleHref: '/buy/course/?code=YOURNEXT40', saleLabel: 'Claim 40% off · Pay in full'},
    saleNote: '40% off ends 30 November 2026.',
    scope: 'Lessons only. No community, store tools or mentorship.',
  },
  store: {
    tier: 'store', talkFirst: true, tag: 'Stop getting stuck on setup.', name: 'We Build It',
    desc: 'Send us your products and brief. We build your Shopify store, then mentor you for three months.',
    price: 'R8,749', period: 'Once off. No deposit.', later: 'R583.27/m',
    points: ['Your Shopify store, built for phones: pages, products, payments and delivery', 'Ready in 5 to 7 days from your complete brief, with an update every 2 to 3 days', 'A handover walkthrough. The store stays yours', '3 months of mentorship, with a check-in every Saturday'],
    buy: {label: 'Ready now? Pay in full', href: '/buy/store/', saleHref: '/buy/store/?code=BUILDFOR60', saleLabel: 'Ready now? Claim 60% off · Pay in full'},
    payLater: {href: '/buy/store/?payment=pay-later', saleSuffix: ' · 60% off'},
    saleNote: '60% off ends 30 November 2026. Pay in full or over time.',
    scope: 'We start once we have your brief and Shopify access.',
  },
  launch: {
    tier: 'launch', talkFirst: true, tag: 'From product choice to a running store.', name: 'Full Make Over',
    desc: 'Product research, the store build, and three months of management and mentorship.',
    price: 'R15,000', period: 'Once off. No deposit.',
    points: ['Product research to decide what to sell', 'Your Shopify store built and handed over', '3 months of store management and mentorship'],
    buy: {label: 'See the full package', href: '/buy/launch/'},
    scope: 'Scope and handover are agreed before we start.',
  },
  storePlus: {
    tier: 'store-5000', talkFirst: true, tag: 'The build, plus help running it.', name: 'We Build It and More',
    desc: 'We build your store, manage it for 30 days and mentor you for a month.',
    price: 'R18,750', period: 'Once off.', later: 'R3,125/m',
    points: ['Your Shopify store built from your brief', '30 days of store management', '1 month of mentorship and member dashboard access'],
    buy: {label: 'Ready now? Pay in full', href: '/buy/store-5000/', saleHref: '/buy/store-5000/?code=BUILDFOR60', saleLabel: 'Ready now? Claim 60% off · Pay in full'},
    saleNote: '60% off ends 30 November 2026.',
    scope: 'Continued management is agreed separately.',
  },
  review: {
    tier: 'store-review', tag: 'Stop guessing what is wrong.', name: 'Reality Check',
    desc: 'Josh reviews your store and tells you what to fix first.',
    price: 'R300', period: 'Once off.',
    points: ['One review of your store', 'Prioritised next steps', 'WhatsApp contact with Josh for the review'],
    buy: {label: 'Get a Reality Check', href: '/buy/store-review/', saleHref: '/buy/store-review/?code=YOURNEXT40', saleLabel: 'Claim 40% off · Pay in full'},
    saleNote: '40% off ends 30 November 2026 when you pay in full.',
    scope: 'One review. Changes to the store are separate.',
  },
  run: {
    service: 'store-management', tag: 'A store needs someone running it.', name: 'We Run It',
    desc: 'We run your store with you, month to month.',
    price: 'R1,899', period: 'Per month. Arranged on WhatsApp.',
    points: ['Ongoing store management', 'Priorities agreed with you', 'You keep ownership of your Shopify account'],
    buy: {label: 'Discuss We Run It', href: '/buy/store-management/'},
    scope: 'Scope and start date are agreed first. A new build is separate.',
  },
};

const sale = link => (link.saleHref ? ` data-sale-href="${link.saleHref}" data-sale-label="${link.saleLabel}"` : '');

function planCard(key, {featured = false, mini = false, id = ''} = {}) {
  const p = packages[key];
  const priceHook = p.tier ? `data-tier-price="${p.tier}"` : `data-service-price="${p.service}"`;
  const classes = ['plan', featured ? 'plan--featured green' : 'chrome', mini ? 'plan--mini' : '', 'reveal'].filter(Boolean).join(' ');
  const later = p.later
    ? `<p class="plan__later" data-pay-later="${p.tier}"><span class="stitch"><img src="/esa/v2/stitch-logo-white.webp" width="72" height="14" alt="Stitch"></span><span>Or split it with Stitch: interest-free payments from <strong data-pay-later-example="${p.tier}">${p.later}</strong>.</span></p>`
    : '<div class="plan__later--none"></div>'; // keeps every card on the same five rows
  const payLater = p.payLater
    ? `<a class="link" data-pay-later="${p.tier}" href="${p.payLater.href}">Pay over time${p.payLater.saleSuffix ? `<span data-sale-end="${SALE_END}">${p.payLater.saleSuffix}</span>` : ''} ${icon('arrow-r')}</a>`
    : '';
  let actions;
  if (p.talkFirst) {
    actions = `<a class="btn btn--primary btn--block" href="${talk(p.name)}">Talk to Josh first ${icon('chat')}</a>
            <p class="plan__talk">A quick chat on WhatsApp. Ask anything before you pay.</p>
            <a class="link" href="${p.buy.href}"${sale(p.buy)}><span data-label>${p.buy.label}</span> ${icon('arrow-r')}</a>
            ${payLater}`;
  } else {
    const style = featured ? 'btn--light' : mini ? 'btn--chrome' : 'btn--primary';
    actions = `<a class="btn ${style} btn--block" href="${p.buy.href}"${sale(p.buy)}><span data-label>${p.buy.label}</span> ${icon('arrow-ur')}</a>
            ${p.win ? `<p class="plan__win">${icon('check')}${p.win}</p>` : ''}
            ${payLater}
            ${p.talkLink ? `<a class="link" href="${talk(p.name)}">Rather talk first? WhatsApp Josh ${icon('chat')}</a>` : ''}`;
  }
  return `<article class="${classes}"${id ? ` id="${id}"` : ''} data-plan="${p.tier || p.service}">
          <div class="plan__top">
            ${p.badge ? `<span class="badge">${p.badge}</span>` : ''}
            <p class="plan__tag">${p.tag}</p>
            <h3 class="plan__name">${p.name}</h3>
            <p class="plan__desc">${p.desc}</p>
          </div>
          <div>
            <p class="plan__price"><span class="plan__amount" ${priceHook}>${p.price}</span></p>
            <p class="plan__meta">${p.period}</p>
          </div>
          ${later}
          <ul class="checks">
            ${p.points.map(point => `<li>${icon('check')}${point}</li>`).join('\n            ')}
          </ul>
          <div class="plan__cta">
            ${actions}
            ${p.saleNote ? `<p class="fine" data-sale-end="${SALE_END}">${p.saleNote}</p>` : ''}
            <p class="fine">${p.scope}</p>
          </div>
        </article>`;
}

// ---------------------------------------------------------------- shared parts
const sprite = `<svg width="0" height="0" hidden aria-hidden="true">
  <symbol id="i-arrow-ur" viewBox="0 0 24 24"><path d="M7 17 17 7M8 7h9v9"/></symbol>
  <symbol id="i-arrow-r" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>
  <symbol id="i-arrow-d" viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></symbol>
  <symbol id="i-check" viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></symbol>
  <symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></symbol>
  <symbol id="i-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></symbol>
  <symbol id="i-menu" viewBox="0 0 24 24"><path d="M4 8h16M4 16h16"/></symbol>
  <symbol id="i-chat" viewBox="0 0 24 24"><path d="M20 11.5a8 8 0 0 1-11.6 7.1L4 20l1.4-4.2A8 8 0 1 1 20 11.5z"/></symbol>
  <symbol id="note" viewBox="0 0 120 58">
    <rect x="1" y="1" width="118" height="56" rx="7" fill="#F3FBF6" stroke="#167648" stroke-opacity="0.42"/>
    <rect x="7" y="7" width="106" height="44" rx="4" fill="none" stroke="#167648" stroke-opacity="0.24"/>
    <circle cx="60" cy="29" r="14" fill="#E3F6EB" stroke="#167648" stroke-opacity="0.4"/>
    <path d="M54.5 37V21h6.2c3.1 0 5 1.9 5 4.6 0 2.2-1.3 3.8-3.4 4.3l4 7.1h-3.4l-3.6-6.7h-2V37z M57.3 27.9h3.1c1.5 0 2.4-.9 2.4-2.2s-.9-2.2-2.4-2.2h-3.1z" fill="#167648" fill-opacity="0.62" fill-rule="evenodd"/>
    <circle cx="22" cy="29" r="4.5" fill="none" stroke="#167648" stroke-opacity="0.3"/>
    <circle cx="98" cy="29" r="4.5" fill="none" stroke="#167648" stroke-opacity="0.3"/>
    <path d="M12 13h14M94 45h14" stroke="#167648" stroke-opacity="0.3" stroke-linecap="round"/>
  </symbol>
</svg>`;

const logo = `<a class="logo" href="/" aria-label="Joshua Burton home">JOSHUA<b>BURTON</b>${icon('arrow-ur')}</a>`;

const header = ({links, cta, ctaLabel = 'Count me in'}) => `<header class="nav" data-nav>
  <div class="wrap">
    <div class="nav__bar">
      ${logo}
      <nav class="nav__links" aria-label="Main navigation">
        ${links.map(([label, href]) => `<a href="${href}">${label}</a>`).join('\n        ')}
      </nav>
      <div class="nav__end">
        <a class="nav__login" href="https://members.joinecomsa.co.za/">Member login</a>
        ${cta ? `<a class="btn btn--primary btn--sm nav__cta" href="${cta}">${ctaLabel}</a>` : ''}
        <button class="nav__toggle" type="button" data-nav-toggle aria-expanded="false" aria-controls="esa-nav" aria-label="Open navigation">${icon('menu')}</button>
      </div>
    </div>
    <nav class="nav__panel chrome" id="esa-nav" aria-label="Mobile navigation">
      ${links.map(([label, href]) => `<a href="${href}">${label} ${icon('arrow-r')}</a>`).join('\n      ')}
      <a href="https://members.joinecomsa.co.za/">Member login ${icon('arrow-ur')}</a>
    </nav>
  </div>
</header>`;

const footer = `<footer class="footer" data-dock-hide>
  <div class="wrap">
    <div class="footer__top">
      <div>
        ${logo}
        <p>South African e-commerce education &amp; support.</p>
      </div>
      <nav class="footer__links" aria-label="Footer">
        <a href="https://members.joinecomsa.co.za/">Member login</a>
        <a href="/terms/">Terms &amp; costs</a>
        <a href="/refund-policy/">Refund policy</a>
        <a href="https://members.joinecomsa.co.za/creators">Creator Program</a>
        <a href="https://joinecomsa.co.za/growth-privacy/">Privacy</a>
        <a href="${WHATSAPP}">Contact</a>
      </nav>
    </div>
    <p class="footer__legal">Prices in ZAR. Your business, your decisions. Results are not guaranteed.</p>
  </div>
</footer>`;

const dock = (href, label = 'Count me in') => `<div class="dock" data-dock>
  <a class="btn btn--chrome dock__wa" href="${WHATSAPP}" aria-label="Chat on WhatsApp">${icon('chat')}</a>
  <a class="btn btn--primary" href="${href}">${label} ${icon('arrow-r')}</a>
</div>`;

const quiz = `<dialog class="modal modal--quiz" data-identity-modal data-esa-marketing="offer" aria-label="Find your next step">
  <div class="modal__bar"><span class="logo">JOSHUA<b>BURTON</b></span><span class="modal__end"><button class="modal__dismiss" type="button" data-offer-dismiss>Just browsing</button><button class="modal__close" type="button" data-offer-dismiss aria-label="Close">${icon('x')}</button></span></div>
  <iframe data-identity-frame title="Find your next step and your discount"></iframe>
</dialog>`;

// The falling rand notes behind a page hero (the same motif as the home page).
const noteSpecs = [
  ['5%', 1.0, 23, -4, -22, 70, 40, 0.75], ['17%', 0.74, 27, -16, 16, -60, -28, 0.6], ['29%', 1.15, 20, -10, -8, 100, 34, 0.8],
  ['43%', 0.8, 25, -21, 28, -80, -40, 0.6], ['57%', 0.95, 22, -2, -34, 64, 26, 0.7], ['69%', 0.72, 28, -13, 12, -96, -34, 0.55],
  ['81%', 1.1, 21, -18, -16, 84, 46, 0.8], ['92%', 0.82, 26, -7, 24, -58, -24, 0.6],
];
const notes = `<div class="hero__notes" aria-hidden="true">
${noteSpecs.map(([x, s, d, delay, r, spin, drift, o]) => `      <span class="note" style="--x:${x};--s:${s};--d:${d}s;--delay:${delay}s;--r:${r}deg;--spin:${spin}deg;--drift:${drift}px;--o:${o}"><svg viewBox="0 0 120 58"><use href="#note"/></svg></span>`).join('\n')}
    </div>`;

const board = `<div class="wrap" style="margin-top:var(--section)" data-esa-marketing="proof">
      <div class="head reveal">
        <p class="eyebrow">From inside the community</p>
        <h2 class="title">Names. Stores. Actual sales.</h2>
        <p class="lead">From the first orders to six figures. This is what our people are building.</p>
      </div>
      <div class="board chrome reveal">
        <div class="row"><span class="row__rank">01</span><p class="row__who"><strong>Franz S</strong><span>Student</span></p><p class="row__n">R225&nbsp;314,40</p><p class="row__meta">299 orders · 1 store · synced 12 Sep 2026</p></div>
        <div class="row"><span class="row__rank">02</span><p class="row__who"><strong>Genevieve van der Merwe</strong><span>Student</span></p><p class="row__n">R155&nbsp;948,99</p><p class="row__meta">129 orders · 2 stores · synced 21 Oct 2026</p></div>
        <div class="row"><span class="row__rank">03</span><p class="row__who"><strong>Conrad</strong><span>Student</span></p><p class="row__n">R44&nbsp;904,16</p><p class="row__meta">70 orders · 2 stores · synced 5 Oct 2026</p></div>
        <div class="row"><span class="row__rank">04</span><p class="row__who"><strong>Ivan Bezuidenhout</strong><span>Student</span></p><p class="row__n">R9&nbsp;470,05</p><p class="row__meta">16 orders · 1 store · synced 19 Oct 2026</p></div>
        <div class="row"><span class="row__rank">05</span><p class="row__who"><strong>Fumani Baloyi</strong><span>Student</span></p><p class="row__n">R5&nbsp;142,75</p><p class="row__meta">9 orders · 1 store · synced 27 Sep 2026</p></div>
        <details>
          <summary>Our own stores are on the board too <span class="qa__icon">${icon('plus')}</span></summary>
          <div class="row"><span class="row__rank">–</span><p class="row__who"><strong>Josh</strong><span>Founder</span></p><p class="row__n">R586&nbsp;787,11</p><p class="row__meta">709 orders · 4 stores · synced 6 Nov 2026</p></div>
          <div class="row"><span class="row__rank">–</span><p class="row__who"><strong>Derik Bezuidenhout</strong><span>ESA operator</span></p><p class="row__n">R551&nbsp;624,05</p><p class="row__meta">602 orders · 3 stores · synced 18 Sep 2026</p></div>
        </details>
      </div>
      <p class="fine" style="margin-top:var(--s-5)">Lifetime store sales, less refunds. Dashboard snapshot checked 6 November 2026. Lifetime totals from connected stores, less recorded refunds; these are not monthly figures. Sync dates differ. Sales are not profit, and results vary. These community examples do not establish which package each person bought.</p>
    </div>`;

const policy = `<section class="section--tight">
    <div class="wrap" style="display:grid;gap:var(--s-4)">
      <aside class="refund chrome" aria-label="Refund policy">
        <h2>Refund policy</h2>
        <p>ESA does not offer discretionary refunds on digital products or services. Please review your package and its inclusions before purchasing.</p>
        <a class="link" href="/refund-policy/">Read the full refund policy ${icon('arrow-r')}</a>
      </aside>
      <p class="fine" data-esa-marketing="bnpl">Pay Later is provided by Stitch and subject to approval. Payments stay due whether or not your store makes sales.</p>
    </div>
  </section>`;

const page = ({title, description, path, bodyClass = '', head = '', nav, main, tail = ''}) => `<!doctype html>
<html lang="en-ZA">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} | Joshua Burton</title>
${description ? `<meta name="description" content="${description}">` : '<meta name="robots" content="noindex,nofollow">'}
<link rel="canonical" href="https://ecomsa.store${path}">
<meta property="og:title" content="${title} | Joshua Burton">
<meta property="og:image" content="https://ecomsa.store/og.png">
<meta name="theme-color" content="#F3F5F6">
<link rel="icon" href="/favicon.png">
<link rel="preload" href="/esa/chrome/esa-bricolage-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/esa/chrome/esa-manrope-regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/esa/v2/esa.css">
${head}<script src="/esa/v2/esa.js" defer></script>
</head>
<body${bodyClass ? ` class="${bodyClass}"` : ''}>
${sprite}
<a class="skip" href="#content">Skip to content</a>
${nav}
${main}
${tail}
</body>
</html>
`;

function write(out, html) {
  const target = join(root, out);
  mkdirSync(dirname(target), {recursive: true});
  writeFileSync(target, html);
  console.log(`built ${out} (${html.length} chars)`);
}

// ---------------------------------------------------------------- /buy/
const saleLinks = [
  ['The Unlock', '40% off', '/checkout/community/?code=YOURNEXT40'],
  ['Playbook', '40% off', '/buy/course/?code=YOURNEXT40'],
  ['We Build It', '60% off', '/buy/store/?code=BUILDFOR60'],
  ['We Build It and More', '60% off', '/buy/store-5000/?code=BUILDFOR60'],
  ['Reality Check', '40% off', '/buy/store-review/?code=YOURNEXT40'],
];
const expressLinks = [
  ['Store build with express delivery', '60% off', '/checkout/store/?express=1&amp;code=BUILDFOR60'],
  ['Store + launch creative', '40% off', '/checkout/complete/?code=YOURNEXT40'],
  ['Store + launch creative with express delivery', '40% off', '/checkout/complete/?express=1&amp;code=YOURNEXT40'],
  ['Launch ads', '40% off', '/checkout/ads/?code=YOURNEXT40'],
];
const saleLink = ([name, off, href]) => `<a class="sale__link" href="${href}"><span><strong>${name}</strong><span>${off}</span></span>${icon('arrow-ur')}</a>`;

const offersNav = header({links: [['Learn', '#learn'], ['Have it built', '#build'], ['Results', '#results']], cta: '#learn'});

write('buy/index.html', page({
  title: 'Choose your package',
  description: 'Choose your course, community or done-for-you store package. See the full price and what is included before you pay.',
  path: '/buy/',
  nav: offersNav,
  main: `<main id="content">
  <section class="hero hero--page" aria-labelledby="buy-title">
    ${notes}
    <div class="wrap">
      <div class="hero__copy">
        <p class="eyebrow">Your next step</p>
        <h1 class="display" id="buy-title"><span>Build your</span><span class="grad">online business.</span></h1>
        <p class="lead">Learn it yourself, get support as you go, or let our team handle the build. Choose the help that fits where you are now.</p>
        <nav class="chips" aria-label="Find a package">
          <a class="chip" href="#learn">Learn &amp; get support</a>
          <a class="chip" href="#build">Get a store built</a>
          <a class="chip" href="#improve">Review &amp; manage</a>
        </nav>
      </div>
    </div>
  </section>

  <section class="section--tight" id="black-friday" data-esa-marketing="black-friday" data-sale-end="${SALE_END}" aria-label="Black Friday offers">
    <div class="wrap">
      <div class="sale sale--list green reveal">
        <div>
          <p class="eyebrow">Black Friday</p>
          <p class="sale__title">Up to 60% off</p>
          <p class="lead">Ends 30 November 2026, South African time. Full Make Over excluded.</p>
          <div class="sale__links">
            ${saleLinks.map(saleLink).join('\n            ')}
          </div>
          <details>
            <summary>See express builds and launch services</summary>
            <div class="sale__links">
              ${expressLinks.map(saleLink).join('\n              ')}
            </div>
          </details>
        </div>
      </div>
    </div>
  </section>

  <section class="section" id="learn" aria-labelledby="learn-title" data-dock-hide>
    <div class="wrap">
      <div class="head head--center reveal">
        <p class="eyebrow">Your first win starts here</p>
        <h2 class="title" id="learn-title"><span>Learn your way.</span><span>Build with confidence.</span></h2>
        <p class="lead">Build it yourself, with the lessons alone or with a community behind you.</p>
      </div>
      <div class="plans">
        ${planCard('unlock', {featured: true, id: 'unlock'})}
        ${planCard('playbook')}
      </div>
    </div>
  </section>

  <section class="section section--tight" id="build" aria-labelledby="build-title" data-dock-hide>
    <div class="wrap">
      <div class="head head--center reveal">
        <p class="eyebrow">Have it built</p>
        <h2 class="title" id="build-title"><span>Get your store built.</span><span>Choose your support.</span></h2>
        <p class="lead">These are bigger decisions, so talk to Josh first. Ask anything, get a straight answer, then choose.</p>
      </div>
      <div class="plans plans--3">
        ${planCard('store')}
        ${planCard('launch')}
        ${planCard('storePlus')}
      </div>
    </div>
  </section>

  <section class="section" id="improve" aria-labelledby="improve-title">
    <div class="wrap">
      <div class="head head--center reveal">
        <p class="eyebrow">Already have a store?</p>
        <h2 class="title" id="improve-title"><span>Get clarity.</span><span>Keep your store moving.</span></h2>
      </div>
      <div class="plans">
        ${planCard('review', {mini: true})}
        ${planCard('run', {mini: true})}
      </div>
      <p class="fine" role="status" data-catalog-status style="margin-top:var(--s-4);text-align:center"></p>

      <div class="guide chrome reveal">
        <span class="founder__pic"><img src="/esa/chrome/esa-joshua-clean.webp" width="64" height="64" alt="Joshua Burton" loading="lazy"></span>
        <div>
          <h2>Not sure which way to go?</h2>
          <p>Tell me where you are now. I will help you choose the right next step.</p>
        </div>
        <a class="btn btn--chrome" href="${WHATSAPP}">Talk to Josh ${icon('chat')}</a>
      </div>
      <p class="fine" style="margin:var(--s-5) auto 0;text-align:center">Shopify subscriptions, apps, stock and advertising spend are separate. A store build or course does not guarantee sales or profit. Existing once-off community members keep their access.</p>
    </div>
  </section>

  ${policy}

  <section class="section--tight" id="results" style="padding-top:0">
    ${board}
  </section>
</main>`,
  tail: `${footer}\n${dock('#learn')}\n${quiz}`,
}));

// ---------------------------------------------------------------- /done-for-you
const faq = [
  ['Already a student?', 'You can buy another package using the same email address. Check what your new package includes before paying.'],
  ['What do you need from me?', 'Your product and brand brief, plus working Shopify collaborator access. Never send your password or login codes.'],
  ['Who owns the store?', 'You do. The store is built in your own Shopify account, and you keep control of it.'],
  ['Is mentorship included?', 'We Build It includes 3 months of mentorship. We Build It and More includes 1 month. Full Make Over includes 3 months. Check each package for its full inclusions.'],
  ['When does work start?', 'After verified payment, working Shopify access and your complete brief. Confirm the scope and delivery timing with us before you buy.'],
  ['Already have a store?', 'Start with a <a href="/buy/store-review/">R300 Reality Check</a>, or ask about <a href="/buy/store-management/">We Run It</a> at R1,899 a month. Store management is arranged through WhatsApp.'],
];

write('done-for-you/index.html', page({
  title: 'Your store, built for you',
  description: 'Send us your products and brief. We build your Shopify store in your own account, hand it over and mentor you.',
  path: '/done-for-you/',
  nav: header({links: [['Packages', '#store-packages'], ['What happens next', '#process'], ['Questions', '#questions']], cta: '#store-packages'}),
  main: `<main id="content">
  <section class="hero hero--page" aria-labelledby="dfy-title">
    ${notes}
    <div class="wrap">
      <div class="hero__copy">
        <p class="eyebrow">Done for you</p>
        <h1 class="display" id="dfy-title"><span>Your store.</span><span class="grad">Built for you.</span></h1>
        <p class="lead">You bring the idea. We help with the build. Choose a store package, keep ownership of your Shopify account, and know what happens next.</p>
        <div class="actions actions--center">
          <a class="btn btn--primary" href="${talk('a store build')}">Talk to Josh first ${icon('chat')}</a>
          <a class="btn btn--chrome" href="#store-packages">Compare store packages ${icon('arrow-d')}</a>
        </div>
        <ul class="signals">
          <li>${icon('check')}Your own Shopify account</li>
          <li>${icon('check')}Clear package inclusions</li>
          <li>${icon('check')}Help with your next step</li>
        </ul>
      </div>
    </div>
  </section>

  <section class="section section--tight" id="store-packages" aria-labelledby="packages-title" data-dock-hide>
    <div class="wrap">
      <div class="head head--center reveal">
        <p class="eyebrow">Choose your level of help</p>
        <h2 class="title" id="packages-title"><span>One build.</span><span>A clearer start.</span></h2>
        <p class="lead">Get the store built, or choose a package with help running it too. Compare what is included, then talk to Josh before you decide.</p>
      </div>
      <div class="plans plans--3">
        ${planCard('store')}
        ${planCard('launch')}
        ${planCard('storePlus')}
      </div>
      <p class="fine" style="margin:var(--s-6) auto 0;text-align:center">Shopify subscriptions, apps, stock and advertising spend are separate. A store build does not guarantee sales or profit.</p>
    </div>
  </section>

  <section class="section" id="process" aria-labelledby="process-title">
    <div class="wrap">
      <div class="head head--center reveal">
        <p class="eyebrow">What happens next</p>
        <h2 class="title" id="process-title">From your idea to your store.</h2>
      </div>
      <ol class="grid-3">
        <li class="stepcard chrome reveal"><p class="eyebrow">01 · Share your plan</p><h3>Tell us what you need.</h3><p>Choose your package and share your product and brand brief. We confirm the scope and the access needed.</p></li>
        <li class="stepcard chrome reveal"><p class="eyebrow">02 · Get the build moving</p><h3>We handle the setup.</h3><p>Work starts after verified payment, working collaborator access and your complete brief. Your account stays yours.</p></li>
        <li class="stepcard chrome reveal"><p class="eyebrow">03 · Know your next step</p><h3>The keys are yours.</h3><p>See what has been built and how to use it. Use the support included in your package to keep moving.</p></li>
      </ol>
    </div>
  </section>

  <section class="section section--tight" id="questions" aria-labelledby="faq-title">
    <div class="wrap faq">
      <div class="faq__head reveal">
        <p class="eyebrow">Before you choose</p>
        <h2 class="title" id="faq-title"><span>A few things</span><span>worth knowing.</span></h2>
        <a class="link" href="${WHATSAPP}">Talk to me before you pay ${icon('chat')}</a>
      </div>
      <div class="reveal">
        ${faq.map(([q, a]) => `<details class="qa"><summary>${q} <span class="qa__icon">${icon('plus')}</span></summary><p>${a}</p></details>`).join('\n        ')}
      </div>
    </div>
  </section>

  <section class="section" data-dock-hide>
    <div class="wrap wrap--wide">
      <div class="closing green reveal">
        <p class="eyebrow">Less stuck. More done.</p>
        <h2 class="display"><span>Ready for your</span><span>next step?</span></h2>
        <p class="lead">Choose the help you need. Keep the business yours.</p>
        <div class="actions actions--center">
          <a class="btn btn--light" href="${talk('a store build')}">Talk to Josh first ${icon('chat')}</a>
          <a class="btn btn--glass" href="#store-packages">Choose my package ${icon('arrow-r')}</a>
        </div>
      </div>
    </div>
  </section>

  ${policy}

  <section class="section--tight" style="padding-top:0">
    ${board}
  </section>
</main>`,
  tail: `${footer}\n${dock('#store-packages')}\n${quiz}`,
}));

// ---------------------------------------------------------------- /mastermind/
// The date, the booking cutoff and the countdown are filled in by esa.js from
// the page's own rule: class every Wednesday 19:00 SAST, bookings close the
// Tuesday before at 22:00 SAST. The data hooks match the live page's.
const BOOK = '/checkout/mastermind/';
const mastermindFaq = [
  ['What does R399 include?', 'The 2-hour live session, live questions, the Brand Startup Checklist and access to the Ecom SA WhatsApp community. Paid The Unlock and store builds are separate.'],
  ['Is there a sales pitch?', 'There is an optional offer at the end. You do not have to buy it. The class and checklist are what your R399 pays for.'],
  ['What if I can’t attend?', 'There is no replay. Only book a Wednesday you can attend. The date and booking cutoff are shown above. Contact the team before booking if you need help choosing your date.'],
  ['How much money will I need afterwards?', 'More than the class price. Depending on your approach, budget for Shopify, a domain, stock or supplier costs, fulfilment and marketing. There is no verified all-in starter budget to promise here.'],
];

write('mastermind/index.html', page({
  title: 'Live Mastermind',
  description: 'Two live hours on e-commerce basics for South Africans. Ask your questions before you spend. R399 once off.',
  path: '/mastermind/',
  nav: header({links: [['What you learn', '#learn'], ['Who teaches', '#people'], ['Questions', '#questions']], cta: BOOK, ctaLabel: 'Book my seat'}),
  main: `<main id="content">
  <section class="hero hero--event" aria-labelledby="mm-title">
    ${notes}
    <div class="wrap event">
      <div class="event__copy">
        <p class="eyebrow">Live Mastermind</p>
        <h1 class="display" id="mm-title"><span>E-commerce basics.</span><span>Ask questions</span><span class="grad">before you spend.</span></h1>
        <p class="lead">Unsure what to sell, what it will cost or which step comes first? Spend two live hours with Johannes and Joshua working through the questions that are stopping you from starting.</p>
        <ul class="signals">
          <li>${icon('check')}Beginners welcome</li>
          <li>${icon('check')}South African examples</li>
        </ul>
      </div>
      <aside class="ticket green" aria-label="Your next Mastermind" data-dock-hide>
        <p class="eyebrow">Your next Mastermind</p>
        <h2 class="ticket__date" data-session-long>Next Wednesday</h2>
        <p class="ticket__meta">19:00–21:00 SAST · 2 hours on Zoom</p>
        <p class="ticket__price"><strong>R399</strong><span>Once off.<br>No subscription.</span></p>
        <p class="ticket__label">Bookings close in</p>
        <div class="count" role="timer" aria-label="Time until booking closes">
          <div><b data-days>—</b><span>Days</span></div>
          <div><b data-hours>—</b><span>Hours</span></div>
          <div><b data-minutes>—</b><span>Mins</span></div>
          <div><b data-seconds>—</b><span>Secs</span></div>
        </div>
        <a class="btn btn--light btn--block" href="${BOOK}">Book this Wednesday · R399 ${icon('arrow-ur')}</a>
        <p class="fine">Booking closes <span data-cutoff-long>Tuesday at 22:00 SAST</span>.</p>
        <p class="fine">After the cutoff, bookings move to the following Wednesday. Live only; no replay.</p>
      </aside>
    </div>
  </section>

  <section class="section" id="learn" aria-labelledby="learn-title">
    <div class="wrap">
      <div class="head head--center reveal">
        <p class="eyebrow">Two hours, three answers</p>
        <h2 class="title" id="learn-title"><span>Leave knowing</span><span>what comes next.</span></h2>
        <p class="lead">A practical first step, not a store built for you.</p>
      </div>
      <ol class="grid-3">
        <li class="stepcard chrome reveal"><p class="eyebrow">01</p><h3>What should I sell?</h3><p>How to think about products, suppliers and whether there is room to make money.</p></li>
        <li class="stepcard chrome reveal"><p class="eyebrow">02</p><h3>What will it cost?</h3><p>The costs of a store, a customer and an order. Sales are not the same thing as profit.</p></li>
        <li class="stepcard chrome reveal"><p class="eyebrow">03</p><h3>What do I do first?</h3><p>A clear sequence, the Brand Startup Checklist and live questions with the people teaching.</p></li>
      </ol>
    </div>
  </section>

  <section class="section section--tight" id="people" aria-labelledby="people-title">
    <div class="wrap">
      <div class="head head--center reveal">
        <p class="eyebrow">Two people. Different strengths.</p>
        <h2 class="title" id="people-title">Your questions are part of the class.</h2>
      </div>
      <div class="grid-2">
        <article class="stepcard chrome reveal"><p class="eyebrow">Funnel, offer and brand</p><h3>Johannes de Wet</h3><p>The structure behind a sale, and the order to build it in.</p></article>
        <article class="stepcard chrome reveal"><p class="eyebrow">AI and e-commerce execution</p><h3>Joshua Burton</h3><p>Using tools to get work done, then understanding the numbers behind it.</p></article>
      </div>
    </div>
  </section>

  <section class="section" id="questions" aria-labelledby="mm-faq-title">
    <div class="wrap faq">
      <div class="faq__head reveal">
        <p class="eyebrow">Fair questions</p>
        <h2 class="title" id="mm-faq-title"><span>Before you</span><span>spend a rand.</span></h2>
        <a class="link" href="/contact/">Ask a question first ${icon('chat')}</a>
      </div>
      <div class="reveal">
        ${mastermindFaq.map(([q, a]) => `<details class="qa"><summary>${q} <span class="qa__icon">${icon('plus')}</span></summary><p>${a}</p></details>`).join('\n        ')}
      </div>
    </div>
  </section>

  <section class="section section--tight" data-dock-hide>
    <div class="wrap wrap--wide">
      <div class="closing green reveal">
        <p class="eyebrow">Two hours. Your questions. A clearer next step.</p>
        <h2 class="display"><span>A plan beats</span><span>another saved video.</span></h2>
        <div class="actions actions--center">
          <a class="btn btn--light" href="${BOOK}">Review my seat · R399 ${icon('arrow-ur')}</a>
        </div>
      </div>
    </div>
  </section>
</main>`,
  tail: `${footer}\n${dock(BOOK, 'Book my seat · R399')}`,
}));

// ---------------------------------------------------------------- /contact/
const plainNav = header({links: [['Packages', '/buy/'], ['Results', '/#esa-results-home'], ['Mastermind', '/mastermind/']], cta: '/buy/'});

write('contact/index.html', page({
  title: 'Ask before you buy',
  description: 'Not sure whether to learn it yourself or get a store built? Ask before choosing a package.',
  path: '/contact/',
  nav: plainNav,
  main: `<main id="content">
  <section class="hero hero--page hero--contact" aria-labelledby="contact-title">
    ${notes}
    <div class="wrap">
      <div class="hero__copy">
        <p class="eyebrow">Ask before you buy</p>
        <h1 class="display" id="contact-title"><span>What is stopping you</span><span class="grad">from starting?</span></h1>
        <p class="lead">Not sure whether to learn it yourself or get a store built? Tell us what you have tried, where you are stuck and what help you need. Ask before choosing a package.</p>
        <div class="actions actions--center">
          <a class="btn btn--primary" href="${WHATSAPP}?text=Hi%20Ecom%20SA.%20Can%20you%20help%20me%20choose%20the%20right%20option%3F">Ask the team on WhatsApp ${icon('chat')}</a>
          <a class="btn btn--chrome" href="/buy/">See the packages ${icon('arrow-r')}</a>
        </div>
      </div>
    </div>
  </section>
</main>`,
  tail: footer,
}));

// ---------------------------------------------------------------- /terms/ and /refund-policy/
// Legal text is carried over word for word from the live pages. Only the
// design around it is new.
write('terms/index.html', page({
  title: 'Purchase terms',
  description: 'Purchase terms for the Mastermind, The Unlock, store builds and related services.',
  path: '/terms/',
  nav: plainNav,
  main: `<main id="content">
  <article class="wrap prose">
    <p class="eyebrow">Purchase terms · 10 September 2026</p>
    <h1 class="title">Know what you’re buying.</h1>
    <h2>Mastermind — R399 once off</h2>
    <p>A two-hour live class on the Wednesday shown at checkout, 19:00–21:00 SAST. Includes live questions, the Brand Startup Checklist and WhatsApp The Unlock. No replay.</p>
    <p>Bookings close Tuesday at 22:00 SAST, then move to the following Wednesday. Contact us before buying if you cannot attend. A payment received after the cutoff needs a session review by the team.</p>
    <h2>The Unlock — <span data-tier-price="community">R2,999</span> once off</h2>
    <p>One payment for the listed store-building lessons, guided build plan, AI prompts, Meta Ads training and The Unlock.</p>
    <p>After verified payment, we activate dashboard membership for your checkout email and send a welcome email. Sign in with that same email address to receive your login code.</p>
    <p>Use the confirmation page to join WhatsApp and Discord. Save the groups in your apps. If you lose the confirmation page or need help joining, contact the team with your payment reference.</p>
    <p>The Mastermind, store builds and personal mentorship are separate purchases. Existing members’ billing arrangements are unchanged.</p>
    <h2>Optional mentorship</h2>
    <p>Personal mentorship is a separate opt-in offer. It is never added to a community purchase.</p>
    <p>Automatic billing will be handled through Skool; the mentorship subscription is not open for purchase on this website yet. Confirm its final currency, price, scope, renewal and cancellation terms before subscribing.</p>
    <h2>We Build Its and creative services</h2>
    <p>Done4U E-Commerce fulfils these services with payment through the Ecom SA members checkout: store R3,500; store plus launch creative R6,000; launch ads R1,000.</p>
    <p>The five-day target begins after payment and a complete brief. Shopify, domains, paid apps, products, fulfilment and advertising spend are extra. The Unlock is not included.</p>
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
    <p class="prose__action"><a class="btn btn--chrome" href="/contact/">Contact us ${icon('arrow-r')}</a></p>
  </article>
</main>`,
  tail: footer,
}));

write('refund-policy/index.html', page({
  title: 'Refund policy',
  description: 'Refund policy for digital products and services, and how it sits alongside your consumer rights.',
  path: '/refund-policy/',
  nav: plainNav,
  main: `<main id="content">
  <article class="wrap prose" aria-labelledby="refund-title">
    <p class="eyebrow">Purchase policy</p>
    <h1 class="title" id="refund-title">Refund policy</h1>
    <p class="lead">Published 27 October 2026. Applies to new purchases made after publication. Earlier purchases remain subject to the terms agreed at purchase and applicable consumer law.</p>
    <h2>Change-of-mind refunds</h2>
    <p>We don't offer change-of-mind refunds on digital products or services. Please review your package before buying. This doesn't affect statutory cooling-off rights or refunds where we don't deliver as agreed.</p>
    <h2>Your consumer rights</h2>
    <p>You can still raise a concern about a product or service that is defective, not as described, or not delivered as agreed. Applicable statutory cancellation, cooling-off and refund rights are not excluded by this policy. Access to digital material or the start of a service does not, by itself, remove all of those rights.</p>
    <h2>Need help with a purchase?</h2>
    <p><a href="${WHATSAPP}">Contact the ESA team</a> with your checkout email, payment reference and a description of the issue. We will review the purchase, what was agreed and what has been delivered.</p>
    <p>Read this policy together with our <a href="/terms/">Terms &amp; Conditions</a>.</p>
  </article>
</main>`,
  tail: footer,
}));

// ---------------------------------------------------------------- checkout previews
const checkouts = [
  {fixture: 'checkout-community', out: 'checkout/community/index.html', title: 'The Unlock checkout', path: '/checkout/community/'},
  {fixture: 'buy-store', out: 'buy/store/index.html', title: 'We Build It checkout', path: '/buy/store/'},
  {fixture: 'buy-store-review', out: 'buy/store-review/index.html', title: 'Reality Check checkout', path: '/buy/store-review/'},
];

// Display prices agreed for the redesign. The real figures come from the members
// catalogue at runtime; these keep the previews consistent with the other pages.
const previewPrices = [
  [/R3,000/g, 'R2,999'],
  [/from R500 a month/g, 'from R499.84 a month'],
  [/R8,750/g, 'R8,749'],
  [/R1,458\.34/g, 'R1,458.17'],
];

// Stands in for purchase.js in the preview: the pay button unlocks when the
// terms box is ticked, the discount field opens, and nothing is ever sent.
const previewScript = `<script>
(() => {
  const form = document.getElementById('esa-payment-form');
  const pay = document.getElementById('member-pay');
  const consent = document.getElementById('purchase-consent');
  form.addEventListener('submit', event => event.preventDefault());
  consent.addEventListener('change', () => { pay.disabled = !consent.checked; });
  const reveal = form.querySelector('.code-reveal');
  reveal?.addEventListener('click', () => {
    form.querySelector('label[for="payment-code"]').hidden = false;
    form.querySelector('.discount-control').hidden = false;
    reveal.hidden = true;
  });
})();
</script>`;

const checkoutNav = header({links: [['Packages', '/buy/'], ['Results', '/#esa-results-home'], ['Talk to me', WHATSAPP]], cta: ''});

for (const checkout of checkouts) {
  const source = readFileSync(join(root, 'fixtures', `${checkout.fixture}.html`), 'utf8');
  const start = source.indexOf('<main');
  const end = source.indexOf('</main>') + '</main>'.length;
  if (start < 0 || end < start) throw new Error(`No <main> in ${checkout.fixture}`);
  let main = source.slice(start, end)
    .replaceAll(' data-clarity-mask="true"', '')
    .replaceAll(' data-esa-tracked="1"', '');
  for (const [from, to] of previewPrices) main = main.replace(from, to);
  for (const hook of ['id="esa-payment-form"', 'id="member-pay"', 'id="purchase-consent"', 'data-checkout-total', 'data-tier-price']) {
    if (!main.includes(hook)) throw new Error(`${checkout.fixture} lost the ${hook} hook`);
  }
  write(checkout.out, page({
    title: checkout.title,
    path: checkout.path,
    bodyClass: 'esa-purchase',
    head: '<link rel="stylesheet" href="/esa/v2/checkout.css">\n',
    nav: checkoutNav,
    main,
    tail: `${footer}\n${previewScript}`,
  }));
}
