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
  // One way of writing money on every page: R3,000 and R583.34, as the
  // checkout and its pay button do.
  const rand = cents => 'R' + Math.floor(cents / 100).toLocaleString('en-US') + (cents % 100 ? '.' + String(cents % 100).padStart(2, '0') : '');
  const instalment = cents => rand(Math.ceil(cents / 6));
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
        node.textContent = rand(product.amount);
      });
      // Pay Later lines and buttons show only where the members API says the
      // package can be paid over time, with an example from the live price.
      document.querySelectorAll('[data-pay-later],[data-pay-later-example]').forEach(node => {
        const tier = node.dataset.payLater || node.dataset.payLaterExample;
        if (!tier) return;
        const product = catalog.products.find(item => item.tier === tier);
        const eligible = !!product && product.pay_later === true && Number.isSafeInteger(product.amount) && product.amount > 0;
        if (node.dataset.payLaterExample) { if (eligible) node.textContent = instalment(product.amount); }
        else node.hidden = !eligible;
      });
      // The hero names the price a visitor is most likely to ask about, from
      // the live catalogue. Without it the general line stays.
      document.querySelectorAll('[data-hero-price]').forEach(line => {
        const product = catalog.products.find(item => item.tier === line.dataset.heroPrice);
        if (!product || !Number.isSafeInteger(product.amount) || product.amount <= 0) return;
        const text = line.querySelector('[data-hero-price-text]');
        if (!text) return;
        text.textContent = product.pay_later === true
          ? 'From ' + instalment(product.amount) + ' a month through Stitch, subject to approval. Or ' + rand(product.amount) + ' once off.'
          : 'From ' + rand(product.amount) + ' once off.';
      });
      // Black Friday: the card says by default that Pay Later is at the full
      // price. Where the members API lets a package's sale price be paid over
      // time, the card says that instead, shows the instalment at the sale
      // price, and its Pay Later button keeps the code.
      if (host !== 'joinecomsa.co.za') for (const note of document.querySelectorAll('[data-sale-later-text]')) {
        const tier = note.dataset.saleTier, code = note.dataset.saleCode;
        if (!tier || !code || Date.now() >= Number(note.dataset.saleEnd)) continue;
        try {
          const quoted = await fetch('https://members.joinecomsa.co.za/api/buy?tier=' + encodeURIComponent(tier) + '&code=' + encodeURIComponent(code), {
            credentials:'omit', cache:'no-store', signal:AbortSignal.timeout(12000),
          });
          const sale = await quoted.json();
          if (!quoted.ok || sale.pay_later !== true || !sale.discount || !Number.isSafeInteger(sale.amount) || sale.amount <= 0) continue;
          note.textContent = note.dataset.saleLaterText;
          document.querySelectorAll('[data-pay-later-example="' + tier + '"]').forEach(node => { node.textContent = instalment(sale.amount); });
          document.querySelectorAll('a.esa-pay-later-button[data-pay-later="' + tier + '"]').forEach(link => {
            const target = new URL(link.getAttribute('href'), location.href);
            target.searchParams.set('code', code);
            link.href = target.pathname + target.search;
            const label = [...link.childNodes].find(child => child.nodeType === 3 && child.textContent.trim());
            if (label && note.dataset.saleLaterLabel) label.textContent = note.dataset.saleLaterLabel + ' ';
          });
        } catch { /* the cautious default stays */ }
      }
    } catch {
      nodes.forEach(unavailable);
    }
  })();
})();
