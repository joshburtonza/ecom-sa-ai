// The v2 pages that are plain documents: /mastermind/, /contact/ and /terms/.
// Each is written fresh on every build to public/esa/<page>.txt, where the
// Worker serves it from, so the optimiser can bundle and hash its stylesheet
// and script the same way it does for the home page.
//
// These pages load the v2 stylesheet and script only. The old single-page app
// (public/esa/app.js) is not loaded here: nothing on them needs it. The
// Mastermind's date, booking cutoff and countdown are filled in by v2/esa.js
// from the same rule the app used: class every Wednesday 19:00 SAST, bookings
// close the Tuesday before at 22:00 SAST.
//
// /checkout/mastermind/ is the exception. Its payment form lives in the old
// app, so that page keeps the app and the app's markup, inside the same header,
// footer and stylesheet as every other checkout.
import {readFileSync, writeFileSync} from 'node:fs';

const WHATSAPP = 'https://wa.me/27812705358';
const BOOK = '/checkout/mastermind/';
const icon = name => `<svg class="i" aria-hidden="true"><use href="#i-${name}"/></svg>`;

const sprite = `<svg width="0" height="0" hidden aria-hidden="true">
  <symbol id="i-arrow-ur" viewBox="0 0 24 24"><path d="M7 17 17 7M8 7h9v9"/></symbol>
  <symbol id="i-arrow-r" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>
  <symbol id="i-arrow-d" viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></symbol>
  <symbol id="i-play" viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></symbol>
  <symbol id="i-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></symbol>
  <symbol id="i-check" viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></symbol>
  <symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></symbol>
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

// The site name, in one place.
const logo = `<a class="logo" href="/" aria-label="Ecom SA home">ECOM<b>SA</b>${icon('arrow-ur')}</a>`;

const header = ({links, cta, ctaLabel = 'Count me in'}) => `<header class="nav" data-nav>
  <div class="wrap">
    <div class="nav__bar">
      ${logo}
      <nav class="nav__links" aria-label="Main navigation">
        ${links.map(([label, href]) => `<a href="${href}">${label}</a>`).join('\n        ')}
      </nav>
      <div class="nav__end">
        <a class="nav__login" href="https://members.joinecomsa.co.za/">Member login</a>
        <a class="btn btn--primary btn--sm nav__cta" href="${cta}">${ctaLabel}</a>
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

// The join bar on a phone: WhatsApp and the page's one action.
const dock = (href, label) => `<div class="dock" data-dock>
  <a class="btn btn--chrome dock__wa" href="${WHATSAPP}" target="_blank" rel="noopener noreferrer" aria-label="Chat with ESA on WhatsApp (opens in a new tab)">${icon('chat')}</a>
  <a class="btn btn--primary" href="${href}">${label} ${icon('arrow-r')}</a>
</div>`;

// The dialog a film opens in, as on the home page.
const videoDialog = `<dialog class="modal" data-video-dialog aria-label="Film">
  <div class="modal__bar"><span data-video-label>Film</span><button class="modal__close" type="button" data-dialog-close aria-label="Close video">${icon('x')}</button></div>
  <video controls playsinline preload="none"></video>
  <p class="modal__note" data-video-error hidden>Video not loading? <a href="/esa/media/ecom-sa-intro-light.mp4" target="_blank" rel="noopener">Open the video directly</a>.</p>
</dialog>`;

