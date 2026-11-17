const affordablePages: Record<string, string> = {
  '/': 'home', '/community/': 'community', '/mastermind/': 'mastermind',
  '/done-for-you': 'done-for-you', '/contact/': 'contact', '/terms/': 'terms',
  '/checkout/community/': 'checkout-community', '/checkout/mastermind/': 'checkout-mastermind',
  '/checkout/mentorship/': 'checkout-mentorship', '/checkout/store/': 'checkout-store',
  '/checkout/complete/': 'checkout-complete', '/checkout/ads/': 'checkout-ads',
};

export function affordablePage(url: URL): string | undefined {
  if (url.hostname !== 'ecomsa.store') return undefined;
  const path = url.pathname === '/done-for-you/' ? '/done-for-you' : url.pathname;
  return affordablePages[path];
}

const previousAffordablePages: Record<string, string> = {
  '/': 'home', '/community/': 'community', '/mastermind/': 'mastermind', '/booked/': 'booked',
  '/done-for-you': 'done-for-you', '/contact/': 'contact', '/terms/': 'terms',
  '/checkout/community/': 'checkout-community', '/checkout/mastermind/': 'checkout-mastermind',
  '/checkout/mentorship/': 'checkout-mentorship', '/checkout/store/': 'checkout-store',
  '/checkout/complete/': 'checkout-complete', '/checkout/ads/': 'checkout-ads',
};

export function previousAffordablePage(url: URL): string | undefined {
  if (url.hostname !== 'ecomsa.store') return undefined;
  const path = url.pathname === '/done-for-you/' ? '/done-for-you' : url.pathname;
  return previousAffordablePages[path];
}
