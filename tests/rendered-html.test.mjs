import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";

const skoolUrl = "https://www.skool.com/amalfi-skool-3671/about";
const teamWhatsAppUrl =
  "https://wa.me/27812705358?text=Hey%2C%20I%20need%20to%20make%20money%2C%20Can%20EcomSA%20help%20me%3F";
const studentWhatsAppUrl =
  "https://wa.me/27718979280?text=Hey%2C%20Are%20you%20a%20student%2C%20%20I%20need%20to%20make%20money%2C%20Can%20EcomSA%20help%20me%3F";
const storeCheckout =
  "https://www.done4u-ecomm.co.za/cart/47961809584291:1";
const completeCheckout =
  "https://www.done4u-ecomm.co.za/cart/47961809649827:1";
const adsCheckout =
  "https://www.done4u-ecomm.co.za/checkouts/cn/hWNFLZd3OVMHPzZigfFmIR7L/en-za?_r=AQABIBv2wl2O0WghOUcZqeGCSdoFe_m6dYu11FdliRNlyjE&amp;cart_link_id=C5qAHWZ2";
const adsCheckoutAlt =
  "https://www.done4u-ecomm.co.za/checkouts/cn/hWNFLZd3OVMHPzZigfFmIR7L/en-za?_r=AQABDeb-Ks4iOOCvCLVLaZ2_beUjURqoER2UQJkhVxjRUfM&amp;cart_link_id=cRQAyoez";

async function render(pathname = "/", origin = "http://localhost") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(`${origin}${pathname}`, {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the Ecom SA conversion page", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(
    html,
    /<title>Ecom SA \| Can you make your first sale in 7 days\?<\/title>/i,
  );
  assert.match(
    html,
    /<meta name="facebook-domain-verification" content="0msmmw8u8vxii73lodsezg77r9om7b"\/>/i,
  );
  assert.match(
    html,
    /<h1 id="hero-title">Can you make your first sale<br\/>in 7 days\?<br\/><span>Yes\.<\/span><\/h1>/i,
  );
  assert.match(html, /Will we guarantee it\? No\./i);
  assert.match(html, /take a legitimate shot/i);
  assert.match(html, /full 21-day build/i);
  assert.match(html, /Start my 21-day build/);
  assert.match(
    html,
    /South Africa’s only CIPC-registered ecommerce community\./i,
  );
  assert.match(html, /\$45/);
  assert.match(html, /R750/);
  assert.doesNotMatch(html, /entry fee/i);
  assert.match(html, /Launch Gate/);
  assert.match(html, /Yes, we make money when you join/);
  assert.match(html, /og\.png/);
  assert.match(html, /src="\/images\/skool-source\/ecom-sa-icon\.jpg"/i);
  assert.doesNotMatch(
    html,
    /\/_vinext\/image\?url=%2Fimages%2Fskool-source%2Fecom-sa-icon\.jpg/i,
  );
});

test("shows the Membership, Done4U and Masterminds navigation across the site", async () => {
  const pages = [
    { path: "/", current: "Membership" },
    { path: "/done-for-you", current: "Done4U" },
    { path: "/masterminds", current: "Masterminds" },
  ];

  for (const page of pages) {
    const response = await render(page.path);
    const html = await response.text();

    assert.match(html, /aria-label="ECOM SA services"/i);
    assert.match(html, /<a[^>]+href="\/"[^>]*>Membership<\/a>/i);
    assert.match(html, /<a[^>]+href="\/done-for-you"[^>]*>Done4U<\/a>/i);
    assert.match(html, /<a[^>]+href="\/masterminds"[^>]*>Masterminds<\/a>/i);
    assert.match(
      html,
      new RegExp(`aria-current="page">${page.current}<\\/a>`, "i"),
    );
  }
});

test("routes every external conversion and contact link to an approved destination", async () => {
  const response = await render();
  const html = await response.text();
  const externalHrefs = [...html.matchAll(/<a[^>]+href="(https?:\/\/[^"]+)"/g)].map(
    (match) => match[1],
  );

  assert.ok(externalHrefs.length >= 5);
  assert.deepEqual(
    new Set(externalHrefs),
    new Set([skoolUrl, teamWhatsAppUrl, studentWhatsAppUrl]),
  );
  assert.doesNotMatch(html, /mailto:/i);
});

