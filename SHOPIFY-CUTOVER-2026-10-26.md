# ESA Shopify Cutover

Status: CANCELLED by the owner on 26 October 2026. Do not activate this cutover.

The chrome-white design is being ported to this existing Site instead. The Shopify
homepage bridge and its environment-flag handling have been removed. No DNS or
payment provider changes are part of the replacement. The notes below are historical,
not instructions to perform a migration.

## Routing

- `www.ecomsa.store`: new Shopify storefront, store `ztdu8w-ir.myshopify.com`.
- `ecomsa.store/`: guarded browser redirect to the new storefront after activation.
- Existing apex checkout, product details, terms, API and media paths stay on this Site.
- Existing root fragment routes, including `#payment-return-*`, stay on this Site.
- `joinecomsa.co.za` and `members.joinecomsa.co.za` stay unchanged.

This deliberately preserves existing Yoco webhook URLs, host-only checkout cookies,
coupon validation, paid access and historical links. Shopify accepted an experimental
`/checkout/community` URL redirect but requests still returned Shopify's platform 404.
The ineffective redirect was removed. Do not move the apex A records to Shopify.

## Activation Order

1. In the domain provider, change ONLY `www` CNAME from `ecomsa.store` to
   `shops.myshopify.com`. Preserve apex A, MX, TXT, mail and all other records.
2. In ESA Shopify admin, connect `www.ecomsa.store`, wait for working HTTPS and
   make it the primary domain. Leaving the apex primary would cause a loop.
3. Publish `ESA Chrome - Domain Migration` (theme 156675145863) in Shopify admin.
   This is a duplicate of the chrome theme with the staged title/indexing fix.
   The connector cannot publish themes or edit a MAIN theme.
4. Verify `https://www.ecomsa.store/` renders Shopify without redirecting to the apex,
   and its community, setup, video and member links reach the existing systems.
5. Set ONLY `ESA_SHOPIFY_HOME_ENABLED=true` on this Site after steps 1-4.
6. Verify the apex homepage reaches www, an old payment-return fragment stays on
   the apex, checkout/coupons still work, and the members login remains reachable.

## Rollback

- First remove `ESA_SHOPIFY_HOME_ENABLED` or set it to `false`.
- Apex homepage and all old purchase flows then serve their prior behaviour.
- If needed restore `www` CNAME to `ecomsa.store`, TTL 600.
- Apex A records before the change: `162.159.143.30`, `172.66.3.26`, TTL 3600.
- Keep the existing Sites domain association and previous Shopify themes intact.
- Baseline Sites source: `0b301d84fbad4e6d35b7f8d70082956a260ef8d5`, version 69.
- Baseline Shopify MAIN: 156665151623. Horizon backup: 156664660103.

## Verification

- Focused tests: 14 passed, including the built Worker, cookie-origin handling,
  signed payment/access sync and the new disabled-by-default homepage bridge.
- Theme homepage tests: 23 passed. Shopify Theme Check reports no layout offenses.
- Read-only production quote: community R1,049; ESA799 produces R799.
- No real payment, customer signup, email or paid entitlement was created in testing.
- Two existing growth tests still expect the superseded affordable homepage copy
  (`Real stores. Real work.` and `Start your online business`). They are not changed
  by this migration and must not be reported as passing.

## Access Still Needed

The DNS SOA identifies domains.co.za. The in-app Shopify admin currently reports
access denied for a different account, despite the ESA connector being connected.
The user needs the ESA owner session for domain settings and theme publication.
