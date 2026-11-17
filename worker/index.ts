/** Cloudflare Worker entry point for the vinext-starter template. */
import { handleImageOptimization, DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES } from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";
import { handlePayments, type PaymentEnv } from './payments';
import { PRIMARY_ORIGIN, isSalesOrigin } from './site-origins';
import { handleSalesLead } from './sales-leads';
import { affordablePage, previousAffordablePage } from './website-routes';
import { shouldServeChromeHome } from './chrome-home';
import { purchaseAsset } from './purchase-routes';
import { performanceAssetResponse } from './performance-assets';
import { goLiveAsset, goLiveResponse } from './golive-pages';
import { joinHosts, joinStorefront } from './join-storefront';

// ── ESA Mastermind funnel proxy ─────────────────────────────────────────────
// The booking funnel is a separate Next.js app (clients/ecom-sa/funnel)
// deployed on Vercel with basePath "/mastermind", so /mastermind/* paths pass
// through unchanged. This constant is the funnel's production origin.
const FUNNEL_ORIGIN = "https://esa-funnel.vercel.app";
const CANONICAL_ORIGIN = PRIMARY_ORIGIN;
const YOCO_CHECKOUT_URL = "https://payments.yoco.com/api/checkouts";
const MASTERMIND_PRICE_CENTS = 39_900;

interface Env extends PaymentEnv {
  ESA_REVAMP_ENABLED?: string;
  ASSETS: Fetcher;
  DB: D1Database;
  YOCO_SECRET_KEY?: string;
  IMAGES: {
    input(stream: ReadableStream): {
      transform(options: Record<string, unknown>): {
        output(options: { format: string; quality: number }): Promise<{ response(): Response }>;
      };
    };
  };
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

function paymentStatusPage(title: string, message: string, status = 200): Response {
  return new Response(
    `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <title>${title} | Ecom SA Mastermind</title>
    <style>
      :root { color-scheme: dark; }
      * { box-sizing: border-box; }
      body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px; background: #050505; color: #fff; font: 16px/1.5 Arial, sans-serif; }
      main { width: min(560px, 100%); padding: 36px; border: 1px solid #333; border-radius: 18px; background: #111; }
      h1 { margin: 0 0 12px; font-size: clamp(30px, 7vw, 48px); line-height: 1; }
      p { margin: 0 0 24px; color: #d5d5d5; }
      a { display: inline-block; padding: 14px 20px; border-radius: 10px; background: #a8ff00; color: #050505; font-weight: 800; text-decoration: none; }
    </style>
  </head>
  <body>
    <main>
      <h1>${title}</h1>
      <p>${message}</p>
      <a href="/mastermind">Back to Mastermind</a>
    </main>
  </body>
</html>`,
    {
      status,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
      },
    },
  );
}

async function createMastermindCheckout(request: Request, env: Env): Promise<Response> {
  if (request.method === "HEAD") {
    return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
  }

  if (request.method !== "GET") {
    return new Response("Method not allowed", {
      status: 405,
      headers: { allow: "GET, HEAD", "cache-control": "no-store" },
    });
  }

  if (!env.YOCO_SECRET_KEY) {
    return paymentStatusPage(
      "Checkout is temporarily unavailable",
      "Please return to the Mastermind page and try again shortly.",
      503,
    );
  }

  const checkoutReference = crypto.randomUUID();
  const requestOrigin = new URL(request.url).origin;
  const checkoutOrigin = isSalesOrigin(requestOrigin) ? requestOrigin : CANONICAL_ORIGIN;
  let yocoResponse: Response;

  try {
    yocoResponse = await fetch(YOCO_CHECKOUT_URL, {
      method: "POST",
      headers: {
        authorization: `Bearer ${env.YOCO_SECRET_KEY}`,
        "content-type": "application/json",
        "idempotency-key": checkoutReference,
      },
      body: JSON.stringify({
        amount: MASTERMIND_PRICE_CENTS,
        currency: "ZAR",
        successUrl: `${checkoutOrigin}/mastermind/payment-success`,
        cancelUrl: `${checkoutOrigin}/mastermind?payment=cancelled`,
        failureUrl: `${checkoutOrigin}/mastermind?payment=failed`,
        clientReferenceId: checkoutReference,
        metadata: {
          product: "Ecom SA Mastermind",
          price: "R399 once-off",
        },
      }),
    });
  } catch {
    return paymentStatusPage(
      "Yoco checkout could not open",
      "Please return to the Mastermind page and try again.",
      502,
    );
  }

  if (!yocoResponse.ok) {
    console.error("Yoco checkout creation failed", yocoResponse.status);
    return paymentStatusPage(
      "Yoco checkout could not open",
      "Please return to the Mastermind page and try again.",
      502,
    );
  }

  let checkout: { redirectUrl?: unknown };
  try {
    checkout = (await yocoResponse.json()) as { redirectUrl?: unknown };
  } catch {
    return paymentStatusPage(
      "Yoco checkout could not open",
      "Please return to the Mastermind page and try again.",
      502,
    );
  }

  if (typeof checkout.redirectUrl !== "string") {
    return paymentStatusPage(
      "Yoco checkout could not open",
      "Please return to the Mastermind page and try again.",
      502,
    );
  }

  let redirectUrl: URL;
  try {
    redirectUrl = new URL(checkout.redirectUrl);
  } catch {
    return paymentStatusPage(
      "Yoco checkout could not open",
      "Please return to the Mastermind page and try again.",
      502,
    );
  }
  const isYocoCheckout =
    redirectUrl.protocol === "https:" &&
    (redirectUrl.hostname === "yoco.com" || redirectUrl.hostname.endsWith(".yoco.com"));

  if (!isYocoCheckout) {
    return paymentStatusPage(
      "Yoco checkout could not open",
      "Please return to the Mastermind page and try again.",
      502,
    );
  }

  return Response.redirect(redirectUrl.toString(), 303);
}