test("offers direct owner, team and student contact routes", async () => {
  const response = await render();
  const html = await response.text();
  const primaryHeroCtaIndex = html.indexOf('class="button button-primary"');
  const contactMenuIndex = html.indexOf('class="hero-contact-menu"');
  const signalRailIndex = html.indexOf('class="signal-rail"');
  const heroHtml = html.slice(primaryHeroCtaIndex, signalRailIndex);

  assert.match(html, /Talk to someone real before you join/i);
  assert.match(html, /href="tel:\+27812705358"/i);
  assert.match(html, /Phone the owner/i);
  assert.match(html, /WhatsApp the ECOM team/i);
  assert.match(html, /Message a student/i);
  assert.ok(html.includes(teamWhatsAppUrl));
  assert.ok(html.includes(studentWhatsAppUrl));
  assert.ok(contactMenuIndex > primaryHeroCtaIndex);
  assert.ok(contactMenuIndex < signalRailIndex);
  assert.equal(
    [...heroHtml.matchAll(/class="button button-primary"/g)].length,
    1,
  );
  assert.match(
    heroHtml,
    /class="button button-secondary" href="#choose">Choose my route/i,
  );
  assert.match(heroHtml, /<details class="hero-contact-menu">/i);
  assert.doesNotMatch(heroHtml, /<details class="hero-contact-menu" open/i);
  assert.doesNotMatch(html, /class="contact-proof"/i);
});

test("keeps the main decision path to three concise sections", async () => {
  const response = await render();
  const html = await response.text();

  assert.equal([...html.matchAll(/<section\b/g)].length, 3);
  assert.match(html, /<section class="hero"/i);
  assert.match(html, /<section class="route-choice section-pad"/i);
  assert.match(html, /<section class="compact-system section-pad"/i);
  assert.match(html, /One goal\. Two honest routes\./i);
  assert.match(html, /Know what happens next\./i);
  assert.doesNotMatch(html, /class="manifesto section-pad"/i);
  assert.doesNotMatch(html, /class="recognition section-pad"/i);
});

test("places the optimized Ecom SA intro video in the hero", async () => {
  const response = await render();
  const html = await response.text();
  const css = await readFile(
    new URL("../app/globals.css", import.meta.url),
    "utf8",
  );
  const video = await stat(
    new URL("../public/videos/ecom-sa-intro.mp4", import.meta.url),
  );
  const leadIndex = html.indexOf('class="hero-lead"');
  const videoIndex = html.indexOf('class="hero-video-card"');
  const actionsIndex = html.indexOf('class="hero-actions"');

  assert.match(html, /class="hero-video-card"/i);
  assert.match(html, /poster="\/videos\/ecom-sa-intro-poster\.jpg"/i);
  assert.match(
    html,
    /<source src="\/videos\/ecom-sa-intro\.mp4" type="video\/mp4"/i,
  );
  assert.match(html, /autoplay=""/i);
  assert.match(html, /muted=""/i);
  assert.match(html, /controls=""/i);
  assert.ok(videoIndex > leadIndex);
  assert.ok(videoIndex < actionsIndex);
  assert.match(
    css,
    /grid-template-areas:\s*"copy video"\s*"conversion video"/i,
  );
  assert.match(
    css,
    /grid-template-areas:\s*"copy"\s*"video"\s*"conversion"/i,
  );
  assert.ok(video.size > 1_000_000);
  assert.ok(video.size < 30_000_000);
});

test("keeps the offer grounded in execution and real support", async () => {
  const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");

  assert.match(page, /Build your store with AI/);
  assert.match(page, /Done4U is a separate optional execution service/);
  assert.match(page, /A finished store does not operate itself/);
  assert.doesNotMatch(page, /AI builds your store/);
  assert.doesNotMatch(page, /Nobody is coming to build your store for you/);
  assert.match(page, /Launch Gate/);
  assert.match(page, /Wednesday ad-account reviews/);
  assert.match(page, /29-lesson Meta Ads Course/);
  assert.match(page, /36 Build-the-Store AI prompts/);
  assert.match(page, /No income or revenue guarantee/);
  assert.match(page, /applicable consumer law/);
});

