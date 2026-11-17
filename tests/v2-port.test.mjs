import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

// The v2 design, as it comes out of the build. These tests hold what must not
// drift: the pages that left the old single-page app, the Mastermind's date
// rule, the purchase terms shown word for word, the one page that still runs
// the old app's payment form, and the talk-first order on the bigger packages.
const read = path => readFileSync(path, 'utf8');
const text = html => html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();

test('mastermind, contact and terms are v2 pages that no longer load the old app', () => {
  for (const page of ['mastermind', 'contact', 'terms']) {
    const html = read(`public/esa/${page}.txt`);
    const style = html.match(/<link rel="stylesheet" href="(\/esa\/cached\/esa-[A-Z0-9]+\.css)">/);
    assert.ok(style, page);
    assert.ok(existsSync('public' + style[1].replace('/esa/cached/', '/esa/perf/')), style[1]);
    assert.match(html, /src="\/esa\/cached\/esa-[a-f0-9]+\.js" defer/, page);
    assert.doesNotMatch(html, /\/esa\/app\.js|\/esa\/cached\/app-|\/esa\/style\.css|storefront\.css|mobile\.css|data-esa-critical/, page);
    // Tracking and the canonical address are as on every page served from public/esa/.
    assert.match(html, /\/esa\/track\.js/, page);
    assert.match(html, /storefront-traffic\.js/, page);
    assert.ok(html.includes(`<link rel="canonical" href="https://joinecomsa.co.za/${page}/">`), page);
    assert.match(html, /<main id="content"/, page);
    // The copies build-fast-pages makes are the page itself, not the page plus the old stylesheet.
    for (const copy of [`public/${page}/index.html`, `public/esa/affordable/${page}.html`]) {
      assert.doesNotMatch(read(copy), /data-esa-critical|\/esa\/app\.js|\/esa\/cached\/app-/, copy);
    }
  }
});

