// Local review only. Uses the built Worker routes, public files and a local
// catalogue snapshot. Never connects to production payments or databases.
import {createServer} from 'node:http';
import {readFileSync, statSync} from 'node:fs';
import {resolve, extname, sep} from 'node:path';
import worker from '../dist/server/index.js';
const root = resolve('public');
const prices = JSON.parse(readFileSync('revamp/prices.json', 'utf8'));
const products = Object.entries(prices).filter(([tier]) => !['store-management','mastermind'].includes(tier))
  .map(([tier,amount]) => ({tier,amount,provider:'stitch'}));
const types = {'.html':'text/html','.htm':'text/html','.txt':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.mp4':'video/mp4','.json':'application/json'};
function asset(pathname) {
  let path = resolve(root, '.' + decodeURIComponent(pathname));
  if (!path.startsWith(root + sep)) return new Response('Not found',{status:404});
  try {
    if (statSync(path).isDirectory()) path=resolve(path,'index.html');
    return new Response(readFileSync(path), {headers:{'content-type':types[extname(path)] || 'application/octet-stream'}});
  } catch { return new Response('Not found',{status:404}); }
}
const previewScript = `<script>
(() => {
 const originalFetch=window.fetch.bind(window);
 window.fetch=(input,options={})=>{
  const url=new URL(typeof input==='string'?input:input.url,location.href);
  const method=(options.method||input.method||'GET').toUpperCase();
  if(method!=='GET'&&method!=='HEAD')return Promise.resolve(Response.json({error:'Preview only. Payment and enquiry submission are disabled.'},{status:403}));
  if(url.hostname==='members.joinecomsa.co.za'&&url.pathname==='/api/buy')return originalFetch('/__preview/catalog'+url.search);
  if(url.origin!==location.origin)return Promise.reject(new Error('External requests are disabled in this preview.'));
  return originalFetch(input,options);
 };
 document.addEventListener('submit',event=>{event.preventDefault();event.stopImmediatePropagation();},true);
 document.addEventListener('DOMContentLoaded',()=>{
  const bar=document.createElement('div');
  bar.style.cssText='position:fixed;bottom:12px;left:12px;right:12px;z-index:2147483647;padding:12px 18px;border-radius:12px;background:#102e24;color:#fff;font:13px/1.5 Arial;box-shadow:0 4px 30px #0003;display:flex;flex-wrap:wrap;gap:10px;align-items:center';
  bar.innerHTML='<strong>PREVIEW · Not published</strong><span>Current prices shown. New amounts pending. Payments disabled.</span><a style="color:#cbfa6b" href="/__review/">Review notes</a><a style="color:white" href="/">Home</a><a style="color:white" href="/buy/">Packages</a><a style="color:white" href="/terms/">Terms</a><a style="color:white" href="/store-build/">Business in a Box</a>';
  document.body.append(bar);
  document.querySelectorAll('form').forEach(form=>{form.querySelectorAll('button[type="submit"]').forEach(button=>{button.textContent='Preview — payments disabled';button.addEventListener('click',event=>{event.preventDefault();event.stopImmediatePropagation();},true);});});
  document.querySelectorAll('a[href^="https://ecomsa.store/"]').forEach(a=>a.href=new URL(a.href).pathname+new URL(a.href).search+new URL(a.href).hash);
  document.querySelectorAll('a[href^="https://joinecomsa.co.za/"]').forEach(a=>a.href=new URL(a.href).pathname+new URL(a.href).hash);
 });
})();
</script>`;
const env = {ESA_REVAMP_ENABLED:'true',ASSETS:{fetch:async request=>asset(new URL(request.url).pathname)}};
createServer(async(req,res)=>{
 try {
  const url=new URL(req.url,'http://127.0.0.1:8774');
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(403);res.end('Preview is read-only');return;}
  let response;
  if(url.pathname==='/__preview/catalog')response=url.searchParams.has('code')
   ? Response.json({error:'Discount codes cannot be applied in this review preview.'},{status:400})
   : Response.json({available:true,products});
  else if(url.pathname==='/__review/'||url.pathname==='/__review')response=new Response(readFileSync('.pricing-review/review.html'),{headers:{'content-type':'text/html'}});
  else if(url.pathname==='/__review/files.txt')response=new Response(readFileSync('.pricing-review/changed-files.txt'),{headers:{'content-type':'text/plain'}});
  else {
   const host=['/store-build','/store-build/','/webinar/','/growth-privacy/'].includes(url.pathname)?'joinecomsa.co.za':'ecomsa.store';
   if(url.pathname.startsWith('/esa/')&&!url.pathname.startsWith('/esa/cached/'))response=asset(url.pathname);
   else if(/\.(png|jpg|ico|webp|svg)$/.test(url.pathname)&&!url.pathname.startsWith('/esa/cached/'))response=asset(url.pathname);
   else response=await worker.fetch(new Request('https://'+host+url.pathname+url.search,{method:req.method}),env,{waitUntil(){}});
  }
  const headers=Object.fromEntries(response.headers);
  headers['cache-control']='no-store';
  headers['content-security-policy']="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; media-src 'self'; connect-src 'self'; form-action 'none'; frame-src 'none'";
  delete headers['content-length'];delete headers['content-encoding'];
  if(headers.location&&/^https:\/\/(ecomsa.store|joinecomsa.co.za)\//.test(headers.location)){const target=new URL(headers.location);headers.location=target.pathname+target.search;}
  if(headers['content-type']?.includes('text/html')){
   const html=(await response.text()).replace(/<head>/i,'<head>'+previewScript);
   res.writeHead(response.status,headers);res.end(req.method==='HEAD'?'':html);
  } else {res.writeHead(response.status,headers);res.end(req.method==='HEAD'?'':Buffer.from(await response.arrayBuffer()));}
 } catch(error){console.error(error.message);res.writeHead(500);res.end('Preview render failed');}
}).listen(8774,'127.0.0.1',()=>console.log('Pricing review: http://127.0.0.1:8774/__review/'));
