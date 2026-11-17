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
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {dirname} from 'node:path';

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
        <a href="/webinar/">Free webinar</a>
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
<script src="/esa/track.js?v=20261117" defer></script>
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
        <p class="ticket__price"><strong data-tier-price="mastermind">R399</strong><span>Once off.<br>No subscription.</span></p>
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
const plainNav = header({links: [['Packages', '/buy/'], ['Results', '/#esa-results-home'], ['Mastermind', '/mastermind/'], ['Free webinar', '/webinar/']], cta: '/buy/'});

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

// ---------------------------------------------------------------- /booked/
// The Mastermind's confirmation page: the last step of the funnel. Yoco sends a
// buyer back to the home page with the order in the hash; the home page sends
// them here. v2/booked.js asks the payment API what happened to the order and
// shows one of the blocks below (data-when). Nothing here says "paid" until
// the API does. Every line is a fact the site already states: the class runs
// Wednesday 19:00 to 21:00 SAST on Zoom, details are sent before the class,
// there is no replay, and bookings after Tuesday 22:00 move to a later date.
const bookedHeader = `<header class="nav" data-nav>
  <div class="wrap">
    <div class="nav__bar">
      ${logo}
      <div class="nav__end">
        <a class="nav__login" href="https://members.joinecomsa.co.za/">Member login</a>
        <a class="btn btn--chrome btn--sm" href="${WHATSAPP}" target="_blank" rel="noopener noreferrer">Questions? ${icon('chat')}</a>
      </div>
    </div>
  </div>
</header>`;
const QUESTION = `${WHATSAPP}?text=${encodeURIComponent("Hi Josh, I've booked the Mastermind. My question for Wednesday is: ")}`;
const reference = `<p class="booked__ref">Payment reference <code data-booked-ref>…</code></p>`;

