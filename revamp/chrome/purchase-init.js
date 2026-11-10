async function loadPurchasePrices() {
  const status = document.querySelector('[data-catalog-status]');
  try {
    const data = await memberCatalog();
    for (const product of data.products || []) {
      document.querySelectorAll('[data-pay-later="'+product.tier+'"]')
        .forEach(element => {element.hidden = !product.pay_later;});
      // The example instalment comes from the live price, never a typed figure.
      document.querySelectorAll('[data-pay-later-example="'+product.tier+'"]')
        .forEach(element => {element.textContent = payLaterFrom(product.amount);});
    }
    document.querySelectorAll('[data-tier-price]').forEach(element => {
      // The checkout has already quoted this buyer's own price; keep it.
      if ('quoted' in element.dataset) return;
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
    document.querySelectorAll('[data-tier-price]').forEach(element=>{if('quoted' in element.dataset)return;element.textContent='Price unavailable';element.dataset.priceState='unavailable';});
    if (status) status.textContent=error.message;
  }
}
void loadPurchasePrices();
void setupMemberCheckout();
