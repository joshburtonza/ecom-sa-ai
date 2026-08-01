import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const skoolUrl = "https://www.skool.com/amalfi-skool-3671/about";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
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
  assert.match(html, /<title>Ecom SA\. Your first sale in 21 days, enforced\.<\/title>/i);
  assert.match(html, /pre-built store/i);
  assert.match(html, /You got a template/i);
  assert.match(html, /Start the 21 days/);
  assert.match(html, /\$45/);
  assert.match(html, /R750/);
  assert.doesNotMatch(html, /entry fee/i);
  assert.match(html, /Launch Gate/);
  assert.match(html, /Yes, we make money when you join/);
  assert.match(html, /og\.png/);
});

test("routes every external conversion link to the official Skool", async () => {
  const response = await render();
  const html = await response.text();
  const externalHrefs = [...html.matchAll(/href="(https?:\/\/[^"]+)"/g)].map(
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
