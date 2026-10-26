# ESA Chrome Homepage

Owner decision: reuse the approved chrome-white design on the existing non-Shopify
website. Cancel the Shopify/domain migration; leave payment processing unchanged.

- Homepage source: `revamp/chrome/home.html`, ported from the approved theme preview.
- Styles, interactions, fonts and images: `public/esa/chrome/`.
- Build: `revamp/build-chrome-home.mjs` produces `public/esa/chrome/home.txt`.
- Worker serves this only at the `ecomsa.store` root while `ESA_REVAMP_ENABLED=true`.
- Existing checkout, coupons, offer-detail pages, API routes and member access remain.
- Prices refresh from the existing members `/api/buy` catalog; the backend is still Yoco.
- Existing Meta/TikTok and storefront traffic tracking remain enabled.
- Historic hash routes reload the same origin with `?esa_legacy=1`; the original
  homepage/app then handles the route and retains its host-only checkout session.
- `joinecomsa.co.za` premium pages and the members dashboard are not replaced.
- No Shopify CDN, Liquid runtime, native checkout, domain change or Stitch integration.

To roll back the visual change, deploy the prior Sites version 70. Do not alter DNS,
payment secrets, customer records, webhook routes or member entitlements.
