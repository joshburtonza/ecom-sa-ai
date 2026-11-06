# ESA identity journey v1

Live entry: https://ecomsa.store/start/

Three SPA steps use `?step=1` through `?step=3`. Legacy step 4 links normalize to step 3. The final step combines selected reasons and offer; inclusions are expandable. The homepage, generic offer popup,
ads destinations, checkout pixel and other brands are not modified. Point new
intentional traffic at `/start/`; existing traffic is not automatically redirected.

## State contract

- Session key `esa.identity.v1`: `{version:1, identity, picks:[], affirmed:[]}`.
- Identities: `family`, `career`, `freedom`.
- Stable tile IDs: `family-1` to `family-9`, equivalent for career/freedom.
- URL: `identity`, comma-separated `tiles` (selection order), `affirmed` (tile IDs).
- URL state wins over session state. Invalid IDs are discarded. Missing prerequisites
  for a requested step return to step 1. Storage failure is safe because the URL
  also carries state. Browser back/forward and reload restore the journey.
- Swapping removes only that tile and its affirmation. Other picks/affirmations persist.
- Explicit identity restart clears journey selections, not tracking parameters.
- Exact tile copy and 27 individual bridge lines are in `public/esa/identity/data.js`.

## Checkout and tracking

Family and Career: We Build It, regular R3,500; no funnel discount.
Freedom: The Unlock, regular R3,000; YOURNEXT40 makes it R1,800.
The 40% code is restricted to community. Pay-in-full links carry the code;
Pay Later links omit it and display regular pricing. Stitch excludes BNPL on discounted links.
Both links clear the old popup claim flag. UTMs, creator/ref and click IDs are preserved.
Offer mapping and tailored build bridges live in public/esa/identity/offers.js.

Each step emits `PageView` if `fbq` is already initialised. Custom events:
`IdentityPick`, `IdentityTilesSelected`, `IdentityReviewed`, `IdentityOfferView`,
`IdentityCheckoutClick`. No new Meta pixel initialisation is performed.
Events also dispatch `esa:identity` CustomEvents, with `event`, `funnel`, `step`,
`identity`, `tile_ids` (and checkout value/currency). No names/contact details collected.

## Local preview

From the repository run `python -m http.server 8797 --directory public`.
Open http://127.0.0.1:8797/esa/identity/ (same SPA; production entry is `/start/`).
Checkout links intentionally point to production; do not submit payment during QA.
Run `node --test tests/identity-funnel.test.mjs` and the normal Sites build helper.

QA: all identities, exact-three cap, deselection, review continuation, back/refresh,
invalid state, keyboard focus, 390px mobile layout and checkout parameters.

## Review update
User removed the affirmation checkboxes. Step 3 now reviews the three statements with an immediately enabled continue button. Legacy affirmed state is accepted but never required. The enclosing card matches the existing popup styling.