test('the mastermind page is a webinar funnel built only from facts about the class', () => {
  const html = read('public/esa/mastermind.txt');
  const page = text(html);
  // One action, wherever the visitor is on the page: the nav, the hero, the seat ticket,
  // the inclusions card, the closing band and the join bar on a phone.
  assert.equal((html.match(/href="\/checkout\/mastermind\/"/g) || []).length, 6);
  assert.equal((html.match(/Save my seat · R399/g) || []).length, 5);
  // The order a stranger needs: the promise and the seat, the three questions, the two
  // hours, who teaches, what happens after booking, the questions, the seat again.
  const order = ['id="mm-title"', 'id="class"', 'id="run-title"', 'id="hosts"', 'id="after-title"', 'id="questions"', 'A plan beats'].map(mark => html.indexOf(mark));
  assert.ok(order.every(at => at >= 0), order.join(','));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  // The date and the countdown are filled by the page script, twice each: ticket and closing band.
  for (const hook of ['data-session-long', 'data-days', 'data-hours', 'data-minutes', 'data-seconds']) assert.equal((html.match(new RegExp(hook + '(?:="")?[ >]', 'g')) || []).length, 2, hook);
  assert.ok(html.includes('data-cutoff-long'));
  // The price is said plainly, with what it is and is not.
  assert.equal((page.match(/R399 Once off\. No subscription\./g) || []).length, 2);
  assert.match(page, /After the cutoff, bookings move to the following Wednesday\. Live only; no replay\./);
  assert.match(page, /The 2-hour live session Live questions with Joshua The Brand Startup Checklist Access to the Ecom SA WhatsApp community/);
  // The offer at the end of the class is disclosed before anyone books.
  assert.match(page, /There is an optional offer at the end\. You do not have to buy it\. The class and checklist are what your R399 pays for\./);
  // The only other rand figures are the community's and the team's own results, labelled as not from this class.
  assert.deepEqual([...new Set(page.match(/R\d[\d.,]*(?:m|k\+)?/g))].sort(), ['R1.7m', 'R399', 'R400k+']);
  assert.match(page, /These are our community's and our own store results, not results of this class\. Sales, not profit\./);
  // The live member count has the hooks the page script fills, and says which number it is.
  assert.match(html, /data-community-counter[^>]*>\s*<li><strong class="num" data-student-count(?:="")?>\d+<\/strong><span>Students in our Discord community · <span data-community-status(?:="")?>Confirmed count<\/span>/);
  // Urgency is the real booking cutoff only: no seat counts, no invented scarcity, nothing that plays by itself.
  assert.doesNotMatch(page, /seats? left|spots? left|only \d+|selling fast|almost full|last chance|limited seats|replay available/i);
  assert.doesNotMatch(html, /autoplay/);
  // What happens after booking is stated in the page's own steps.
  for (const step of ["R399 on Yoco's secure page. One payment, no subscription.", 'Your payment is confirmed on screen, with the link to join your class WhatsApp group.',
    'We send your Mastermind details before the class.', 'Booked after Tuesday 22:00 SAST? Your seat moves to the following Wednesday.']) assert.ok(page.includes(step), step);
});

test('the mastermind is taught by Joshua alone, on every page that describes it', () => {
  // The owner confirmed on 17 Nov 2026 that the class has one teacher. The time zone
  // Africa/Johannesburg is the only place that name may appear.
  const former = /Johannes(?!burg)|de Wet/;
  for (const file of ['public/esa/mastermind.txt', 'public/mastermind/index.html', 'public/esa/affordable/mastermind.html', 'public/esa/checkout-mastermind.txt',
    'public/mastermind/page.txt', 'public/esa/app.js', 'public/esa/chrome/home.txt', 'public/esa/terms.txt', 'revamp/build-v2-pages.mjs']) {
    assert.doesNotMatch(read(file), former, file);
  }
  const page = text(read('public/esa/mastermind.txt'));
  assert.match(page, /Join Joshua Burton live for two hours/);
  assert.match(page, /Who teaches Your questions are part of the class\. AI and e-commerce execution Joshua Burton/);
  assert.doesNotMatch(page, /Two people|two experts|the people teaching/i);
  // The film beside his name is his own introduction.
  assert.match(read('public/esa/mastermind.txt'), /data-video-url="\/esa\/media\/ecom-sa-intro-light\.mp4" data-video-title="Meet Joshua"/);
});

test('the mastermind date, cutoff and countdown follow the same rule as the old app', () => {
  // The old app's own rule, taken from its source: class on Wednesday, bookings close Tuesday 22:00 SAST.
  const rule = read('public/esa/app.js').match(/function scheduleAt\(now\)\{.*?return\{session,cutoff\};\}/);
  assert.ok(rule, 'scheduleAt');
  const scheduleAt = runInNewContext(`(${rule[0].replace('function scheduleAt', 'function')})`, {Date});
  const script = read('public/esa/v2/esa.js');
  const run = now => {
    const node = () => ({textContent: ''});
    const nodes = {'[data-session-long]': node(), '[data-cutoff-long]': node(), '[data-days]': node(), '[data-hours]': node(), '[data-minutes]': node(), '[data-seconds]': node()};
    class Clock extends Date {
      constructor(...args) { super(...(args.length ? args : [now])); }
      static now() { return now; }
    }
    runInNewContext(script, {
      Date: Clock, Intl,
      document: {documentElement: {classList: {add() {}}}, hidden: false, addEventListener() {}, querySelector: selector => nodes[selector] ?? null, querySelectorAll: selector => nodes[selector] ? [nodes[selector]] : []},
      window: {}, location: {search: ''}, URLSearchParams, setTimeout() {}, setInterval() {}, addEventListener() {}, scrollY: 0,
    });
    return nodes;
  };
  const sast = (date, time) => Date.parse(`${date}T${time}+02:00`);
  // Every half hour across two weeks, including the Tuesday 22:00 rollover.
  for (let now = sast('2026-11-16', '00:00:00'); now < sast('2026-11-30', '00:00:00'); now += 30 * 60 * 1000) {
    const expected = scheduleAt(now), shown = run(now);
    const session = new Intl.DateTimeFormat('en-ZA', {timeZone: 'Africa/Johannesburg', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'}).format(expected.session);
    const cutoff = new Intl.DateTimeFormat('en-ZA', {timeZone: 'Africa/Johannesburg', weekday: 'long', day: 'numeric', month: 'short'}).format(expected.cutoff) + ' at 22:00 SAST';
    assert.equal(shown['[data-session-long]'].textContent, session, new Date(now).toISOString());
    assert.equal(shown['[data-cutoff-long]'].textContent, cutoff, new Date(now).toISOString());
    const seconds = Math.max(0, Math.floor((expected.cutoff - now) / 1000));
    const pad = value => String(value).padStart(2, '0');
    assert.deepEqual(['days', 'hours', 'minutes', 'seconds'].map(part => shown[`[data-${part}]`].textContent),
      [pad(Math.floor(seconds / 86400)), pad(Math.floor(seconds / 3600) % 24), pad(Math.floor(seconds / 60) % 60), pad(seconds % 60)], new Date(now).toISOString());
  }
  // The rollover itself: a second before the cutoff it is this week, at the cutoff it is next week.
  assert.match(run(sast('2026-11-17', '21:59:59'))['[data-session-long]'].textContent, /18 November 2026/);
  assert.match(run(sast('2026-11-17', '22:00:00'))['[data-session-long]'].textContent, /25 November 2026/);
});

test('the purchase terms are shown word for word', () => {
  const source = read('revamp/v2/terms-body.html');
  const page = text(read('public/esa/terms.txt'));
  const blocks = source.replace(/<!--[\s\S]*?-->/, '').split('\n').filter(line => line.trim());
  assert.equal(blocks.length, 27);
  let at = 0;
  for (const block of blocks) {
    // The one live value in the terms is the price the build writes into its marked span.
    const expected = text(block).replace(/R[\d,]+ once off$/, match => block.includes('data-tier-price') ? '' : match).trim();
    const found = page.indexOf(expected, at);
    assert.ok(found >= 0, expected.slice(0, 80));
    at = found + expected.length;
  }
  assert.match(page, /Purchase terms · 10 September 2026 Know what you’re buying\./);
  assert.match(page, /No refunds, except where required by law\./);
  assert.match(read('public/esa/terms.txt'), /<span data-tier-price="community">R[\d,]+<\/span> once off/);
});

test('the mastermind checkout keeps the old app form inside the v2 shell', () => {
  const html = read('public/esa/checkout-mastermind.txt');
  // The form is the old app's: every hook it reads and writes is still there.
  for (const hook of ['id="payment-name"', 'id="payment-email"', 'id="payment-whatsapp"', 'id="purchase-consent"', 'id="payment-message"',
    'id="simulate-checkout"', 'data-yoco-product="mastermind"', 'data-session-long', 'data-cutoff-long', 'data-payment-mode', 'id="mobile-action"']) assert.ok(html.includes(hook), hook);
  assert.match(html, /<main id="content" tabindex="-1"><section class="checkout">/);
  assert.match(html, /<script src="\/esa\/cached\/app-[a-f0-9]+\.js"><\/script>/);
  assert.match(html, /<meta name="robots" content="noindex,nofollow">/);
  // The look is the same as every other checkout: their stylesheet, header and footer, plus a few rules for this form.
  assert.match(html, /<body class="esa-purchase">/);
  assert.match(html, /href="\/esa\/cached\/purchase-[A-Z0-9]+\.css"/);
  assert.match(html, /href="\/esa\/cached\/checkout-legacy-[A-Z0-9]+\.css"/);
  assert.match(html, /<header class="purchase-header">/);
  assert.match(html, /<footer class="purchase-footer">/);
  // The booking steps sit outside <main>, which the old app redraws, and mark where the buyer is.
  assert.match(html, /<ol class="funnel-steps" aria-label="Booking steps"><li class="is-done"><a href="\/mastermind\/">Your class<\/a><\/li><li aria-current="step">Your details<\/li><li>You're in<\/li><\/ol>\s*<main id="content"/);
  // The Mastermind pays through Yoco: the old app accepts no other payment page for it, and the button says so.
  const app = read('public/esa/app.js');
  assert.match(app, /target\.hostname!=='c\.yoco\.com'/);
  assert.match(app, /data-yoco-product="\$\{key\}" aria-describedby="purchase-acceptance-note payment-message">Continue to Yoco \$\{arrow\}<\/button>/);
  assert.equal((app.match(/Continue to Stitch/g) || []).length, 1);
  assert.doesNotMatch(html, /\/esa\/style\.css|storefront\.css|mobile\.css|data-esa-critical|class="site-header"/);
  assert.doesNotMatch(read('public/checkout/mastermind/index.html'), /data-esa-critical/);
});

test('bigger packages start with a conversation, in order of price', () => {
  const listing = read('public/buy/index.html');
  const build = listing.slice(listing.indexOf('id="build"'), listing.indexOf('id="improve"'));
  // Cheapest first: We Build It, Full Make Over, We Build It and More.
  const order = ['/buy/store/', '/buy/launch/', '/buy/store-5000/'].map(path => build.indexOf(`href="${path}"`));
  assert.ok(order.every(at => at >= 0));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  const cards = build.split('<li class="purchase-offer').slice(1);
  assert.equal(cards.length, 3);
  for (const card of cards) {
    const talk = card.indexOf('class="purchase-button purchase-talk" href="https://wa.me/27812705358?text=');
    const buy = card.indexOf('class="purchase-button purchase-button--quiet" href="/buy/');
    assert.ok(talk >= 0 && buy > talk);
    assert.match(card, />Talk to Josh first<\/a><p class="purchase-talk-note">A quick chat on WhatsApp\. Ask anything before you pay\.<\/p>/);
    assert.match(card, />Ready now\? Go to checkout /);
  }
  // The Unlock and the smaller packages keep one direct button.
  const learn = listing.slice(listing.indexOf('id="learn"'), listing.indexOf('id="build"'));
  assert.doesNotMatch(learn, /purchase-talk/);
  assert.match(learn, /<em class="offer-badge">Start here<\/em>/);
  // The done-for-you page leads with the same conversation and reuses the same three cards.
  const dfy = read('public/esa/chrome/done-for-you.txt');
  assert.match(dfy, /<div class="dfy-actions"><a class="purchase-button" href="https:\/\/wa\.me\/27812705358\?text=[^"]+">Talk to Josh first<\/a><a class="dfy-text-link" href="#store-packages">Compare store packages/);
  assert.equal((dfy.match(/class="purchase-button purchase-talk"/g) || []).length, 3);
  assert.doesNotMatch(dfy, /R3,500 store build/);
});

test("the founder's small photo is the full-resolution portrait, never the shrunken film frame", () => {
  // The wide film frame, shrunk to fit a 56 to 72px circle and zoomed with CSS, left the face
  // about 60px of detail. The portrait is the head and shoulders cut from that frame at full size.
  assert.ok(existsSync('public/esa/chrome/esa-joshua-portrait.webp'));
  const pages = ['public/esa/chrome/home.txt', 'public/esa/mastermind.txt', 'public/buy/index.html', 'public/esa/chrome/buy.txt',
    ...['course', 'launch', 'store', 'store-5000', 'store-management'].map(tier => `public/buy/${tier}/index.html`),
    'public/esa/chrome/buy-store.txt', 'public/esa/chrome/buy-store-review.txt', 'public/esa/chrome/checkout-complete.txt', 'public/esa/chrome/checkout-ads.txt'];
  let avatars = 0;
  for (const page of pages) {
    for (const tag of read(page).match(/<img[^>]*esa-joshua[^>]*>/g) || []) {
      const width = Number(/\bwidth="(\d+)"/.exec(tag)?.[1]);
      // Film posters, and the film's own thumbnail in the playlist, show the frame itself.
      if (width > 140 || /width="72" height="44"/.test(tag)) continue;
      avatars += 1;
      assert.match(tag, /src="\/esa\/cached\/esa-joshua-portrait-288-[a-f0-9]+\.webp"/, page);
      assert.match(tag, /srcset="\/esa\/cached\/esa-joshua-portrait-192-[a-f0-9]+\.webp 192w, \/esa\/cached\/esa-joshua-portrait-288-[a-f0-9]+\.webp 288w"/, page);
    }
  }
  assert.ok(avatars >= 12, String(avatars));
  // Nothing zooms into a picture with CSS any more.
  for (const sheet of ['esa.css', 'purchase.css', 'checkout.css']) assert.doesNotMatch(read('public/esa/v2/' + sheet), /transform:\s*scale\(2\)|object-position:\s*73%/, sheet);
});

test('the falling notes and hero glow paint in front of the page background', () => {
  // Both sit behind the hero's words with z-index -1. A parent that does not isolate lets them
  // fall behind the page background as well, which hid the notes on the first publish: the
  // built pages give <html> its own background colour, the prototype did not.
  const css = read('public/esa/v2/esa.css');
  assert.match(css, /\n\.hero__notes \{[^}]*z-index: -1;/);
  assert.match(css, /\n\.hero \{ position: relative; isolation: isolate;/);
  assert.match(read('public/esa/v2/purchase.css'), /\n\.dfy-hero \{ position: relative; isolation: isolate;/);
  // The pages that carry the notes: twelve on the home page, eight behind each page hero.
  for (const [page, notes] of [['public/esa/chrome/home.txt', 12], ['public/esa/mastermind.txt', 8], ['public/esa/contact.txt', 8]]) {
    const html = read(page);
    assert.match(html, /<html[^>]*>\s*<head>[\s\S]*<style>html\{background:#F3F5F6\}<\/style>/, page);
    assert.equal((html.match(/<span class="note" style="/g) || []).length, notes, page);
    assert.match(html, /<symbol id="note" viewBox="0 0 120 58">/, page);
    assert.match(html, /<section class="hero[ "]/, page);
  }
  // Reduced motion still switches them off.
  assert.match(css.slice(css.lastIndexOf('@media (prefers-reduced-motion: reduce)')), /\.hero__notes \{ display: none; \}/);
});

test('every buying page loads the v2 stylesheet through the name the builders link to', () => {
  const entry = read('public/esa/chrome/purchase.css');
  assert.deepEqual([...entry.matchAll(/@import '([^']+)';/g)].map(match => match[1]), ['../v2/core.css', '../v2/purchase.css', '../v2/checkout.css']);
  for (const file of ['tokens.css', 'core.css', 'esa.css', 'purchase.css', 'checkout.css', 'checkout-legacy.css', 'esa.js']) assert.ok(existsSync('public/esa/v2/' + file), file);
  // The old home script and the stylesheets the old purchase styles pulled in are gone.
  for (const file of ['esa-home.js', 'esa-home.css', 'esa-glass.css', 'policy.css', 'store-build.css']) assert.equal(existsSync('public/esa/chrome/' + file), false, file);
});
