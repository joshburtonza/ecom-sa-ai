"use client";

import { useEffect } from "react";

/* Meta Pixel for ecomsa.store.

   Same pixel id as the booking funnel at /mastermind, which is a separate app
   proxied onto this domain. One id across both means a visitor who reads the
   Masterminds page and then books is a single tracked person, with no
   cross-domain loss.

   PageView only. The funnel owns the money events (ViewContent,
   InitiateCheckout, Purchase) and reports Purchase server-side from the
   payment webhook, so nothing here needs to guess at conversions. */

const PIXEL_ID = "2082331702411905";

declare global {
  interface Window {
    fbq?: ((...args: unknown[]) => void) & { queue?: unknown[] };
    _fbq?: unknown;
  }
}

export default function MetaPixel() {
  useEffect(() => {
    if (typeof window === "undefined" || window.fbq) return;

    /* Standard Meta base snippet, hand-inlined rather than dangerouslySet so
       it runs after hydration and cannot block first paint. */
    const n: any = (window.fbq = function (...args: unknown[]) {
      n.callMethod ? n.callMethod.apply(n, args) : n.queue.push(args);
    });
    if (!window._fbq) window._fbq = n;
    n.push = n;
    n.loaded = true;
    n.version = "2.0";
    n.queue = [];

    const script = document.createElement("script");
    script.async = true;
    script.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(script);

    window.fbq("init", PIXEL_ID);
    window.fbq("track", "PageView");
  }, []);

  return (
    <noscript>
      <img
        height="1"
        width="1"
        style={{ display: "none" }}
        alt=""
        src={`https://www.facebook.com/tr?id=${PIXEL_ID}&ev=PageView&noscript=1`}
      />
    </noscript>
  );
}
