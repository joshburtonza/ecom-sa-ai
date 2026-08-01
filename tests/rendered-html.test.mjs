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
  assert.match(html, /<title>Ecom SA — Build the store\. Get real help\.<\/title>/i);
  assert.match(html, /Build the store\./);
  assert.match(html, /Launch the ads\./);
  assert.match(html, /Get real help\./);
  assert.match(html, /\$45\/month/);
  assert.match(html, /R750\/month/);
  assert.doesNotMatch(html, /entry fee/i);
  assert.match(html, /21-day guided store build/);
  assert.match(html, /Radical transparency/);
  assert.match(html, /ecom-sa-social-card\.png/);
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
  assert.match(page, /Weekly calls/);
  assert.match(page, /Store reviews/);
  assert.match(page, /22 working prompts/);
  assert.match(page, /36 practical prompts/);
  assert.match(page, /AI as leverage, not as a substitute for judgement/);
  assert.match(page, /No honest operator can remove those realities/);
});
