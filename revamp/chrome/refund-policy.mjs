export const refundSummary = 'ESA does not offer discretionary refunds on digital products or services. Please review your package and its inclusions before purchasing.';

export const refundPolicySummary = "We don't offer change-of-mind refunds on digital products or services. Please review your package before buying. This doesn't affect statutory cooling-off rights or refunds where we don't deliver as agreed.";

export const refundScope = 'Published 27 October 2026. Applies to new purchases made after publication. Earlier purchases remain subject to the terms agreed at purchase and applicable consumer law.';

export function refundNotice() {
  return `<aside class="refund-notice" aria-label="Refund policy"><h2>Refund policy</h2><p>${refundSummary}</p><a href="/refund-policy/">Read the full refund policy</a></aside>`;
}

export const refundPolicy = `<article class="refund-page" aria-labelledby="refund-title"><p class="eyebrow">Ecom SA / Purchase policy</p><h1 id="refund-title">Refund policy</h1><p class="refund-effective">${refundScope}</p><section><h2>Change-of-mind refunds</h2><p>${refundPolicySummary}</p></section><section><h2>Your consumer rights</h2><p>You can still raise a concern about a product or service that is defective, not as described, or not delivered as agreed. Applicable statutory cancellation, cooling-off and refund rights are not excluded by this policy. Access to digital material or the start of a service does not, by itself, remove all of those rights.</p></section><section><h2>Need help with a purchase?</h2><p><a href="https://wa.me/27812705358">Contact the ESA team</a> with your checkout email, payment reference and a description of the issue. We will review the purchase, what was agreed and what has been delivered.</p><p>Read this policy together with our <a href="/terms/">Terms &amp; Conditions</a>.</p></section></article>`;
