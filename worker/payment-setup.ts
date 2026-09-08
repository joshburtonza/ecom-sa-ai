import type { PaymentEnv } from './payments';
const json = (body: unknown, status = 200) => Response.json(body, {status, headers:{'cache-control':'no-store'}});
const bytes = (value: string) => Uint8Array.from(atob(value), c => c.charCodeAt(0));
const base64 = (value: Uint8Array) => btoa(String.fromCharCode(...value));
async function wrappingKey(env: PaymentEnv) {
  return crypto.subtle.importKey('raw', bytes(env.ESA_PAYMENT_CONFIG_KEY!), 'AES-GCM', false, ['encrypt','decrypt']);
}
export async function resolveWebhookSecret(env: PaymentEnv): Promise<PaymentEnv> {
  if (env.YOCO_WEBHOOK_SECRET || !env.DB || !env.ESA_PAYMENT_CONFIG_KEY) return env;
  try {
    const row = await env.DB.prepare('SELECT encrypted_secret FROM esa_payment_configuration WHERE mode = ? AND state = ?').bind(env.ESA_PAYMENTS_MODE, 'ready').first();
    if (!row?.encrypted_secret) return env;
    const [iv, ciphertext] = row.encrypted_secret.split('.');
    const clear = await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(iv),additionalData:new TextEncoder().encode(env.ESA_PAYMENTS_MODE)}, await wrappingKey(env), bytes(ciphertext));
    return {...env, YOCO_WEBHOOK_SECRET:new TextDecoder().decode(clear)};
  } catch { return env; }
}
export async function setupPayments(request: Request, env: PaymentEnv, send = fetch) {
  // Short-lived, server-only deployment bootstrap. Never returns any secret.
  if (request.method !== 'POST' || !env.ESA_PAYMENT_SETUP_TOKEN || Date.now() >= Date.parse(env.ESA_PAYMENT_SETUP_EXPIRES || '') || !Number.isFinite(Date.parse(env.ESA_PAYMENT_SETUP_EXPIRES || ''))) return json({error:'Not found'},404);
  const supplied = request.headers.get('authorization') || '';
  const digest = async (s:string) => new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
  const [a,b] = await Promise.all([digest(supplied),digest('Bearer '+env.ESA_PAYMENT_SETUP_TOKEN)]);
  if (a.reduce((n,v,i)=>n|(v^b[i]),0)) return json({error:'Not found'},404);
  const mode=env.ESA_PAYMENTS_MODE;
  if (!env.DB || !env.ESA_PAYMENT_CONFIG_KEY || !['test','live'].includes(mode || '') || !env.YOCO_SECRET_KEY?.startsWith('sk_'+mode+'_')) return json({error:'Incomplete configuration'},503);
  const ready=await resolveWebhookSecret(env);
  if (ready.YOCO_WEBHOOK_SECRET) return json({registered:true});
  const attempt=crypto.randomUUID();
  await env.DB.prepare('INSERT OR IGNORE INTO esa_payment_configuration (mode,state,attempt,created_at) VALUES (?,?,?,?)').bind(mode,'registering',attempt,Date.now()).run();
  const row=await env.DB.prepare('SELECT attempt FROM esa_payment_configuration WHERE mode = ?').bind(mode).first();
  if(row.attempt!==attempt)return json({error:'Registration already attempted; inspect provider before retrying'},409);
  const url='https://ecomsa.store/api/payments/yoco-webhook';
  try {
    const headers={authorization:'Bearer '+env.YOCO_SECRET_KEY,'content-type':'application/json'};
    const listing=await send('https://payments.yoco.com/api/webhooks',{headers,signal:AbortSignal.timeout(15000)});
    if(!listing.ok)return json({error:'Could not check existing webhooks',providerStatus:listing.status},502);
    const existing=await listing.json() as any;
    const entries=Array.isArray(existing)?existing:existing.subscriptions;
    if(!Array.isArray(entries))return json({error:'Unexpected webhook listing'},502);
    if(entries.some((e:any)=>e.url===url))return json({error:'An existing webhook requires its original signing configuration'},409);
    const reply=await send('https://payments.yoco.com/api/webhooks',{method:'POST',headers,body:JSON.stringify({name:'Ecom SA checkout confirmations',url}),signal:AbortSignal.timeout(15000)});
    if(!reply.ok)return json({error:'Webhook registration failed',providerStatus:reply.status},502);
    const result=await reply.json() as any;
    if(result.mode!==mode || result.url!==url || typeof result.id!=='string' || !result.secret?.startsWith('whsec_'))return json({error:'Unexpected webhook registration'},502);
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(mode)},await wrappingKey(env),new TextEncoder().encode(result.secret));
    await env.DB.prepare('UPDATE esa_payment_configuration SET state = ?, encrypted_secret = ?, webhook_id = ? WHERE mode = ? AND attempt = ?').bind('ready',base64(iv)+'.'+base64(new Uint8Array(encrypted)),result.id,mode,attempt).run();
    return json({registered:true});
  } catch { return json({error:'Registration outcome uncertain; inspect provider before retrying'},502); }
}