// The falling rand notes behind a page hero, the same motif as the home page.
const noteSpecs = [
  ['5%', 1.0, 23, -4, -22, 70, 40, 0.75], ['17%', 0.74, 27, -16, 16, -60, -28, 0.6], ['29%', 1.15, 20, -10, -8, 100, 34, 0.8],
  ['43%', 0.8, 25, -21, 28, -80, -40, 0.6], ['57%', 0.95, 22, -2, -34, 64, 26, 0.7], ['69%', 0.72, 28, -13, 12, -96, -34, 0.55],
  ['81%', 1.1, 21, -18, -16, 84, 46, 0.8], ['92%', 0.82, 26, -7, 24, -58, -24, 0.6],
];
const notes = `<div class="hero__notes" aria-hidden="true">
${noteSpecs.map(([x, s, d, delay, r, spin, drift, o]) => `      <span class="note" style="--x:${x};--s:${s};--d:${d}s;--delay:${delay}s;--r:${r}deg;--spin:${spin}deg;--drift:${drift}px;--o:${o}"><svg viewBox="0 0 120 58"><use href="#note"/></svg></span>`).join('\n')}
    </div>`;

// The canonical address is written for joinecomsa.co.za, as on every page the
// Worker serves from public/esa/*.txt; on ecomsa.store it swaps the origin.
const page = ({route, title, description, nav, main, tail}) => `<!DOCTYPE html>
<html lang="en-ZA">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${description}">
<meta name="theme-color" content="#F3F5F6">
<title>${title} | Ecom SA</title>
<style>html{background:#F3F5F6}</style>
<link rel="canonical" href="https://joinecomsa.co.za/${route}/">
<link rel="icon" href="/favicon.png">
<meta name="facebook-domain-verification" content="0msmmw8u8vxii731odsezg77r9om7b">
<meta property="og:title" content="${title} | Ecom SA">
<meta property="og:image" content="https://joinecomsa.co.za/og.png">
<link rel="stylesheet" href="/esa/v2/esa.css">
<script src="/esa/v2/esa.js" defer></script>
<script src="/esa/track.js?v=20260927" defer></script>
<script src="https://members.joinecomsa.co.za/storefront-traffic.js?v=20260929" defer></script>
</head>
<body>
${sprite}
<a class="skip" href="#content">Skip to content</a>
${nav}
${main}
${tail}
</body>
</html>
`;

const write = (route, html) => writeFileSync(`public/esa/${route}.txt`, html);

// ---------------------------------------------------------------- /mastermind/
// The Mastermind page is a webinar funnel's front door: one live class, one
// date, one price, one action. Everything on it is a fact from the class
// itself. The countdown is the real time left to book; there are no seat
// counts, no invented deadlines and no "as seen on" claims.
//
// The funnel in order:
//   1. this page          who it is for, what the two hours cover, who teaches
//   2. /checkout/mastermind/   details and payment (the old app's form)
//   3. the payment status screen, with the class WhatsApp group link
// The three questions, the hosts' lines, the inclusions and the answers below
// are the owner's own wording, carried over from the page this replaces.
const SEAT = `Save my seat · R399`;
const mastermindFaq = [
  ['What does R399 include?', 'The 2-hour live session, live questions, the Brand Startup Checklist and access to the Ecom SA WhatsApp community. Paid The Unlock and store builds are separate.'],
  ['Is there a sales pitch?', 'There is an optional offer at the end. You do not have to buy it. The class and checklist are what your R399 pays for.'],
  ['What if I can’t attend?', 'There is no replay. Only book a Wednesday you can attend. The date and booking cutoff are shown above. Contact the team before booking if you need help choosing your date.'],
  ['How much money will I need afterwards?', 'More than the class price. Depending on your approach, budget for Shopify, a domain, stock or supplier costs, fulfilment and marketing. There is no verified all-in starter budget to promise here.'],
];
// The same four tiles wherever the countdown shows; v2/esa.js fills every copy.
const countdown = `<div class="count" role="timer" aria-label="Time until booking closes">
          <div><b data-days>—</b><span>Days</span></div>
          <div><b data-hours>—</b><span>Hours</span></div>
          <div><b data-minutes>—</b><span>Mins</span></div>
          <div><b data-seconds>—</b><span>Secs</span></div>
        </div>`;

