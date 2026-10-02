(async function () {
  var nodes = document.querySelectorAll('[data-community-price]');
  try {
    var response = await fetch('https://members.joinecomsa.co.za/api/buy', {
      credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(12000)
    });
    if (!response.ok) throw new Error('Unavailable');
    var catalog = await response.json();
    var product = catalog.products && catalog.products.find(function (p) { return p.tier === 'community'; });
    var amount = product ? product.amount : catalog.amount;
    if (catalog.available === false || !Number.isSafeInteger(amount) || amount <= 0) throw new Error('Unavailable');
    var price = new Intl.NumberFormat('en-ZA', {style: 'currency', currency: 'ZAR', maximumFractionDigits: 2}).format(amount / 100);
    nodes.forEach(function (node) { node.textContent = price; });
  } catch (_) {
    nodes.forEach(function (node) { node.textContent = 'Check price with ESA'; });
  }
})();
