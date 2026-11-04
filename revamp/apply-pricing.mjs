// Build-time HTML prices for crawlers, no-JS visitors and the first render.
// Checkout still re-quotes the members API before creating a payment.
import {readFileSync, writeFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
const prices = JSON.parse(readFileSync('revamp/prices.json', 'utf8'));
const money = tier => {
  const amount = prices[tier];
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error(`Missing price: ${tier}`);
  return 'R' + (amount / 100).toLocaleString('en-US', {maximumFractionDigits: 2});
};
function update(path) {
  const before = readFileSync(path, 'utf8');
  const after = before
    .replace(/(<([a-z][\w-]*)\b[^>]*\bdata-tier-price="([a-z0-9-]+)"[^>]*>)[^<]*(<\/\2>)/g,
      (_, open, tag, tier, close) => open + money(tier) + close)
    .replace(/(<([a-z][\w-]*)\b[^>]*\bdata-community-price(?:="")?[^>]*>)[^<]*(<\/\2>)/g,
      (_, open, tag, close) => open + money('community') + close)
    .replace(/<([a-z][\w-]*)\b[^>]*\b(?:data-previous-price|data-price-rise)(?:="")?[^>]*>[\s\S]*?<\/\1>/g, '')
    .replaceAll('Card details are entered on Yoco, not on this website.', 'Card details are entered on Stitch, not on this website.');
  if (after !== before) writeFileSync(path, after);
}
function visit(directory) {
  for (const entry of readdirSync(directory, {withFileTypes: true})) {
    if (['node_modules', 'perf', 'assets', 'media', 'fonts'].includes(entry.name)) continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) visit(path);
    else if (/\.(html|htm|txt)$/.test(entry.name) && !/license/i.test(entry.name)) update(path);
  }
}
visit('public');
update('revamp/chrome/home.html');
const path = 'revamp/storefront.js';
let shared = readFileSync(path, 'utf8');
shared = shared.replace(/const DISPLAY_PRICES = [^;]+;/, `const DISPLAY_PRICES = ${JSON.stringify(prices)};`);
writeFileSync(path, shared);
console.log('Rendered catalogue price fallbacks; no payment requests made.');