write('mastermind', page({
  route: 'mastermind',
  title: 'Live Mastermind',
  description: 'Two live hours on e-commerce basics for South Africans. Ask your questions before you spend. R399 once off.',
  nav: header({links: [['What we cover', '#class'], ['Who teaches', '#hosts'], ['Questions', '#questions']], cta: BOOK, ctaLabel: 'Save my seat'}),
  main: `<main id="content" tabindex="-1">
  <!-- 1. The promise, and the seat -->
  <section class="hero hero--event" aria-labelledby="mm-title">
    ${notes}
    <div class="wrap event">
      <div class="event__copy">
        <p class="live live--plain"><span class="live__dot" aria-hidden="true"></span><span><strong>Live Mastermind</strong> · every Wednesday on Zoom</span></p>
        <h1 class="display" id="mm-title"><span>Ask everything.</span><span class="grad">Before you spend a rand.</span></h1>
        <p class="lead">Not sure what to sell, what it will cost or which step comes first? Join Joshua Burton live for two hours, ask the questions that are stopping you, and leave knowing what comes next.</p>
        <div class="actions">
          <a class="btn btn--primary" href="${BOOK}">${SEAT} ${icon('arrow-ur')}</a>
          <a class="btn btn--chrome" href="#class">See what we cover ${icon('arrow-d')}</a>
        </div>
        <ul class="signals">
          <li>${icon('check')}Beginners welcome</li>
          <li>${icon('check')}South African examples</li>
          <li>${icon('check')}Live, with your questions</li>
        </ul>
      </div>
      <aside class="ticket green" aria-label="Your seat in the next Mastermind" data-dock-hide>
        <div class="ticket__head"><p class="eyebrow">Your seat · live on Zoom</p><span class="ticket__mark" aria-hidden="true">ESA</span></div>
        <h2 class="ticket__date" data-session-long>Next Wednesday</h2>
        <p class="ticket__meta">19:00–21:00 SAST · 2 hours on Zoom</p>
        <div class="ticket__tear" aria-hidden="true"></div>
        <p class="ticket__price"><strong>R399</strong><span>Once off.<br>No subscription.</span></p>
        <p class="ticket__label">Bookings close in</p>
        ${countdown}
        <a class="btn btn--light btn--block" href="${BOOK}">${SEAT} ${icon('arrow-ur')}</a>
        <p class="fine">Booking closes <span data-cutoff-long>Tuesday at 22:00 SAST</span>. After the cutoff, bookings move to the following Wednesday. Live only; no replay.</p>
      </aside>
    </div>
  </section>

  <!-- 2. The three questions the class answers -->
  <section class="section" id="class" aria-labelledby="class-title">
    <div class="wrap">
      <div class="head head--center reveal">
        <p class="eyebrow">Sound like you?</p>
        <h2 class="title" id="class-title"><span>Three questions stop most people.</span><span>We answer them live.</span></h2>
        <p class="lead">A practical first step, not a store built for you.</p>
      </div>
      <ol class="grid-3">
        <li class="stepcard chrome reveal"><p class="eyebrow">Answered live · 01</p><h3>“What should I sell?”</h3><p>How to think about products, suppliers and whether there is room to make money.</p></li>
        <li class="stepcard chrome reveal"><p class="eyebrow">Answered live · 02</p><h3>“What will it cost?”</h3><p>The costs of a store, a customer and an order. Sales are not the same thing as profit.</p></li>
        <li class="stepcard chrome reveal"><p class="eyebrow">Answered live · 03</p><h3>“What do I do first?”</h3><p>A clear sequence, the Brand Startup Checklist and your questions, answered live.</p></li>
      </ol>
    </div>
  </section>

  <!-- 3. The two hours, and what the seat includes -->
  <section class="section section--tight" aria-labelledby="run-title">
    <div class="wrap">
      <div class="head reveal">
        <p class="eyebrow">Two hours, start to finish</p>
        <h2 class="title" id="run-title"><span>Leave knowing</span><span>what comes next.</span></h2>
      </div>
      <div class="split">
        <article class="journey chrome reveal">
          <p class="eyebrow">Wednesday, 19:00 to 21:00 SAST</p>
          <ol class="steps">
            <li><strong>19:00. We go live on Zoom</strong><span>Join from your phone or your laptop, and bring the question that is stopping you.</span></li>
            <li><strong>What to sell</strong><span>How to think about products, suppliers and whether there is room to make money.</span></li>
            <li><strong>What it will cost</strong><span>The costs of a store, a customer and an order. Sales are not the same thing as profit.</span></li>
            <li><strong>What to do first</strong><span>A clear sequence, and the Brand Startup Checklist to work from.</span></li>
            <li><strong>Your questions</strong><span>Your questions are part of the class. Ask Joshua, live.</span></li>
            <li><strong>21:00. An optional offer, then we close</strong><span>There is an optional offer at the end. You do not have to buy it. The class and checklist are what your R399 pays for.</span></li>
          </ol>
        </article>
        <aside class="includes green reveal" aria-label="What your seat includes" data-dock-hide>
          <p class="eyebrow">Your seat includes</p>
          <ul class="checks">
            <li>${icon('check')}The 2-hour live session</li>
            <li>${icon('check')}Live questions with Joshua</li>
            <li>${icon('check')}The Brand Startup Checklist</li>
            <li>${icon('check')}Access to the Ecom SA WhatsApp community</li>
          </ul>
          <p class="includes__price"><strong>R399</strong><span>Once off. No subscription.</span></p>
          <a class="btn btn--light btn--block" href="${BOOK}">${SEAT} ${icon('arrow-ur')}</a>
          <p class="fine">The Unlock and store builds are separate purchases. Live only; no replay.</p>
        </aside>
      </div>
    </div>
  </section>

  <!-- 4. Who teaches -->
  <section class="section" id="hosts" aria-labelledby="hosts-title">
    <div class="wrap">
      <div class="meet">
        <div class="meet__copy reveal">
          <p class="eyebrow">Who teaches</p>
          <h2 class="title" id="hosts-title"><span>Your questions are</span><span>part of the class.</span></h2>
          <article class="host chrome">
            <span class="host__pic"><img src="/esa/chrome/esa-joshua-portrait.webp" width="72" height="72" alt="Joshua Burton" loading="lazy"></span>
            <div><p class="eyebrow">AI and e-commerce execution</p><h3>Joshua Burton</h3><p>Using tools to get work done, then understanding the numbers behind it.</p></div>
          </article>
        </div>
        <div class="reveal">
          <button class="watch" type="button" data-video-open data-video-url="/esa/media/ecom-sa-intro-light.mp4" data-video-title="Meet Joshua" aria-label="Play Meet Joshua, the ESA introduction">
            <img src="/esa/chrome/esa-joshua-clean.webp" width="960" height="540" loading="lazy" alt="Meet Joshua">
            <span class="player__play">${icon('play')}</span>
          </button>
          <p class="caption">Meet Joshua first. The ESA introduction, 3:12.</p>
        </div>
      </div>
      <ul class="creds creds--3 reveal" aria-label="In numbers" data-community-counter>
        <li><strong class="num" data-student-count>93</strong><span>Students in our Discord community · <span data-community-status>Confirmed count</span></span></li>
        <li><strong class="num">R1.7m</strong><span>Community store sales, in 2 months</span></li>
        <li><strong class="num">R400k+</strong><span>Our own stores, in one month</span></li>
      </ul>
      <p class="fine creds__note">These are our community's and our own store results, not results of this class. Sales, not profit. Separate stores and periods. Individual results vary.</p>
    </div>
  </section>

  <!-- 5. What happens after booking -->
  <section class="section section--tight" aria-labelledby="after-title">
    <div class="wrap">
      <div class="head head--center reveal">
        <p class="eyebrow">No surprises</p>
        <h2 class="title" id="after-title"><span>What happens</span><span>after you save your seat.</span></h2>
      </div>
      <ol class="grid-4">
        <li class="stepcard chrome reveal"><p class="eyebrow">01</p><h3>Pay once</h3><p>R399 on Yoco's secure page. One payment, no subscription.</p></li>
        <li class="stepcard chrome reveal"><p class="eyebrow">02</p><h3>You're in</h3><p>Your payment is confirmed on screen, with the link to join your class WhatsApp group.</p></li>
        <li class="stepcard chrome reveal"><p class="eyebrow">03</p><h3>Get your details</h3><p>We send your Mastermind details before the class.</p></li>
        <li class="stepcard chrome reveal"><p class="eyebrow">04</p><h3>Wednesday, 19:00</h3><p>Join live on Zoom with your questions. There is no replay, so book a Wednesday you can attend.</p></li>
      </ol>
      <div class="aside reveal">
        <p>Booked after Tuesday 22:00 SAST? Your seat moves to the following Wednesday.</p>
        <p>Have a question already? <a class="link" href="${WHATSAPP}?text=Hi%20Ecom%20SA.%20My%20question%20for%20the%20Mastermind%20is%3A%20" target="_blank" rel="noopener noreferrer">Send it on WhatsApp ${icon('chat')}</a></p>
      </div>
    </div>
  </section>

  <!-- 6. Questions -->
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

  <!-- 7. The seat, once more, with the real time left -->
  <section class="section section--tight" data-dock-hide>
    <div class="wrap wrap--wide">
      <div class="closing green reveal">
        <p class="eyebrow">Two hours. Your questions. A clearer next step.</p>
        <h2 class="display"><span>A plan beats</span><span>another saved video.</span></h2>
        <p class="lead">Your next Mastermind is <strong data-session-long>next Wednesday</strong>. Bookings close in:</p>
        ${countdown}
        <div class="actions actions--center">
          <a class="btn btn--light" href="${BOOK}">${SEAT} ${icon('arrow-ur')}</a>
        </div>
      </div>
    </div>
  </section>
</main>`,
  tail: `${footer}\n${dock(BOOK, SEAT)}\n${videoDialog}`,
}));