write('booked', page({
  route: 'booked',
  title: "You're in",
  description: 'Your Mastermind booking.',
  nav: bookedHeader,
  main: `<main id="content" tabindex="-1" data-booked data-state="checking">
  <ol class="funnel-steps" aria-label="Booking steps"><li class="is-done"><a href="/mastermind/">Your class</a></li><li class="is-done">Your details</li><li aria-current="step">You're in</li></ol>

  <section class="hero hero--event hero--booked" aria-live="polite">
    ${notes}
    <div class="wrap">

      <!-- The payment has not been confirmed yet -->
      <div class="booked__state booked__state--center" data-when="checking">
        <span class="booked__pulse" aria-hidden="true"></span>
        <p class="eyebrow">One moment</p>
        <h1 class="display"><span>Confirming</span><span class="grad">your seat.</span></h1>
        <p class="lead">We're checking your payment with Yoco. This usually takes a few seconds.</p>
        ${reference}
      </div>

      <!-- Paid: booked for the Wednesday on the order -->
      <div class="event" data-when="paid review" hidden>
        <div class="event__copy">
          <p class="live live--plain"><span class="live__dot" aria-hidden="true"></span><span><strong>You're in</strong> · payment confirmed</span></p>
          <div data-when="paid" hidden>
            <h1 class="display"><span>Your seat is saved.</span><span class="grad">See you on Wednesday.</span></h1>
            <p class="lead">Your Mastermind is <strong data-booked-date>on Wednesday</strong>, 19:00 to 21:00 SAST, live on Zoom. Bring the question that is stopping you.</p>
          </div>
          <div data-when="review" hidden>
            <h1 class="display"><span>You're paid up.</span><span class="grad">We'll confirm your date.</span></h1>
            <p class="lead">Your payment came in after Tuesday's 22:00 booking cutoff, so the team will confirm which Wednesday your seat is for. Message us on WhatsApp with your reference to sort it out sooner.</p>
          </div>
          <div class="actions">
            <a class="btn btn--primary" data-booked-whatsapp href="${WHATSAPP}" target="_blank" rel="noopener noreferrer" hidden>Join the class WhatsApp group ${icon('chat')}</a>
            <a class="btn btn--chrome" data-booked-google href="https://calendar.google.com/" target="_blank" rel="noopener noreferrer" data-when="paid" hidden>Add to Google Calendar ${icon('arrow-ur')}</a>
            <a class="btn btn--chrome" data-booked-wa-ref href="${WHATSAPP}" target="_blank" rel="noopener noreferrer" data-when="review" hidden>Message us your reference ${icon('chat')}</a>
          </div>
          <p class="fine" data-booked-test hidden>Test payment: this was not a live booking.</p>
        </div>
        <aside class="ticket green" aria-label="Your seat">
          <div class="ticket__head"><p class="eyebrow">Your seat · live on Zoom</p><span class="ticket__mark" aria-hidden="true">ESA</span></div>
          <h2 class="ticket__date" data-booked-date>Your Wednesday</h2>
          <p class="ticket__meta">19:00–21:00 SAST · 2 hours on Zoom</p>
          <div class="ticket__tear" aria-hidden="true"></div>
          <p class="ticket__price"><strong data-booked-amount>R399</strong><span>Paid once.<br>No subscription.</span></p>
          <p class="ticket__label">Payment reference</p>
          <p class="ticket__ref"><code data-booked-ref>…</code></p>
          <p class="fine">Keep this reference. It is how the team finds your booking.</p>
        </aside>
      </div>

      <!-- Cancelled, failed, or not confirmed -->
      <div class="booked__state booked__state--center" data-when="unpaid" hidden>
        <p class="eyebrow">Not booked yet</p>
        <h1 class="display"><span>Your seat isn't</span><span class="grad">booked yet.</span></h1>
        <p class="lead">We haven't received a payment for this booking. If you cancelled or the payment didn't go through, nothing was booked.</p>
        <div class="actions actions--center">
          <a class="btn btn--primary" data-booked-retry-link href="/checkout/mastermind/">Try again · R399 ${icon('arrow-ur')}</a>
          <button class="btn btn--chrome" type="button" data-booked-retry>Check again</button>
        </div>
        <p class="fine">Paid already? <a data-booked-wa-ref href="${WHATSAPP}" target="_blank" rel="noopener noreferrer">Send us your reference on WhatsApp</a> and we'll check it.</p>
        ${reference}
      </div>

      <!-- This browser cannot be matched to the order, or the check failed -->
      <div class="booked__state booked__state--center" data-when="unknown" hidden>
        <p class="eyebrow">Your booking</p>
        <h1 class="display"><span>We can't confirm</span><span class="grad">this booking here.</span></h1>
        <p class="lead">A payment can only be checked on the device and browser you booked with. Open this page there, or send us your reference on WhatsApp and we'll confirm your seat.</p>
        <div class="actions actions--center">
          <a class="btn btn--primary" data-booked-wa-ref href="${WHATSAPP}" target="_blank" rel="noopener noreferrer">Send us your reference ${icon('chat')}</a>
          <button class="btn btn--chrome" type="button" data-booked-retry>Check again</button>
        </div>
        ${reference}
      </div>

      <!-- Any other paid order: Yoco took community payments before Stitch did -->
      <div class="booked__state booked__state--center" data-when="other" hidden>
        <p class="live live--plain"><span class="live__dot" aria-hidden="true"></span><span><strong>Payment confirmed</strong></span></p>
        <h1 class="display"><span>You're in.</span><span class="grad">Welcome to Ecom SA.</span></h1>
        <p class="lead">Your payment of <strong data-booked-amount>your order</strong> is confirmed. Sign in to the members area with the email you paid with.</p>
        <div class="actions actions--center">
          <a class="btn btn--primary" href="https://members.joinecomsa.co.za/">Go to the members area ${icon('arrow-ur')}</a>
          <a class="btn btn--chrome" data-booked-access-whatsapp href="${WHATSAPP}" target="_blank" rel="noopener noreferrer" hidden>Join WhatsApp ${icon('chat')}</a>
          <a class="btn btn--chrome" data-booked-access-discord href="https://discord.gg/" target="_blank" rel="noopener noreferrer" hidden>Join Discord ${icon('arrow-ur')}</a>
        </div>
        <p class="fine" data-booked-test hidden>Test payment: this was not a live purchase.</p>
        <p class="fine">Anything missing? <a data-booked-wa-ref href="${WHATSAPP}" target="_blank" rel="noopener noreferrer">Send us your reference on WhatsApp</a>.</p>
        ${reference}
      </div>
    </div>
  </section>

  <!-- Before Wednesday: what to do now that the seat is saved -->
  <section class="section section--tight" data-when="paid review" hidden aria-labelledby="next-title">
    <div class="wrap">
      <div class="head head--center">
        <p class="eyebrow">Before Wednesday</p>
        <h2 class="title" id="next-title"><span>Three things to do</span><span>while you wait.</span></h2>
      </div>
      <ol class="grid-3">
        <li class="stepcard chrome">
          <p class="eyebrow">01</p><h3>Join the group</h3>
          <p data-booked-no-group hidden>We send your Mastermind details before the class.</p>
          <p data-booked-whatsapp hidden>Session updates and your Mastermind details go to the class WhatsApp group.</p>
          <a class="link" data-booked-whatsapp href="${WHATSAPP}" target="_blank" rel="noopener noreferrer" hidden>Join the WhatsApp group ${icon('arrow-ur')}</a>
        </li>
        <li class="stepcard chrome">
          <p class="eyebrow">02</p><h3>Save the date</h3>
          <p>There is no replay, so put the two hours in your calendar now.</p>
          <p class="booked__links"><a class="link" data-booked-google href="https://calendar.google.com/" target="_blank" rel="noopener noreferrer">Google Calendar ${icon('arrow-ur')}</a><a class="link" data-booked-ics href="#" download="ecom-sa-mastermind.ics">Apple or Outlook ${icon('arrow-d')}</a></p>
        </li>
        <li class="stepcard chrome">
          <p class="eyebrow">03</p><h3>Bring your question</h3>
          <p>Your questions are part of the class. Send yours now, so it's ready for Wednesday.</p>
          <a class="link" href="${QUESTION}" target="_blank" rel="noopener noreferrer">Send my question ${icon('chat')}</a>
        </li>
      </ol>
      <div class="meet booked__meet">
        <div class="meet__copy">
          <p class="eyebrow">While you wait</p>
          <h2 class="title"><span>Meet Joshua first.</span></h2>
          <p class="lead">Three minutes on who he is, what Ecom SA does and how he works.</p>
        </div>
        <div>
          <button class="watch" type="button" data-video-open data-video-url="/esa/media/ecom-sa-intro-light.mp4" data-video-title="Meet Joshua" aria-label="Play Meet Joshua, the ESA introduction">
            <img src="/esa/chrome/esa-joshua-clean.webp" width="960" height="540" loading="lazy" alt="Meet Joshua">
            <span class="player__play">${icon('play')}</span>
          </button>
          <p class="caption">Meet Joshua. The ESA introduction, 3:12.</p>
        </div>
      </div>
    </div>
  </section>
</main>`,
  tail: `${footer}\n${videoDialog.replace('/esa/media/ecommerce-south-africa.mp4', '/esa/media/ecom-sa-intro-light.mp4')}\n<script src="/esa/v2/booked.js" defer></script>`,
}).replace('<meta name="description" content="Your Mastermind booking.">', '<meta name="description" content="Your Mastermind booking."><meta name="robots" content="noindex,nofollow">'));

