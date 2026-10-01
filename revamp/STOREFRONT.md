# Shared Storefront

The public revamp serves ecomsa.store and joinecomsa.co.za from this project.

`revamp/build-fast-pages.mjs` runs before every build and copies the approved `.txt` pages into direct public HTML assets. These avoid the slow Worker page-dispatch path. Styles are inlined, fonts use local WOFF2, and the first render preserves the existing HTML instead of rebuilding it. Payment APIs stay on the Worker; prices remain validated by the members API. Keep the source `.txt` pages and tracking scripts as the authoritative inputs, and run `node tests/icp-mobile.mjs --fast` to check the optimized copies.

- Edit `storefront.js` for members pricing, discount quotes and checkout behavior.
- `buy-copy.json` preserves the approved four-tier copy from the members application.
- Edit `production.js` for public routing and the existing Mastermind checkout.
- Regenerate all twelve HTML pages and the shared browser script with `node revamp/update-checkout.mjs` from the project root.
- The generator preserves the original design program inside `public/esa/app.js`. Do not replace it with the historical `prepare.mjs`, which depends on a separate mockup checkout.
- Build with Node >=22.13 and run `node --test tests/*.test.mjs` after building.

Community, Store, Complete and Ads read prices and submit to the members `/api/buy` endpoint. Client POST bodies contain only tier, buyer_name, email, whatsapp and code. Price rises use SAST dates and only display schedule copy when it matches the current API price. Mastermind retains its existing payment endpoint. The members payment-access compatibility rules are unchanged.

The introduction uses `ecom-sa-intro-light.mp4`, a poster and explicit playback. The old video remains available for historical links.

Phone layouts use `public/esa/mobile.css`. `setupMobileLayout` moves the homepage introduction before results, turns benefit groups into native disclosures below 700px, and restores the full desktop layout at larger widths without rerendering forms. The join bar yields to an equivalent visible CTA, open dialogs and focused inputs. Results start paused on phones and with reduced-motion preferences.

Review-permission outreach is not part of this deployment. No new testimonials were taken from community messages.