// ---------------------------------------------------------------- /contact/
const plainNav = header({links: [['Packages', '/buy/'], ['Results', '/#esa-results-home'], ['Mastermind', '/mastermind/']], cta: '/buy/'});

write('contact', page({
  route: 'contact',
  title: 'Ask before you buy',
  description: 'Not sure whether to learn it yourself or get a store built? Ask before choosing a package.',
  nav: plainNav,
  main: `<main id="content" tabindex="-1">
  <section class="hero hero--page hero--contact" aria-labelledby="contact-title">
    ${notes}
    <div class="wrap">
      <div class="hero__copy">
        <p class="eyebrow">Ask before you buy</p>
        <h1 class="display" id="contact-title"><span>What is stopping you</span><span class="grad">from starting?</span></h1>
        <p class="lead">Not sure whether to learn it yourself or get a store built? Tell us what you have tried, where you are stuck and what help you need. Ask before choosing a package.</p>
        <div class="actions actions--center">
          <a class="btn btn--primary" href="${WHATSAPP}?text=Hi%20Ecom%20SA.%20Can%20you%20help%20me%20choose%20the%20right%20option%3F" target="_blank" rel="noopener noreferrer">Ask the team on WhatsApp ${icon('chat')}</a>
          <a class="btn btn--chrome" href="/buy/">See the packages ${icon('arrow-r')}</a>
        </div>
      </div>
    </div>
  </section>
</main>`,
  tail: footer,
}));

