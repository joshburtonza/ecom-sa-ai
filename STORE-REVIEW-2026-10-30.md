# Store Review

- R300 once-off, product key `store-review`, paid through the existing Stitch checkout.
- Public checkout: `/buy/store-review/`; `/checkout/store-review/` is an alias.
- Listed on the chrome homepage and offer catalogue.
- Includes one store review and direct WhatsApp contact with Josh for that review.
- No store build, ongoing mentorship, course or community membership is granted.
- Members backend commit `ba13cf0` verifies payment and emails the WhatsApp link,
  with the order reference prefilled. Pending returns do not show the handoff.
- Existing prices, coupons, membership permissions, payment provider settings,
  domains and historical receipts are unchanged.

## Verification

- Full members `check:release` passed, including isolated D1 payment tests.
- Tests cover R300 pricing, mismatched amounts, duplicate delivery, confirmation
  email, pending/paid return links and unchanged membership. A bundled R301
  mutation is caught by the R300 assertion.
- Storefront production build and 57 focused routing, checkout, performance,
  rendering and copy tests passed. The new checkout is included in those tests.
- Local desktop (1440px) and mobile (390px) browser checks: R300 displayed,
  readable checkout, no horizontal overflow, matching chrome style.
- No live payment was made and no real confirmation email was sent during QA.

The broad historical suite still has four stale assertions in `growth.test.mjs`
and `revamp.test.mjs` expecting the previous homepage or Yoco checkout. The
pre-change HEAD already lacks those strings and uses Stitch. Those tests were
not changed or claimed as passing. Run growth tests with `--experimental-sqlite`
on Node 22; without it that file fails to load `node:sqlite`.

Local visual fixture: `node --experimental-strip-types tests/store-review-preview.mjs`.
Its prices are fixtures, analytics are removed, and POST requests are refused.