// ---------------------------------------------------------------- /webinar/ and /growth-privacy/
// The free Tuesday webinar and the privacy notice for its sign-up, served on
// joinecomsa.co.za (ecomsa.store sends both there). They used to be built by
// revamp/build-growth-pages.mjs in the earlier design.
//
// The webinar page follows the sign-up page in the owner's webinar playbook.
// It has one job, getting a seat booked, so it has no site navigation and no
// WhatsApp button or number anywhere (people message instead of booking).
// Top to bottom: the date, a real countdown and the title; one example photo
// under the title (no income figures, no lifestyle shots); what they will see
// and the honest line that ESA's offers are shown at the end; step 1 (name,
// email, country and WhatsApp number); step 2 (about a minute of taps; the
// seat is booked only when they are answered); then a paper ticket with the
// seat number the server counts. Below: what the two hours cover, the offers
// shown at the end, a short FAQ and the countdown once more. On a phone a bar
// with the seat button shows while the form is off screen.
//
// Kept word for word from the page it replaces where it states a fact: every
// Tuesday 19:00 to 21:00 SAST, free with no purchase required, the team sends
// the joining details before the session, a buddy books their own seat, no
// automatic WhatsApp group, and both consent lines. Not taken from the
// playbook: replays shown as live, timed discounts, and a "how many booked the
// last one" line (no such figure is published; add it only from real counts).
const PRICES = JSON.parse(readFileSync('revamp/prices.json', 'utf8'));
const rand = cents => `R${Math.round(cents / 100).toLocaleString('en-US')}`;
const UNLOCK = rand(PRICES.community);
const BOOK_SEAT = 'Book my free seat';