// ---------------------------------------------------------------- /terms/
// The terms are legal text, kept word for word in revamp/v2/terms-body.html.
// Only the page around them is designed here.
const terms = readFileSync('revamp/v2/terms-body.html', 'utf8').replace(/<!--[\s\S]*?-->\s*/, '').trim();
if (!terms.startsWith('<h2>') || !terms.includes('No refunds, except where required by law.')) throw new Error('The purchase terms source is missing or incomplete');

write('terms', page({
  route: 'terms',
  title: 'Purchase terms',
  description: 'Purchase terms for the Mastermind, The Unlock, store builds and related services.',
  nav: plainNav,
  main: `<main id="content" tabindex="-1">
  <article class="wrap prose">
    <p class="eyebrow">Purchase terms · 10 September 2026</p>
    <h1 class="title">Know what you’re buying.</h1>
    ${terms.split('\n').join('\n    ')}
    <p class="prose__action"><a class="btn btn--chrome" href="/contact/">Contact Ecom SA ${icon('arrow-r')}</a></p>
  </article>
</main>`,
  tail: footer,
}));

// ---------------------------------------------------------------- /checkout/mastermind/
// The form is the old app's, kept in revamp/v2/checkout-mastermind-main.html.
// The header and footer are the ones revamp/build-chrome-purchase.mjs gives the
// other checkouts, so chrome/purchase.css styles them with no extra rules.
const purchaseIcons = JSON.parse(readFileSync('revamp/chrome/purchase-icons.json', 'utf8'));
const checkoutMain = readFileSync('revamp/v2/checkout-mastermind-main.html', 'utf8').replace(/<!--[\s\S]*?-->\s*/, '').trim();
for (const hook of ['id="payment-name"', 'id="payment-email"', 'id="payment-whatsapp"', 'id="purchase-consent"', 'id="payment-message"', 'id="simulate-checkout"', 'data-yoco-product="mastermind"', 'data-session-long', 'data-cutoff-long']) {
  if (!checkoutMain.includes(hook)) throw new Error(`The Mastermind checkout lost its ${hook} hook`);
}
write('checkout-mastermind', `<!DOCTYPE html>
<html lang="en-ZA">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="Book your seat in the next live Mastermind. R399 once off.">
<meta name="theme-color" content="#F3F5F6">
<title>Book your Mastermind | Ecom SA</title>
<style>html{background:#F3F5F6}</style>
<link rel="canonical" href="https://joinecomsa.co.za/checkout/mastermind/">
<link rel="icon" href="/favicon.png">
<meta name="facebook-domain-verification" content="0msmmw8u8vxii731odsezg77r9om7b">
<meta property="og:image" content="https://joinecomsa.co.za/og.png">
<meta name="robots" content="noindex,nofollow">
<link rel="stylesheet" href="/esa/chrome/purchase.css">
<link rel="stylesheet" href="/esa/v2/checkout-legacy.css">
<script src="/esa/track.js?v=20260927" defer></script>
<script src="https://members.joinecomsa.co.za/storefront-traffic.js?v=20260929" defer></script>
</head>
<body class="esa-purchase">
<a class="skip" href="#content">Skip to content</a>
<header class="purchase-header"><a class="purchase-brand" href="/" aria-label="Ecom SA home">ECOM<span>SA</span>${purchaseIcons.arrow}</a><nav aria-label="Main navigation"><a href="/mastermind/">The Mastermind</a><a href="${WHATSAPP}">Talk to us</a><a class="purchase-login" href="https://members.joinecomsa.co.za/">Member login ${purchaseIcons.arrow}</a></nav></header>
<ol class="funnel-steps" aria-label="Booking steps"><li class="is-done"><a href="/mastermind/">Your class</a></li><li aria-current="step">Your details</li><li>You're in</li></ol>
${checkoutMain}
<footer class="purchase-footer"><span>ECOM SA &middot; Built for South African business.</span><nav aria-label="Footer"><a href="/terms/">Terms &amp; costs</a><a href="/refund-policy/">Refund policy</a><a href="${WHATSAPP}">Need help?</a></nav></footer>
<div id="mobile-action" class="mobile-action"></div><script src="/esa/app.js?v=20260924-express"></script>
</body>
</html>
`);

console.log('Built the v2 mastermind, contact and terms pages, and the Mastermind checkout.');
