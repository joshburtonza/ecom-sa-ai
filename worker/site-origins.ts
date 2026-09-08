export const PRIMARY_ORIGIN = 'https://joinecomsa.co.za';
export const LEGACY_ORIGIN = 'https://ecomsa.store';

// Keep existing ad landings, checkout cookies, returns and webhook deliveries
// on their original host during migration. Never trust a forwarded host.
export function isSalesOrigin(origin: string) {
  return origin === PRIMARY_ORIGIN || origin === LEGACY_ORIGIN;
}