const webinarCount = `<div class="count" role="timer" aria-label="Time until the webinar starts">
          <div><b data-wd>—</b><span>Days</span></div>
          <div><b data-wh>—</b><span>Hours</span></div>
          <div><b data-wm>—</b><span>Mins</span></div>
          <div><b data-ws>—</b><span>Secs</span></div>
        </div>`;

// The playbook's tap questions, asked about selling online instead of posting
// on social media. Each "note" is the label the answer is saved under in the
// lead's notes, which the members dashboard shows. "multi" questions take
// several answers. The start question shows only to someone open to paying.
const QUESTIONS = [
  {name: 'selling', note: 'Selling online', legend: 'Are you selling online yet?', options: [['regular', 'Yes, regularly'], ['some', 'A few sales'], ['not-yet', 'Not yet']]},
  {name: 'store', note: 'Online store', legend: 'Do you have an online store?', options: [['live', "Yes, it's live"], ['building', "I'm building one"], ['none', 'Not yet']]},
  {name: 'doing', note: 'Doing now', legend: 'What are you doing right now?', multi: true, options: [['full-time', 'Full-time job'], ['part-time', 'Part-time job'], ['business', 'Own business'], ['freelance', 'Freelancing'], ['studying', 'Studying'], ['not-working', 'Not working']]},
  {name: 'work', note: 'How they feel about their work', legend: 'How do you feel about your work right now?', options: [['love', 'I love it'], ['fine', "It's fine"], ['own', 'I want something of my own'], ['none', "I don't have a job"]]},
  {name: 'sell', note: 'Sells or wants to sell', legend: 'What do you sell, or want to sell?', multi: true, options: [['fashion', 'Clothing &amp; fashion'], ['beauty', 'Beauty &amp; skincare'], ['home', 'Home &amp; kitchen'], ['health', 'Health &amp; fitness'], ['kids', 'Kids &amp; baby'], ['pets', 'Pets'], ['tech', 'Tech &amp; gadgets'], ['unsure', 'Not sure yet'], ['other', 'Something else']]},
  {name: 'where', note: 'Sells on', legend: 'Where do you sell now?', multi: true, options: [['website', 'My own website'], ['takealot', 'Takealot'], ['social', 'Instagram or Facebook'], ['whatsapp', 'WhatsApp'], ['in-person', 'Markets or a shop'], ['nowhere', 'Nowhere yet']]},
  {name: 'now', note: 'Online sales a month now', legend: 'What do your online sales come to in a month?', options: [['nothing', 'Nothing yet'], ['under-5k', 'Under R5k'], ['5-20k', 'R5k–R20k'], ['20k-plus', 'Over R20k']]},
  {name: 'goal', note: 'Monthly sales goal', legend: 'What monthly sales are you aiming for?', options: [['5k', 'R5k'], ['10-20k', 'R10k–R20k'], ['20-50k', 'R20k–R50k'], ['50k-plus', 'R50k+'], ['full-time', 'Enough to do it full-time']]},
  {name: 'age', note: 'Age', legend: 'How old are you?', options: [['under-18', 'Under 18'], ['18-24', '18–24'], ['25-34', '25–34'], ['35-44', '35–44'], ['45-plus', '45+']]},
  {name: 'open', note: 'Open to paying for help', legend: 'Are you open to paying for a course or coaching to learn this faster?', options: [['yes', 'Yes'], ['maybe', 'Maybe'], ['no', 'No']]},
  {name: 'start', note: 'Would start', legend: 'When would you want to start?', options: [['today', 'Today'], ['tomorrow', 'Tomorrow'], ['week', 'Next week']], extra: ' data-start-when hidden'},
  {name: 'pay', note: `Would pay ${UNLOCK} for The Unlock`, legend: `Would you pay ${UNLOCK} for The Unlock: step-by-step lessons, store tools and support while you build your store?`, options: [['yes', 'Yes'], ['maybe', 'Maybe'], ['no', 'No']]},
];
const question = ({name, note, legend, options, multi = false, extra = ''}) => `<fieldset class="choices" data-question="${name}" data-note="${note}"${extra}><legend>${legend}${multi ? ' <span class="optional">Pick all that apply.</span>' : ''}</legend><div>${options.map(([value, label]) => `<label class="choice"><input type="${multi ? 'checkbox' : 'radio'}" name="${name}" value="${value}"><span>${label}</span></label>`).join('')}</div></fieldset>`;

