import { isSalesOrigin } from './site-origins';

export function nextWebinar(now = new Date()) {
  const local = new Date(now.getTime() + 2 * 3600_000);
  const day = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), 17));
  day.setUTCDate(day.getUTCDate() + (2 - local.getUTCDay() + 7) % 7);
  if (day.getTime() <= now.getTime()) day.setUTCDate(day.getUTCDate() + 7);
  return day.toISOString();
}
// A webinar seat number is the order people booked in for that session: the
// number of different email addresses registered for it up to this person's
// first registration, so booking twice keeps the same seat. It is only shown on
// the ticket; if it cannot be counted the registration still succeeds without one.
export async function webinarSeat(db: D1Database, eventAt: string, email: string): Promise<number | null> {
  try {
    const row = await db.prepare(`SELECT COUNT(DISTINCT email) AS seat FROM esa_sales_leads
      WHERE kind='webinar' AND event_at=? AND rowid <= (SELECT MIN(rowid) FROM esa_sales_leads WHERE kind='webinar' AND event_at=? AND email=?)`)
      .bind(eventAt, eventAt, email).first<{ seat: number }>();
    const seat = Number(row?.seat);
    return Number.isSafeInteger(seat) && seat > 0 ? seat : null;
  } catch {
    return null;
  }
}
const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), {
  status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
});
export async function handleSalesLead(request: Request, db: D1Database) {
  if (request.method !== 'POST') return json({ error: 'Use the registration form.' }, 405);
  const origin = request.headers.get('origin');
  const own = new URL(request.url).origin;
  const local = ['localhost', '127.0.0.1'].includes(new URL(own).hostname);
  if (!origin || !(isSalesOrigin(origin) || (local && origin === own))) return json({ error: 'Please submit from the ESA website.' }, 403);
  if (!request.headers.get('content-type')?.includes('application/json')) return json({ error: 'Invalid form submission.' }, 415);
  try {
    const reader = request.body?.getReader();
    const chunks: Uint8Array[] = []; let size = 0;
    if (reader) while (true) {
      const part = await reader.read(); if (part.done) break;
      size += part.value.byteLength;
      if (size > 8192) { await reader.cancel(); return json({ error: 'Please shorten your message.' }, 413); }
      chunks.push(part.value);
    }
    const bytes = new Uint8Array(size); let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    const value = JSON.parse(new TextDecoder().decode(bytes));
    if (!value || typeof value !== 'object' || Array.isArray(value)) return json({ error: 'Invalid form submission.' }, 400);
    const str = (key: string, max: number) => typeof value[key] === 'string' ? value[key].trim().slice(0, max) : '';
    const kind = str('kind', 20), name = str('name', 120), email = str('email', 254).toLowerCase();
    const phone = str('phone', 40), stage = str('stage', 50), budget = str('budget', 50), notes = str('notes', 1200);
    if (str('website', 100)) return json({ error: 'Unable to submit this form.' }, 400);
    if (!['consultation', 'webinar'].includes(kind) || name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\+?[\d ()-]{7,30}$/.test(phone) || value.contactConsent !== true)
      return json({ error: 'Add your name, valid email and phone number, and accept contact for this request.' }, 400);
    if (kind === 'consultation' && (!['idea', 'building', 'live', 'business'].includes(stage) || !['fixed-package', '15-20', '20-30', '30+', 'unsure'].includes(budget)))
      return json({ error: 'Choose your current stage and build package.' }, 400);
    const now = Date.now();
    const ip = request.headers.get('cf-connecting-ip') || 'local';
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(own + ip + new Date(now).toISOString().slice(0, 10)));
    const ipHash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
    const attribution: Record<string, string> = {};
    for (const key of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','fbclid','ttclid'])
      if (typeof value.attribution?.[key] === 'string') attribution[key] = value.attribution[key].slice(0, 300);
    const id = crypto.randomUUID(), eventAt = kind === 'webinar' ? nextWebinar() : null;
    // The insert condition enforces the hourly quota in the same database operation.
    const saved = await db.prepare(`INSERT INTO esa_sales_leads
      (id,kind,name,email,phone,stage,budget,notes,marketing_consent,consent_version,event_at,attribution,ip_hash,created_at,status)
      SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,'new'
      WHERE (SELECT COUNT(*) FROM esa_sales_leads WHERE ip_hash=? AND created_at>?) < 8`)
      .bind(id,kind,name,email,phone,stage,budget,notes,value.marketingConsent === true ? 1 : 0,'2026-10-01',eventAt,JSON.stringify(attribution),ipHash,now,ipHash,now-3600_000).run();
    if (!saved.meta.changes) return json({ error: 'Too many requests. Please try again later or contact us on WhatsApp.' }, 429);
    if (kind !== 'webinar') return json({ id, eventAt, message: 'Your enquiry is saved. ESA will contact you to discuss fit, scope and the next step.' }, 201);
    return json({ id, eventAt, seat: await webinarSeat(db, eventAt as string, email), message: 'Your registration is saved.' }, 201);
  } catch (error) {
    if (error instanceof SyntaxError) return json({ error: 'Invalid form submission.' }, 400);
    console.error('ESA lead registration unavailable');
    return json({ error: 'We could not save your request. Please try again or contact us on WhatsApp.' }, 503);
  }
}
