// Prepared for the approved revamp. Existing /mastermind/checkout is unchanged.
// Keys stay in runtime secrets. No success redirect can mark an order paid.
import { resolveWebhookSecret, setupPayments } from './payment-setup.ts';
import { PRIMARY_ORIGIN, isSalesOrigin } from './site-origins.ts';
import { handleSync, syncPaidOrder } from './member-sync.ts';
export interface PaymentEnv {
  DB?: any;
  YOCO_SECRET_KEY?: string;
  YOCO_WEBHOOK_SECRET?: string;
  ESA_PAYMENTS_MODE?: string;
  ESA_PAYMENT_ORIGIN?: string;
  ESA_TERMS_VERSION?: string;
  ESA_COMMUNITY_DISCORD_URL?: string;
  ESA_COMMUNITY_WHATSAPP_URL?: string;
  ESA_PAYMENT_CONFIG_KEY?: string;
  ESA_PAYMENT_SETUP_TOKEN?: string;
  ESA_PAYMENT_SETUP_EXPIRES?: string;
  ESA_CHECKOUTS_PAUSED?: string;
  ESA_MEMBER_SYNC_KEY?: string;
}
const products = {
  mastermind: { amount: 39900, name: 'Ecom SA Mastermind' },
  community: { amount: 84900, name: 'Ecom SA Community Access' },
};
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const json = (data: unknown, status = 200, headers = {}) => Response.json(data, {
  status, headers: { 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', ...headers },
});
const error = (message: string, status = 400) => json({ error: message }, status);
function communityAccess(env: PaymentEnv) {
  try {
    const discord = new URL(env.ESA_COMMUNITY_DISCORD_URL || '');
    const whatsapp = new URL(env.ESA_COMMUNITY_WHATSAPP_URL || '');
    for (const link of [discord, whatsapp]) {
      if (link.protocol !== 'https:' || link.username || link.password || link.port || !/^\/[A-Za-z0-9_-]+\/?$/.test(link.pathname)) return null;
    }
    if (discord.hostname !== 'discord.gg' || whatsapp.hostname !== 'chat.whatsapp.com') return null;
    return { discord: discord.href, whatsapp: whatsapp.href };
  } catch { return null; }
}
export function paymentSchedule(now = Date.now()) {
  const sast = new Date(now + 7200000);
  const day = Date.UTC(sast.getUTCFullYear(), sast.getUTCMonth(), sast.getUTCDate());
  let session = day + ((3 - sast.getUTCDay() + 7) % 7) * 86400000 - 7200000;
  if (now >= session - 7200000) session += 7 * 86400000;
  return { session: new Date(session).toISOString(), cutoff: session - 7200000 };
}
function settings(env: PaymentEnv, requestOrigin: string) {
  const mode = env.ESA_PAYMENTS_MODE;
  const configuredOrigin = env.ESA_PAYMENT_ORIGIN || PRIMARY_ORIGIN;
  // Yoco must return to the host that owns this browser's checkout cookie.
  const origin = isSalesOrigin(requestOrigin) ? requestOrigin : configuredOrigin;
  const validMode = mode === 'test' || mode === 'live';
  const configured = !!(validMode && env.DB && env.YOCO_WEBHOOK_SECRET && env.ESA_TERMS_VERSION &&
    env.YOCO_SECRET_KEY?.startsWith(mode === 'live' ? 'sk_live_' : 'sk_test_') &&
    (mode !== 'live' || (isSalesOrigin(configuredOrigin) && isSalesOrigin(requestOrigin) && !env.ESA_TERMS_VERSION.startsWith('draft'))));
  return { mode, origin, configured };
}
export async function verifyYoco(raw: string, headers: Headers, secret: string, now: number) {
  try {
    const id = headers.get('webhook-id'), stamp = headers.get('webhook-timestamp');
    if (!id || !stamp || !/^\d+$/.test(stamp) || Math.abs(now / 1000 - Number(stamp)) > 180) return false;
    if (!secret.startsWith('whsec_')) return false;
    const key = await crypto.subtle.importKey('raw', Uint8Array.from(atob(secret.slice(6)), c => c.charCodeAt(0)),
      { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    const content = new TextEncoder().encode(`${id}.${stamp}.${raw}`);
    for (const signature of (headers.get('webhook-signature') || '').split(' ')) {
      if (!signature.startsWith('v1,')) continue;
      try {
        if (await crypto.subtle.verify('HMAC', key, Uint8Array.from(atob(signature.slice(3)), c => c.charCodeAt(0)), content)) return true;
      } catch { /* Try other signatures during key rotation. */ }
    }
  } catch { /* Invalid configuration or payload: fail closed. */ }
  return false;
}
async function limitedBody(request: Request, max: number) {
  if (Number(request.headers.get('content-length')) > max) throw new Error('size');
  const reader = request.body?.getReader();
  if (!reader) return '';
  const decoder = new TextDecoder(); let size = 0, raw = '';
  while (true) {
    const { value, done } = await reader.read(); if (done) break;
    size += value.length;
    if (size > max) { await reader.cancel(); throw new Error('size'); }
    raw += decoder.decode(value, { stream: true });
  }
  return raw + decoder.decode();
}
export async function handlePayments(request: Request, env: PaymentEnv, send = fetch, now = Date.now()): Promise<Response> {
  const url = new URL(request.url), path = url.pathname;
  if(path === '/api/payments/member-sync') return handleSync(request,env);
  if (path === '/api/payments/setup') return setupPayments(request,env,send);
  env = await resolveWebhookSecret(env);
  const { mode, origin, configured } = settings(env, url.origin);
  const owner = request.headers.get('cookie')?.match(/(?:^|;\s*)esa_checkout=([^;]+)/)?.[1];
  const validOwner = !!owner && uuid.test(owner);
  if (path === '/api/payments/config' && request.method === 'GET') {
    const session = validOwner ? owner : crypto.randomUUID();
    return json({ ready: configured && env.ESA_CHECKOUTS_PAUSED !== 'true', mode: mode === 'live' ? 'live' : 'test', termsVersion: env.ESA_TERMS_VERSION || 'draft-2026-09-07',
      products: ['mastermind'], productReady: { mastermind: configured,
        community: false }, schedule: paymentSchedule(now) }, 200,
    { 'set-cookie': `esa_checkout=${session}; HttpOnly; SameSite=Lax; Path=/api/payments; Max-Age=86400${origin.startsWith('https:') ? '; Secure' : ''}` });
  }
  if (!configured) return error('Payment setup is not ready yet. No payment has been taken.', 503);
  const db = env.DB;
  if (path === '/api/payments/yoco-webhook' && request.method === 'POST') {
    let raw; try { raw = await limitedBody(request, 65536); } catch { return error('Payload too large', 413); }
    if (!await verifyYoco(raw, request.headers, env.YOCO_WEBHOOK_SECRET!, now)) return error('Invalid signature', 403);
    let event; try { event = JSON.parse(raw); } catch { return error('Invalid JSON'); }
    if (event.type !== 'payment.succeeded') return json({ received: true });
    const p = event.payload;
    if (typeof event.id !== 'string' || typeof p?.id !== 'string' || typeof p?.metadata?.checkoutId !== 'string') return error('Invalid event');
    const order = await db.prepare('SELECT * FROM esa_payment_orders WHERE checkout_id = ?').bind(p.metadata.checkoutId).first();
    if (!order) return error('Order not recorded yet', 503); // Retry if webhook raced checkout creation.
    if (p.amount !== order.amount || p.currency !== 'ZAR' || p.mode !== order.mode || p.status !== 'succeeded') return error('Payment mismatch', 409);
    if (order.payment_id && order.payment_id !== p.id) return error('Payment conflict', 409);
    const late = order.product === 'mastermind' && now >= Date.parse(order.session) - 7200000;
    await db.batch([
      db.prepare('INSERT OR IGNORE INTO esa_payment_events (id, order_id, received_at) VALUES (?, ?, ?)').bind(event.id, order.id, now),
      db.prepare("UPDATE esa_payment_orders SET state = 'paid', payment_id = ?, paid_at = COALESCE(paid_at, ?), fulfilment = CASE WHEN state = 'paid' THEN fulfilment ELSE ? END WHERE id = ? AND (payment_id IS NULL OR payment_id = ?)")
        .bind(p.id, now, late ? 'review-session' : 'pending', order.id, p.id),
    ]);
    if(!await syncPaidOrder(env,order.id,send))return error('Payment recorded; access delivery will retry',503);
    return json({ received: true });
  }
  if (path === '/api/payments/status' && request.method === 'GET') {
    if (!validOwner) return error('Checkout session expired', 401);
    const id = url.searchParams.get('order');
    const row = await db.prepare('SELECT product, state, amount, session, mode, fulfilment FROM esa_payment_orders WHERE id = ? AND owner = ?').bind(id, owner).first();
    if (!row) return error('Order not found', 404);
    // Never place invitations in public config, a bundle, or a redirect URL.
    // Only the purchasing browser and a verified live community order get them.
    const access = mode === 'live' && row.mode === 'live' && row.state === 'paid' && row.product === 'community'
      ? communityAccess(env) : null;
    const booking = mode === 'live' && row.mode === 'live' && row.state === 'paid' && row.product === 'mastermind'
      ? communityAccess(env)?.whatsapp : null;
    return json({ ...row, ...(access ? { access } : {}), ...(booking ? {bookingWhatsApp:booking} : {}) });
  }
  if (path !== '/api/payments/checkout') return error('Not found', 404);
  if (env.ESA_CHECKOUTS_PAUSED === 'true') return error('Checkout is temporarily unavailable. Please try again later.',503);
  if (request.method !== 'POST') return error('Use POST', 405);
  if (!validOwner || request.headers.get('origin') !== origin || !request.headers.get('content-type')?.startsWith('application/json')) return error('Reload checkout and try again', 403);
  let input; try { input = JSON.parse(await limitedBody(request, 4096)); } catch { return error('Invalid checkout request'); }
  if (input.product === 'community') return json({error:'Membership payments now use Stitch. Open https://ecomsa.store/checkout/community/ to continue.',checkoutUrl:'https://ecomsa.store/checkout/community/'},409);
  if (input.product === 'mentorship') return error('Automatic mentorship billing needs a separate provider.', 409);
  if (!Object.hasOwn(products, input.product)) return error('This offer does not use Yoco');
  if (input.product === 'community' && mode === 'live' && !communityAccess(env)) return error('Community access setup is not ready. No payment has been taken.', 503);
  if (input.acceptTerms !== true || input.termsVersion !== env.ESA_TERMS_VERSION) return error('Please read and accept the current terms');
  if (!uuid.test(input.requestId || '')) return error('Invalid request ID');
  if (typeof input.email !== 'string' || input.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) return error('Enter a valid email address');
  if(typeof input.name!=='string'||input.name.trim().length<2||input.name.length>100||/[\x00-\x1f\x7f]/.test(input.name))return error('Enter your full name');
  if(typeof input.whatsapp!=='string'||input.whatsapp.length>25||!/^\+?[0-9 ()-]+$/.test(input.whatsapp.trim())||input.whatsapp.replace(/\D/g,'').length<7||input.whatsapp.replace(/\D/g,'').length>15)return error('Enter a valid WhatsApp number');
  const product = products[input.product as keyof typeof products];
  const orderId = input.requestId;
  let order = await db.prepare('SELECT * FROM esa_payment_orders WHERE id = ?').bind(orderId).first();
  if (order && (order.owner !== owner || order.product !== input.product || order.mode !== mode || order.terms_version !== env.ESA_TERMS_VERSION || order.email !== input.email.trim().toLowerCase())) return error('Checkout request changed. Reload and try again.', 409);
  if(order?.buyer_name && (order.buyer_name!==input.name.trim() || (order.whatsapp||'')!==(input.whatsapp?.trim()||'')))return error('Buyer details changed. Reload checkout and try again.',409);
  if (order?.state === 'paid') return json({ orderId, paid: true });
  if (order?.product === 'mastermind' && now >= Date.parse(order.session) - 7200000) return error('Booking has closed for that Wednesday. Reload to book the next session.', 409);
  if (order?.redirect_url) return json({ orderId, redirectUrl: order.redirect_url });
  if (!order) {
    const schedule = paymentSchedule(now);
    if (input.product === 'mastermind' && input.session !== schedule.session) return error('The booking date changed. Reload to see the next Wednesday.', 409);
    const recent = await db.prepare('SELECT count(*) AS total FROM esa_payment_orders WHERE owner = ? AND created_at > ?').bind(owner, now - 600000).first();
    if (recent.total >= 5) return error('Please wait before starting another checkout.', 429);
    const session = input.product === 'mastermind' ? schedule.session : null;
    const body = JSON.stringify({ amount: product.amount, currency: 'ZAR', clientReferenceId: orderId,
      successUrl: `${origin}/#payment-return-${orderId}`, cancelUrl: `${origin}/#payment-cancelled-${orderId}`, failureUrl: `${origin}/#payment-failed-${orderId}`,
      metadata: { orderId, product: input.product, name: product.name, session, termsVersion: env.ESA_TERMS_VERSION } });
    await db.prepare("INSERT OR IGNORE INTO esa_payment_orders (id, owner, product, email, amount, mode, session, terms_version, accepted_at, created_at, state, request_json, fulfilment, buyer_name, whatsapp) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, 'unpaid', ?, ?)")
      .bind(orderId, owner, input.product, input.email.trim().toLowerCase(), product.amount, mode, session, env.ESA_TERMS_VERSION, now, now, body,input.name.trim(),input.whatsapp?.trim()||null).run();
    order = await db.prepare('SELECT * FROM esa_payment_orders WHERE id = ?').bind(orderId).first();
    if (order.owner !== owner || order.product !== input.product || order.email !== input.email.trim().toLowerCase()) return error('Checkout conflict', 409);
  }
  try {
    const result = await send('https://payments.yoco.com/api/checkouts', { method: 'POST',
      headers: { authorization: `Bearer ${env.YOCO_SECRET_KEY}`, 'content-type': 'application/json', 'idempotency-key': orderId },
      body: order.request_json, signal: AbortSignal.timeout(15000) });
    if (!result.ok) return error('Yoco could not open. Please try again.', 502);
    const checkout = await result.json() as any;
    const redirect = new URL(checkout.redirectUrl);
    if (redirect.protocol !== 'https:' || redirect.hostname !== 'c.yoco.com' || redirect.username || redirect.password ||
        typeof checkout.id !== 'string' || checkout.amount !== product.amount || checkout.currency !== 'ZAR' || checkout.processingMode !== mode) return error('Unexpected payment response', 502);
    await db.prepare('UPDATE esa_payment_orders SET checkout_id = ?, redirect_url = ? WHERE id = ?')
      .bind(checkout.id, redirect.href, orderId).run();
    return json({ orderId, redirectUrl: redirect.href });
  } catch { return error('Checkout could not open. Please try again.', 502); }
}