// The country sets the dialling code in front of the WhatsApp number.
const COUNTRIES = [['ZA', 'South Africa', '27'], ['BW', 'Botswana', '267'], ['SZ', 'Eswatini', '268'], ['LS', 'Lesotho', '266'], ['NA', 'Namibia', '264'], ['ZW', 'Zimbabwe', '263'], ['MZ', 'Mozambique', '258'], ['ZM', 'Zambia', '260'], ['KE', 'Kenya', '254'], ['NG', 'Nigeria', '234'], ['GH', 'Ghana', '233'], ['GB', 'United Kingdom', '44'], ['US', 'United States', '1'], ['AU', 'Australia', '61'], ['', 'Somewhere else', '']];
const countryOptions = COUNTRIES.map(([code, name, dial]) => `<option value="${code}" data-name="${name}" data-dial="${dial}">${dial ? `${name} (+${dial})` : name}</option>`).join('');

// One job: the page's header has the name and the seat button, nothing else.
const focusHeader = `<header class="nav nav--focus" data-nav>
  <div class="wrap">
    <div class="nav__bar">
      <span class="logo">ECOM<b>SA</b></span>
      <div class="nav__end"><a class="btn btn--primary btn--sm nav__cta" href="#register" data-seat-cta><span>${BOOK_SEAT}</span></a></div>
    </div>
  </div>
</header>`;
// The footer keeps the legal links and the disclaimer, without the WhatsApp link.
const focusFooter = `<footer class="footer" data-dock-hide>
  <div class="wrap">
    <div class="footer__top">
      <div>
        <span class="logo">ECOM<b>SA</b></span>
        <p>South African e-commerce education &amp; support.</p>
      </div>
      <nav class="footer__links" aria-label="Footer">
        <a href="/growth-privacy/">Privacy</a>
        <a href="/terms/">Terms &amp; costs</a>
        <a href="/refund-policy/">Refund policy</a>
      </nav>
    </div>
    <p class="footer__legal">Prices in ZAR. Your business, your decisions. Results are not guaranteed.</p>
  </div>
</footer>`;
// On a phone: the seat button, while the form is off screen.
const seatDock = `<div class="dock" data-dock>
  <a class="btn btn--primary" href="#register" data-seat-cta><span>${BOOK_SEAT}</span> ${icon('arrow-r')}</a>
</div>`;

