// Local visual fixture only. No payment requests or analytics are sent.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve, extname, sep} from 'node:path';
import {purchaseAsset} from '../worker/purchase-routes.ts';
const root=resolve('public');
const amounts={'store-review':30000,community:104900,mentorship:104900,course:200000,store:250000,'store-5000':500000,launch:1500000};
const mime={'.txt':'text/html','.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg'};
createServer(async(req,res)=>{
  try {
    if(req.method!=='GET') {res.writeHead(405);return res.end('Visual preview only');}
    const url=new URL(req.url,'https://ecomsa.store');
    if(url.pathname==='/_preview/catalog') {res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({available:true,products:Object.entries(amounts).map(([tier,amount])=>({tier,amount,provider:'stitch'}))}));}
    const asset=url.pathname==='/'?'/esa/chrome/home.txt':purchaseAsset(url)||url.pathname.replace('/esa/cached/','/esa/perf/');
    const path=resolve(root,'.'+asset);
    if(!path.startsWith(root+sep)) {res.writeHead(403);return res.end();}
    const type=mime[extname(path)]||'application/octet-stream';
    let body=await readFile(path);
    if(type==='text/html'||type==='text/javascript') {
      body=body.toString().replaceAll('https://members.joinecomsa.co.za/api/buy','/_preview/catalog');
      if(type==='text/html') body=body.replace(/<script[^>]+src="[^"]*(?:track\.js|storefront-traffic)[^"]*"[^>]*><\/script>/g,'');
    }
    res.setHeader('Content-Type',type);res.end(body);
  } catch {res.writeHead(404);res.end('Not found');}
}).listen(58751,'127.0.0.1',()=>console.log('Store Review visual fixture: http://127.0.0.1:58751/buy/store-review/'));
