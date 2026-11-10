(() => {
  // Reuse the existing pixel and traffic script without loading the old SPA,
  // which would replace the new homepage markup.
  // Local previews must not write into the production dataset.
  const host = typeof location === 'undefined' ? '' : location.hostname;
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(host) || /\.(localhost|test)$/.test(host);
  if (!window.fbq && !local) {
    const pixel = window.fbq = function () {
      pixel.callMethod ? pixel.callMethod.apply(pixel, arguments) : pixel.queue.push(arguments);
    };
    window._fbq ||= pixel;
    pixel.push = pixel;
    pixel.loaded = true;
    pixel.version = '2.0';
    pixel.queue = [];
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(script);
    pixel('init', '2082331702411905');
    pixel('track', 'PageView');
  }

  const nodes = document.querySelectorAll('[data-tier-price]');
  const money = new Intl.NumberFormat('en-ZA', {
    style:'currency', currency:'ZAR', minimumFractionDigits:0, maximumFractionDigits:2,
  });
  const unavailable = node => {
    node.textContent = 'See checkout';
    node.setAttribute('data-price-unavailable', '');
  };
  (async () => {
    try {
      const response = await fetch('https://members.joinecomsa.co.za/api/buy', {
        credentials:'omit', cache:'no-store', signal:AbortSignal.timeout(12000),
      });
      if (!response.ok) throw new Error('Pricing unavailable');
      const catalog = await response.json();
      if (catalog.available === false || !Array.isArray(catalog.products)) throw new Error('Pricing unavailable');
      nodes.forEach(node => {
        const product = catalog.products.find(item => item.tier === node.dataset.tierPrice);
        if (!product || !Number.isSafeInteger(product.amount) || product.amount <= 0) return unavailable(node);
        node.textContent = money.format(product.amount / 100);
      });
      // Pay Later lines and buttons show only where the members API says the
      // package can be paid over time, with an example from the live price.
      document.querySelectorAll('[data-pay-later],[data-pay-later-example]').forEach(node => {
        const tier = node.dataset.payLater || node.dataset.payLaterExample;
        if (!tier) return;
        const product = catalog.products.find(item => item.tier === tier);
        const eligible = !!product && product.pay_later === true && Number.isSafeInteger(product.amount) && product.amount > 0;
        if (node.dataset.payLaterExample) { if (eligible) { const each = Math.ceil(product.amount / 6); node.textContent = money.format(Math.floor(each / 100)) + (each % 100 ? ',' + String(each % 100).padStart(2, '0') : ''); } }
        else node.hidden = !eligible;
      });
    } catch {
      nodes.forEach(unavailable);
    }
  })();
})();