const webinarHtml = page({
  route: 'webinar',
  title: 'Free live webinar',
  description: "See how an online store comes together. ESA's free live webinar, every Tuesday, 19:00 to 21:00 SAST.",
  nav: focusHeader,
  main: `<main id="content" tabindex="-1">
  <!-- 1. The date, a real countdown, the title, one example, and the form -->
  <section class="hero hero--event hero--webinar" aria-labelledby="webinar-title">
    ${notes}
    <div class="wrap webinar-hero">
      <div class="event__copy">
        <p class="live live--plain"><span class="live__dot" aria-hidden="true"></span><span><strong>Free live webinar</strong> · every Tuesday, 19:00 SAST</span></p>
        <h1 class="display" id="webinar-title"><span>See how a store</span><span class="grad">comes together.</span></h1>
        <div class="when green">
          <p><strong data-webinar-long>Next Tuesday</strong><span>19:00–21:00 SAST · live online · free</span></p>
          ${webinarCount}
        </div>
        <figure class="example">
          <img src="/esa/chrome/esa-webinar-parcels.webp" width="1600" height="800" fetchpriority="high" alt="Courier bags packed with orders, stacked on a desk">
          <figcaption>Orders packed for the courier: the kind of store the webinar shows you how to build. Results vary.</figcaption>
        </figure>
        <p class="lead">Two live hours: how a Shopify store is built, what it costs beyond the website, and what to do first. Bring your questions. Bring a buddy.</p>
        <p class="fine">Free. At the end we show ESA's offers, with no obligation to buy.</p>
      </div>

      <!-- 2. Book: details, about a minute of taps, then a ticket -->
      <div class="register__card chrome" id="register" data-dock-hide>
        <form data-webinar-form novalidate>
          <ol class="form-steps" aria-label="Booking steps"><li data-step-dot="1" aria-current="step">Your details</li><li data-step-dot="2">Quick questions</li></ol>
          <fieldset data-step="1">
            <h2 class="register__title" tabindex="-1">Book your free seat</h2>
            <div class="pair">
              <label>First name<input name="firstName" autocomplete="given-name" maxlength="60" required></label>
              <label>Surname<input name="surname" autocomplete="family-name" maxlength="60" required></label>
            </div>
            <label>Email<input name="email" type="email" autocomplete="email" maxlength="254" required></label>
            <label>Country<select name="country" autocomplete="country">${countryOptions}</select></label>
            <label>WhatsApp number<span class="tel"><span class="tel__code" data-dial-code aria-hidden="true">+27</span><input name="phone" type="tel" autocomplete="tel-national" inputmode="tel" placeholder="82 123 4567" maxlength="24" required></span></label>
            <label class="honey" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
            <label class="purchase-consent"><input name="contactConsent" type="checkbox" required><span>ESA may email or WhatsApp me the webinar joining details and reminders. <a href="/growth-privacy/">Privacy details</a>.</span></label>
            <label class="consent-optional"><input name="marketingConsent" type="checkbox"><span>Also send me ESA tips, future events and offers. Optional; I can opt out at any time.</span></label>
            <button class="btn btn--primary btn--block" type="button" data-next>Next: quick questions ${icon('arrow-r')}</button>
          </fieldset>
          <fieldset data-step="2" hidden>
            <h2 class="register__title" tabindex="-1">Quick questions</h2>
            <p class="fine">About a minute of taps. Your seat is booked when you finish.</p>
            ${QUESTIONS.map(question).join('\n            ')}
            <label><span>In your own words <span class="optional">(optional)</span></span><textarea name="words" rows="3" maxlength="600" placeholder="What is stopping you right now?"></textarea></label>
            <label><span>Your Instagram or TikTok <span class="optional">(optional)</span></span><input name="handle" maxlength="60" autocomplete="off" placeholder="@yourname"></label>
            <button class="btn btn--primary btn--block" type="submit" data-save>Book my seat ${icon('arrow-r')}</button>
            <p class="form-actions"><button class="link" type="button" data-back>Back</button></p>
          </fieldset>
          <p class="form-message" data-form-message role="status" aria-live="polite"></p>
          <p class="fine">No charge. No purchase required. Joining details will be sent by the ESA team before the session.</p>
        </form>
        <div class="webinar-ticket green" data-webinar-ticket tabindex="-1" hidden>
          <div class="ticket__head"><p class="eyebrow">Your free seat · live online</p><span class="ticket__mark" aria-hidden="true">ESA</span></div>
          <p class="seat" data-ticket-seat-row hidden><span aria-hidden="true">Seat</span><b data-ticket-seat aria-hidden="true">000</b><span class="sr-only" data-ticket-seat-text></span></p>
          <h2 class="ticket__date" data-ticket-name>You're booked.</h2>
          <p class="ticket__meta"><strong data-ticket-date>Tuesday</strong><br>19:00–21:00 SAST · live online</p>
          <div class="ticket__tear" aria-hidden="true"></div>
          <p>We'll send the joining details and reminders by email or WhatsApp before the session.</p>
          <p class="booked__links"><a class="btn btn--light" data-ticket-google href="https://calendar.google.com/" target="_blank" rel="noopener noreferrer">Google Calendar ${icon('arrow-ur')}</a><a class="btn btn--glass" data-ticket-ics href="#" download="ecom-sa-webinar.ics">Apple or Outlook ${icon('arrow-d')}</a></p>
          <p class="fine">Bringing a buddy? Send them this page so they can book their own seat.</p>
        </div>
        <div class="after-book" data-after-book hidden>
          <button class="watch" type="button" data-video-open data-video-url="/esa/media/ecom-sa-intro-light.mp4" data-video-title="Meet Joshua" aria-label="Play Meet Joshua, the ESA introduction">
            <img src="/esa/chrome/esa-joshua-clean.webp" width="960" height="540" loading="lazy" alt="Meet Joshua">
            <span class="player__play">${icon('play')}</span>
          </button>
          <p class="caption">While you wait: three minutes with Joshua Burton on what Ecom SA does and how we work.</p>
        </div>
      </div>
    </div>
  </section>

  <!-- 3. What the two hours cover -->
  <section class="section" id="see" aria-labelledby="see-title">
    <div class="wrap">
      <div class="head head--center reveal">
        <p class="eyebrow">Two live hours</p>
        <h2 class="title" id="see-title"><span>Real examples.</span><span>Better questions.</span></h2>
        <p class="lead">Bring a buddy: ask them to book their own seat, so they get the joining details too.</p>
      </div>
      <ol class="grid-4">
        <li class="stepcard chrome reveal"><p class="eyebrow">01</p><h3>How a store is built</h3><p>See how a Shopify store is built: pages, products, payments and delivery.</p></li>
        <li class="stepcard chrome reveal"><p class="eyebrow">02</p><h3>The real costs</h3><p>Understand the costs beyond the website. Sales are not the same thing as profit.</p></li>
        <li class="stepcard chrome reveal"><p class="eyebrow">03</p><h3>Results, in context</h3><p>Discuss member-shared results in context: what they show, and what they don't.</p></li>
        <li class="stepcard chrome reveal"><p class="eyebrow">04</p><h3>Your next step</h3><p>Ask about your business and your next step, live.</p></li>
      </ol>
    </div>
  </section>

  <!-- 4. What we show at the end, said up front -->
  <section class="section section--tight" aria-labelledby="end-title">
    <div class="wrap">
      <div class="head head--center reveal">
        <p class="eyebrow">Said up front</p>
        <h2 class="title" id="end-title"><span>What we show you</span><span>at the end.</span></h2>
        <p class="lead">The webinar is free. At the end we show ESA's two ways in, with no obligation to buy.</p>
      </div>
      <div class="grid-2 offers-end">
        <article class="stepcard chrome reveal"><p class="eyebrow">Build it with us</p><h3>The Unlock</h3><p>Lessons, store tools, and Discord and WhatsApp for when you are stuck.</p><p class="offers-end__price"><strong data-tier-price="community">${UNLOCK}</strong> once off</p><a class="link" href="https://ecomsa.store/checkout/community/" data-carry-tags>See The Unlock ${icon('arrow-r')}</a></article>
        <article class="stepcard chrome reveal"><p class="eyebrow">We build it for you</p><h3>We Build It</h3><p>Your Shopify store built from your brief, then three months of mentorship.</p><p class="offers-end__price"><strong data-tier-price="store">${rand(PRICES.store)}</strong> once off</p><a class="link" href="https://ecomsa.store/done-for-you" data-carry-tags>See We Build It ${icon('arrow-r')}</a></article>
      </div>
    </div>
  </section>

  <!-- 5. Questions -->
  <section class="section" id="questions" aria-labelledby="webinar-faq-title">
    <div class="wrap faq">
      <div class="faq__head reveal">
        <p class="eyebrow">Good to know</p>
        <h2 class="title" id="webinar-faq-title"><span>A few answers</span><span>before Tuesday.</span></h2>
      </div>
      <div class="reveal">
        ${[
          ['Is it really free?', "Yes. No charge and no purchase required. At the end we show ESA's offers, with no obligation to buy."],
          ['When and where is it?', 'Every Tuesday, 19:00 to 21:00 South African time, online. The ESA team sends the joining details before the session.'],
          ['Do I need a store already?', 'No. We show how a store comes together from the start, and you can ask about yours if you have one.'],
          ['Can I bring someone?', 'Yes. Bring a buddy; ask them to register too, so they get their own joining details.'],
          ['Will I be added to a WhatsApp group?', 'No. Webinar registrations do not add you automatically to a WhatsApp group.'],
        ].map(([q, a]) => `<details class="qa"><summary>${q} <span class="qa__icon">${icon('plus')}</span></summary><p>${a}</p></details>`).join('\n        ')}
      </div>
    </div>
  </section>

  <!-- 6. The seat, once more -->
  <section class="section section--tight" data-dock-hide>
    <div class="wrap wrap--wide">
      <div class="closing green reveal">
        <p class="eyebrow">Bring your questions. Bring a buddy.</p>
        <h2 class="display"><span>See it built,</span><span>then decide.</span></h2>
        <p class="lead">The next webinar is <strong data-webinar-long>next Tuesday</strong> at 19:00 SAST. It starts in:</p>
        ${webinarCount}
        <div class="actions actions--center">
          <a class="btn btn--light" href="#register" data-seat-cta><span>${BOOK_SEAT}</span> ${icon('arrow-r')}</a>
        </div>
      </div>
    </div>
  </section>
</main>`,
  tail: `${focusFooter}\n${seatDock}\n${videoDialog.replace('/esa/media/ecommerce-south-africa.mp4', '/esa/media/ecom-sa-intro-light.mp4')}\n<script src="/esa/v2/webinar.js" defer></script>`,
});

