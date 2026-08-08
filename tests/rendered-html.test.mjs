import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const skoolUrl = "https://www.skool.com/amalfi-skool-3671/about";
const storeCheckout =
  "https://www.done4u-ecomm.co.za/cart/47961809584291:1";
const completeCheckout =
  "https://www.done4u-ecomm.co.za/cart/47961809649827:1";
const adsCheckout =
  "https://www.done4u-ecomm.co.za/checkouts/cn/hWNFLZd3OVMHPzZigfFmIR7L/en-za?_r=AQABIBv2wl2O0WghOUcZqeGCSdoFe_m6dYu11FdliRNlyjE&amp;cart_link_id=C5qAHWZ2";
const adsCheckoutAlt =
  "https://www.done4u-ecomm.co.za/checkouts/cn/hWNFLZd3OVMHPzZigfFmIR7L/en-za?_r=AQABDeb-Ks4iOOCvCLVLaZ2_beUjURqoER2UQJkhVxjRUfM&amp;cart_link_id=cRQAyoez";

async function render(pathname = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(`http://localhost${pathname}`, {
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
    /<title>Ecom SA \| AI builds the store\. You launch in 21 days\.<\/title>/i,
  );
  assert.match(
    html,
    /<h1 id="hero-title">AI builds the store\.<br\/>Operators check it\.<br\/><span>You launch in 21 days\.<\/span><\/h1>/i,
  );
  assert.match(html, /AI does the heavy lifting/i);
  assert.match(html, /review the numbers with you live every Wednesday/i);
  assert.match(html, /Start my 21-day build/);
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

test("routes every external conversion link to the official Skool", async () => {
  const response = await render();
  const html = await response.text();
  const externalHrefs = [...html.matchAll(/<a[^>]+href="(https?:\/\/[^"]+)"/g)].map(
    (match) => match[1],
  );

  assert.ok(externalHrefs.length >= 5);
  assert.deepEqual(new Set(externalHrefs), new Set([skoolUrl]));
  assert.doesNotMatch(html, /mailto:/i);
});

test("keeps the offer grounded in execution and real support", async () => {
  const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");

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
  assert.match(html, /done-for-you-og\.png/i);
  assert.match(html, /src="\/images\/skool-source\/ecom-sa-icon\.jpg"/i);
  assert.doesNotMatch(
    html,
    /\/_vinext\/image\?url=%2Fimages%2Fskool-source%2Fecom-sa-icon\.jpg/i,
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