async function serveMastermindPage(request: Request, env: Env): Promise<Response> {
  const assetUrl = new URL("/mastermind/page.txt", request.url);
  const assetResponse = await env.ASSETS.fetch(new Request(assetUrl, { method: "GET" }));
  if (!assetResponse.ok) return assetResponse;

  const headers = new Headers(assetResponse.headers);
  headers.set("content-type", "text/html; charset=utf-8");
  headers.set("cache-control", "public, max-age=300");
  headers.delete("content-disposition");

  return new Response(request.method === "HEAD" ? null : assetResponse.body, {
    status: assetResponse.status,
    headers,
  });
}

// Image security config. SVG sources with .svg extension auto-skip the
// optimization endpoint on the client side (served directly, no proxy).
// To route SVGs through the optimizer (with security headers), set
// dangerouslyAllowSVG: true in next.config.js and uncomment below:
// const imageConfig: ImageConfig = { dangerouslyAllowSVG: true };

const worker = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (Date.now() >= 1796076000000 && /^\/(?:start|esa\/identity(?:\/index\.html)?)\/?$/.test(url.pathname)) {
      const destination = new URL('/buy/', url);
      for (const [key, value] of url.searchParams) {
        if (key.startsWith('utm_')) destination.searchParams.set(key, value);
      }
      return Response.redirect(destination, 302);
    }

    // Dedicated identity journey; no generic offer popup or legacy page scripts.
    if (url.pathname === '/start' || url.pathname === '/start/') {
      return goLiveResponse(request, '/esa/routed/esa/identity/', env.ASSETS);
    }

    // Route identity assets through the host policy, rather than static bypass.
    if (url.pathname === '/esa/identity' || url.pathname.startsWith('/esa/identity/')) {
      const assetPath = url.pathname === '/esa/identity' ? '/esa/identity/' : url.pathname;
      return env.ASSETS.fetch(new Request(new URL('/esa/routed' + assetPath, request.url)));
    }

    // Retired marketing pages must not expose the old black-and-green design.
    // Preserve campaign, referral and discount parameters on existing shared links.
    if (['GET', 'HEAD'].includes(request.method)) {
      const retiredMarketing: Record<string, string> = {
        '/community': '/checkout/community/',
        '/membership': '/checkout/community/',
        '/esa/community.txt': '/checkout/community/',
        '/esa/community-landing.htm': '/checkout/community/',
        '/esa/affordable/community.html': '/checkout/community/',
        '/store-build': '/buy/store/',
        '/esa/growth/store-build.html': '/buy/store/',
      };
      const destination = retiredMarketing[url.pathname.replace(/\/$/, '')];
      if (destination) return Response.redirect(new URL(destination + url.search, 'https://ecomsa.store').href, 302);
      // Older marketing links on the mirror use the same current storefront.
      if (url.hostname === 'joinecomsa.co.za' && /^\/(?:buy(?:\/|$)|done-for-you\/?$)/.test(url.pathname)) {
        return Response.redirect(new URL(url.pathname + url.search, 'https://ecomsa.store').href, 302);
      }
    }

    // Retired standalone mentorship links now lead to the single community offer.
    if (['GET','HEAD'].includes(request.method) && /^\/(?:buy|checkout)\/mentorship(?:-[123])?\/?$/.test(url.pathname)) {
      return Response.redirect(new URL('/checkout/community/' + url.search, url.origin).href, 302);
    }

    // Keep every public page on the branded domain while preserving its route.
    const isLocalDevelopment =
      url.hostname === "localhost" ||
      url.hostname === "127.0.0.1" ||
      url.hostname === "[::1]";
    if (url.hostname === 'www.ecomsa.store') {
      return Response.redirect(new URL(url.pathname+url.search,'https://ecomsa.store').href,308);
    }
    if (!isLocalDevelopment && !isSalesOrigin(url.origin)) {
      return Response.redirect(
        new URL(url.pathname + url.search, CANONICAL_ORIGIN).toString(),
        308,
      );
    }

    const goLive = goLiveAsset(url);
    if (goLive) return goLiveResponse(request, goLive, env.ASSETS);
    if (url.pathname.startsWith('/esa/cached/')) return performanceAssetResponse(request,env.ASSETS);

    // Premium marketing pages share the current payment and membership systems.
    if (url.pathname === '/api/sales-leads') return handleSalesLead(request, env.DB);
    if (env.ESA_REVAMP_ENABLED === 'true') {
      const purchase = purchaseAsset(url);
      if (purchase) {
        if (!['GET','HEAD'].includes(request.method)) return new Response('Method not allowed',{status:405,headers:{allow:'GET, HEAD'}});
        const asset = await env.ASSETS.fetch(new Request(new URL(purchase,request.url)));
        const headers = new Headers(asset.headers);
        headers.set('content-type','text/html; charset=utf-8');
        headers.set('cache-control','public, max-age=0, must-revalidate');
        headers.delete('content-disposition');
        return new Response(request.method === 'HEAD' ? null : asset.body,{status:asset.status,headers});
      }
      if (shouldServeChromeHome(url)) {
        if (!['GET','HEAD'].includes(request.method)) return new Response('Method not allowed',{status:405,headers:{allow:'GET, HEAD'}});
        const asset = await env.ASSETS.fetch(new Request(new URL('/esa/chrome/home.txt',request.url)));
        const headers = new Headers(asset.headers);
        headers.set('content-type','text/html; charset=utf-8');
        headers.set('cache-control','public, max-age=0, must-revalidate');
        headers.delete('content-disposition');
        return new Response(request.method === 'HEAD' ? null : asset.body,{status:asset.status,headers});
      }
      const previousPage = previousAffordablePage(url);
      if (previousPage) {
        if (!['GET','HEAD'].includes(request.method)) return new Response('Method not allowed',{status:405,headers:{allow:'GET, HEAD'}});
        const asset = await env.ASSETS.fetch(new Request(new URL('/esa/'+previousPage+'.txt',request.url)));
        const html = (await asset.text())
          .replaceAll('https://joinecomsa.co.za/', 'https://ecomsa.store/')
          .replaceAll('https://joinecomsa.co.za/og.png', 'https://ecomsa.store/og.png');
        const headers = new Headers(asset.headers);
        headers.set('content-type','text/html; charset=utf-8');
        headers.set('cache-control','public, max-age=0, must-revalidate');
        headers.delete('content-disposition');
        return new Response(request.method === 'HEAD' ? null : html,{status:asset.status,headers});
      }
      const page = affordablePage(url);
      if (page) {
        if (!['GET','HEAD'].includes(request.method)) return new Response('Method not allowed',{status:405,headers:{allow:'GET, HEAD'}});
        const asset = await env.ASSETS.fetch(new Request(new URL('/esa/affordable/'+page+'.html',request.url)));
        const headers = new Headers(asset.headers);
        headers.set('content-type','text/html; charset=utf-8');
        headers.set('cache-control','public, max-age=0, must-revalidate');
        headers.delete('content-disposition');
        return new Response(request.method === 'HEAD' ? null : asset.body,{status:asset.status,headers});
      }
      // The free webinar and its privacy notice are served on both domains (the
      // growth pages below); the page's canonical address stays on joinecomsa.co.za.
      if (url.hostname === 'ecomsa.store' && ['/store-build','/store-build/'].includes(url.pathname)) {
        return Response.redirect(new URL(url.pathname+url.search,'https://joinecomsa.co.za').href,307);
      }
    }
    const growthPages: Record<string,string> = {'/':'home','/done-for-you':'store-build','/store-build/':'store-build','/webinar/':'webinar','/growth-privacy/':'privacy'};
    const growthAliases: Record<string,string> = {'/store-build':'/store-build/','/webinar':'/webinar/','/done-for-you/':'/done-for-you'};
    if (growthAliases[url.pathname]) return Response.redirect(new URL(growthAliases[url.pathname] + url.search,url.origin).href,308);
    if (growthPages[url.pathname] && env.ESA_REVAMP_ENABLED === 'true') {
      if (!['GET','HEAD'].includes(request.method)) return new Response('Method not allowed',{status:405,headers:{allow:'GET, HEAD'}});
      const asset = await env.ASSETS.fetch(new Request(new URL('/esa/growth/'+growthPages[url.pathname]+'.html',request.url)));
      const headers = new Headers(asset.headers); headers.set('content-type','text/html; charset=utf-8');
      return new Response(request.method === 'HEAD' ? null : asset.body,{status:asset.status,headers});
    }
    if (url.pathname.startsWith('/api/payments/')) {
      return handlePayments(request, env);
    }

    if (env.ESA_REVAMP_ENABLED === 'true') {
      const pages: Record<string,string> = {'/':'home','/mastermind/':'mastermind','/community/':'community','/done-for-you':'done-for-you','/contact/':'contact','/terms/':'terms',
        '/checkout/mastermind/':'checkout-mastermind','/checkout/community/':'checkout-community','/checkout/mentorship/':'checkout-mentorship','/checkout/store/':'checkout-store','/checkout/complete/':'checkout-complete','/checkout/ads/':'checkout-ads'};
      const aliases: Record<string,string> = {'/mastermind':'/mastermind/','/masterminds':'/mastermind/','/masterminds/':'/mastermind/','/webinars':'/webinar/','/webinars/':'/webinar/','/membership':'/community/','/community':'/community/','/done-for-you/':'/done-for-you','/contact':'/contact/','/terms':'/terms/','/mastermind/checkout':'/checkout/mastermind/'};
      if (aliases[url.pathname]) return Response.redirect(new URL(aliases[url.pathname]+url.search,url.origin).href,308);
      const page=pages[url.pathname];
      if (page) {
        if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});
        const asset=await env.ASSETS.fetch(new Request(new URL('/esa/'+page+'.txt',request.url)));
        const headers=new Headers(asset.headers);headers.set('content-type','text/html; charset=utf-8');headers.set('cache-control','no-store');headers.delete('content-disposition');
        return new Response(request.method==='HEAD'?null:asset.body,{status:asset.status,headers});
      }
      if(url.pathname.startsWith('/esa/'))return env.ASSETS.fetch(request);
      if(url.pathname==='/sitemap.xml') {
        const affordable=url.hostname==='ecomsa.store';
        const routes=affordable?pages:{...pages,...growthPages};
        const origin=affordable?url.origin:CANONICAL_ORIGIN;
        return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+Object.keys(routes).filter(p=>!p.startsWith('/checkout/')).map(p=>'<url><loc>'+origin+p+'</loc></url>').join('')+'</urlset>',{headers:{'content-type':'application/xml'}});
      }
    }

    if (url.pathname === "/webinars" || url.pathname.startsWith("/webinars/")) {
      return Response.redirect(new URL("/masterminds", url.origin).toString(), 301);
    }

    // Serve both URL forms from this deployment so the live schedule and
    // booking cutoff cannot drift from a separately hosted copy.
    if (url.pathname === "/mastermind" || url.pathname === "/mastermind/") {
      return serveMastermindPage(request, env);
    }

    if (url.pathname === "/mastermind/checkout") {
      return createMastermindCheckout(request, env);
    }

    if (url.pathname === "/mastermind/payment-success") {
      return paymentStatusPage(
        "Thank you",
        "Yoco has returned you to Ecom SA. We are confirming your payment and will send your Mastermind details shortly.",
      );
    }

    // The booking funnel remains responsible for checkout and related routes.
    if (url.pathname.startsWith("/mastermind/")) {
      const target = new URL(url.pathname + url.search, FUNNEL_ORIGIN);
      const headers = new Headers(request.headers);
      // Tell the funnel which public host it is being served as…
      headers.set("x-forwarded-host", new URL(CANONICAL_ORIGIN).host);
      // …and which visitor this really is (Cloudflare's edge IP would
      // otherwise be all the funnel sees).
      const clientIp = request.headers.get("cf-connecting-ip");
      if (clientIp) headers.set("x-real-ip", clientIp);
      return fetch(
        new Request(target.toString(), {
          method: request.method,
          headers,
          body: request.body,
          redirect: "manual",
        }),
      );
    }

    if (url.pathname === "/_vinext/image") {
      const allowedWidths = [...DEFAULT_DEVICE_SIZES, ...DEFAULT_IMAGE_SIZES];
      return handleImageOptimization(request, {
        fetchAsset: (path) => env.ASSETS.fetch(new Request(new URL(path, request.url))),
        transformImage: async (body, { width, format, quality }) => {
          const result = await env.IMAGES.input(body).transform(width > 0 ? { width } : {}).output({ format, quality });
          return result.response();
        },
      }, allowedWidths);
    }

    return handler.fetch(request, env, ctx);
  },
};

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    const url = new URL(request.url);
    // Leave APIs, payment webhooks and POST requests on their original origin.
    if (joinHosts.has(url.hostname) && ['GET', 'HEAD'].includes(request.method) && !url.pathname.startsWith('/api/') && !url.pathname.startsWith('/mastermind/')) {
      return joinStorefront(request, inner => worker.fetch(inner, env, ctx));
    }
    return worker.fetch(request, env, ctx);
  },
};
