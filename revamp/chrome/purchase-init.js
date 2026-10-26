async function loadPurchasePrices() {
  const status = document.querySelector('[data-catalog-status]');
  try {
    const response = await fetch(MEMBERS_BUY_URL,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(12000)});
    if (!response.ok) throw new Error('Prices are temporarily unavailable. Open an offer to try again.');
    const data = await response.json();
    document.querySelectorAll('[data-tier-price]').forEach(element => {
      const tier = element.dataset.tierPrice;
      try { element.textContent = rand(normaliseQuote(data,tier).amount); element.dataset.priceState = 'ready'; }
      catch { element.textContent = 'Price unavailable'; element.dataset.priceState = 'unavailable'; }
    });
    const community = data.products?.find(product=>product.tier==='community');
    if (community && document.querySelector('[data-price-rise]')) {
      const context = membershipPriceContext(community.amount);
      document.querySelectorAll('[data-price-rise]').forEach(element=>{element.textContent=context.next;element.hidden=!context.next;});
      document.querySelectorAll('[data-previous-price]').forEach(element=>{element.hidden=!context.previous;element.textContent=context.previous?rand(context.previous):'';});
    }
  } catch(error) {
    document.querySelectorAll('[data-tier-price]').forEach(element=>{element.textContent='Price unavailable';element.dataset.priceState='unavailable';});
    if (status) status.textContent=error.message;
  }
}
void loadPurchasePrices();
void setupMemberCheckout();