test("integrates Done For You as an internal upsell", async () => {
  const response = await render();
  const html = await response.text();

  assert.match(html, /Optional execution upgrade/i);
  assert.match(html, /Explore Done For You/i);
  assert.match(html, /href="\/done-for-you"/i);
  assert.match(html, /R1,999 once-off/i);
});

test("renders the branded Done For You landing page", async () => {
  const response = await render("/done-for-you");
  assert.equal(response.status, 200);

  const html = await response.text();
  assert.match(html, /<title>ECOM SA Done For You \| Your Shopify store built in 5 days<\/title>/i);
  assert.match(html, /Skip the setup wall/i);
  assert.match(html, /Own the finished store/i);
  assert.match(html, /<small>R<\/small><strong>1,999<\/strong>/i);
  assert.match(html, /<small>R<\/small><strong>4,999<\/strong>/i);
  assert.match(html, /<small>R<\/small><strong>1,000<\/strong>/i);
  assert.match(html, /No revenue promise/i);
  assert.match(html, /fulfilled by Done4U E-Commerce/i);
  assert.match(html, /Done4U builds the store/i);
  assert.match(html, /ECOM SA helps you operate it/i);
  assert.match(html, /Done4U fulfilment team/i);
  assert.match(html, /Done4U builds the store/i);
  assert.match(html, /Add ECOM SA to my build/i);
  assert.match(html, /\$45 \/ R750/i);
  assert.match(html, /href="https:\/\/www\.skool\.com\/amalfi-skool-3671\/about"/i);
  assert.match(html, /done-for-you-og\.png/i);
  assert.match(html, /src="\/images\/skool-source\/ecom-sa-icon\.jpg"/i);
  assert.doesNotMatch(
    html,
    /\/_vinext\/image\?url=%2Fimages%2Fskool-source%2Fecom-sa-icon\.jpg/i,
  );
});

test("renders the Masterminds hub with the correct canonical route", async () => {
  const response = await render("/masterminds");
  assert.equal(response.status, 200);

  const html = await response.text();
  assert.match(
    html,
    /<title>ECOM SA Masterminds \| Watch the work happen live<\/title>/i,
  );
  assert.match(html, /<link rel="canonical" href="https:\/\/ecomsa\.store\/masterminds"\/>/i);
  assert.match(html, /<meta property="og:url" content="https:\/\/ecomsa\.store\/masterminds"\/>/i);
  assert.match(html, /See the work/i);
  assert.match(html, /Build live/i);
  assert.match(html, /DATE AND SEATS ON THE BOOKING PAGE/i);
  assert.match(html, /No fake countdown here/i);
  assert.match(html, /Book the next Mastermind, R399/i);
  assert.match(html, /Ask about the next session/i);
});

test("keeps alternate public hosts on the canonical domain and route", async () => {
  const response = await render(
    "/mastermind/checkout?seat=1",
    "https://ecom-sa-ai.joshuaza.chatgpt.site",
  );

  assert.equal(response.status, 308);
  assert.equal(
    response.headers.get("location"),
    "https://ecomsa.store/mastermind/checkout?seat=1",
  );
});

test("routes each Done For You offer to the matching Shopify purchase flow", async () => {
  const response = await render("/done-for-you");
  const html = await response.text();

  assert.match(html, new RegExp(storeCheckout.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(html, new RegExp(completeCheckout.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(html, new RegExp(adsCheckout.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(html, new RegExp(adsCheckoutAlt.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
});

test("enforces a consistent mobile type and spacing system", async () => {
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
  const mobile = css.slice(css.indexOf("@media (max-width: 720px)"));

  assert.match(mobile, /--mobile-type-min:\s*16px/i);
  assert.match(mobile, /--mobile-section-space:\s*80px/i);
  assert.match(mobile, /--mobile-block-space:\s*40px/i);
  assert.match(
    mobile,
    /\.hero h1,\s*\.webinar-copy h1,\s*\.dfy-hero-copy h1\s*\{[^}]*font-size:\s*clamp\(52px,\s*14\.4vw,\s*60px\)/i,
  );
  assert.match(mobile, /font-size:\s*var\(--mobile-type-min\)\s*!important/i);
  assert.match(mobile, /\.mobile-join\s*\{[^}]*min-height:\s*68px/is);
  assert.match(mobile, /\.dfy-mobile-cta\s*\{[^}]*min-height:\s*68px/is);
});
