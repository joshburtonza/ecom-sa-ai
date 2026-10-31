const catalogTiers = new Set(['mentorship','course','store','store-5000','launch','store-review']);
const legacyTiers = new Set(['community','store','complete','ads']);

export function purchaseAsset(url: URL): string | null {
  if (url.hostname !== 'ecomsa.store') return null;
  const path = url.pathname.replace(/\/$/,'');
  if (path === '/done-for-you') return '/esa/chrome/done-for-you.txt';
  if (path === '/refund-policy') return '/esa/chrome/refund-policy.txt';
  if (path === '/buy') return '/esa/chrome/buy.txt';
  const buy = path.match(/^\/buy\/([a-z0-9-]+)$/)?.[1];
  if (buy && catalogTiers.has(buy)) return `/esa/chrome/buy-${buy}.txt`;
  if (buy && legacyTiers.has(buy)) return `/esa/chrome/checkout-${buy}.txt`;
  const checkout = path.match(/^\/checkout\/([a-z0-9-]+)$/)?.[1];
  if (checkout && catalogTiers.has(checkout) && !legacyTiers.has(checkout)) return `/esa/chrome/buy-${checkout}.txt`;
  return checkout && legacyTiers.has(checkout) ? `/esa/chrome/checkout-${checkout}.txt` : null;
}