// The privacy notice for the sign-up: legal text, word for word from the page it replaces.
const privacyHtml = page({
  route: 'growth-privacy',
  title: 'Enquiry privacy',
  description: 'How ESA uses the details you give when you register for the webinar or make an enquiry.',
  nav: header({links: [['Free webinar', '/webinar/'], ['Packages', 'https://ecomsa.store/buy/']], cta: '/webinar/#register', ctaLabel: 'Book my seat'}),
  main: `<main id="content" tabindex="-1">
  <article class="wrap prose">
    <p class="eyebrow">Enquiries &amp; webinar registration</p>
    <h1 class="title"><span>Your details.</span><span>Your choice.</span></h1>
    <p>ESA records your name, email, phone number and the details you submit so we can respond to your build enquiry or organise your webinar attendance.</p>
    <h2>What happens next</h2>
    <p>Webinar registrants receive joining details and event reminders. Build applicants receive follow-up about their request. These messages are handled by the ESA team; this form does not guarantee an immediate email or a booked consultation.</p>
    <h2>Optional marketing</h2>
    <p>Tips, future events and offers require the separate optional checkbox. You can withdraw that permission by replying STOP or contacting ESA. Declining marketing does not prevent you from registering or requesting a consultation.</p>
    <h2>Storage and measurement</h2>
    <p>Submitted information is stored with our hosting provider, Cloudflare. Campaign identifiers help us understand where enquiries come from. A daily hashed network identifier helps limit abusive submissions. We use Meta and TikTok advertising measurement and our existing website traffic analytics.</p>
    <h2>Contact</h2>
    <p>To request access, correction, deletion or withdrawal of consent, contact ESA on <a href="https://wa.me/27812705358">WhatsApp: 081 270 5358</a>. Webinar registrations do not add you automatically to a WhatsApp group.</p>
  </article>
</main>`,
  tail: footer,
});

for (const [html, files] of [[webinarHtml, ['public/esa/growth/webinar.html', 'public/webinar/index.html']], [privacyHtml, ['public/esa/growth/privacy.html', 'public/growth-privacy/index.html']]]) {
  for (const file of files) { mkdirSync(dirname(file), {recursive: true}); writeFileSync(file, html); }
}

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
<script src="/esa/track.js?v=20261117" defer></script>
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

console.log('Built the v2 mastermind, contact, terms, webinar and privacy pages, the Mastermind checkout and its confirmation page.');
