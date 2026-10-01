// Private server-to-server delivery. Never trust browser success redirects.
export const SALES_SYNC = 'https://joinecomsa.co.za/api/payments/member-sync';
export const MEMBER_SYNC = 'https://members.joinecomsa.co.za/api/payment-access';
export async function signature(secret: string, path: string, stamp: string, raw: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), {name:'HMAC',hash:'SHA-256'}, false, ['sign']);
  return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(`${path}\n${stamp}\n${raw}`))),n=>n.toString(16).padStart(2,'0')).join('');
}
export async function authenticated(request: Request, raw: string, secret?: string) {
  const stamp=request.headers.get('x-esa-time')||'', supplied=request.headers.get('x-esa-signature')||'';
  if(!secret || secret.length<32 || !/^\d{13}$/.test(stamp) || Math.abs(Date.now()-Number(stamp))>180000 || !/^[a-f0-9]{64}$/.test(supplied))return false;
  const expected=await signature(secret,new URL(request.url).pathname,stamp,raw);
  let different=0;for(let i=0;i<expected.length;i++)different|=expected.charCodeAt(i)^supplied.charCodeAt(i);
  return different===0;
}
export async function postSigned(url: string, body: unknown, secret: string, send=fetch) {
  const raw=JSON.stringify(body),stamp=String(Date.now());
  // Workers supports manual/follow only. Callers reject non-OK responses;
  // manual preserves that refusal without forwarding signed data.
  return send(url,{method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),headers:{'content-type':'application/json','x-esa-time':stamp,'x-esa-signature':await signature(secret,new URL(url).pathname,stamp,raw)},body:raw});
}
export async function syncPaidOrder(env: any, id: string, send=fetch) {
  if(!env.ESA_MEMBER_SYNC_KEY)return false;
  const order=await env.DB.prepare("SELECT id,email,buyer_name,whatsapp,product,amount,payment_id,paid_at,session,fulfilment FROM esa_payment_orders WHERE id=? AND state='paid' AND mode='live' AND member_synced_at IS NULL AND buyer_name IS NOT NULL").bind(id).first();
  if(!order)return true;
  try {
    const response=await postSigned(MEMBER_SYNC,order,env.ESA_MEMBER_SYNC_KEY,send);
    if(!response.ok)return false;
    await env.DB.prepare('UPDATE esa_payment_orders SET member_synced_at=? WHERE id=?').bind(Date.now(),id).run();
    return true;
  }catch{return false;}
}
export async function handleSync(request: Request, env: any) {
  const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'cache-control':'no-store'}});
  if(request.method!=='POST')return reply({error:'Method not allowed'},405);
  let raw='';const reader=request.body?.getReader();let size=0;
  if(reader){const decoder=new TextDecoder();while(true){const part=await reader.read();if(part.done)break;size+=part.value.length;if(size>4096){await reader.cancel();return reply({error:'Too large'},413);}raw+=decoder.decode(part.value,{stream:true});}raw+=decoder.decode();}
  if(!await authenticated(request,raw,env.ESA_MEMBER_SYNC_KEY))return reply({error:'Unauthorized'},401);
  let body:any;try{body=JSON.parse(raw);}catch{return reply({error:'Invalid body'},400);}
  if(body.action==='sales-leads')return reply({leads:(await env.DB.prepare('SELECT id,kind,name,email,phone,stage,budget,notes,marketing_consent,event_at,created_at,status FROM esa_sales_leads ORDER BY created_at DESC LIMIT 200').all()).results});
  if(body.action==='pending')return reply({orders:(await env.DB.prepare("SELECT id,email,buyer_name,whatsapp,product,amount,payment_id,paid_at,session,fulfilment FROM esa_payment_orders WHERE state='paid' AND mode='live' AND member_synced_at IS NULL AND buyer_name IS NOT NULL ORDER BY paid_at LIMIT 20").all()).results});
  if(body.action==='ack' && typeof body.id==='string'){
    await env.DB.prepare("UPDATE esa_payment_orders SET member_synced_at=? WHERE id=? AND state='paid' AND mode='live'").bind(Date.now(),body.id).run();return reply({ok:true});
  }
  return reply({error:'Invalid action'},400);
}
