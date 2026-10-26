import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import worker from '../dist/server/index.js';
const sqlite=new DatabaseSync(':memory:');
sqlite.exec(readFileSync('drizzle/0003_secret_karma.sql','utf8'));
const DB={prepare(sql){return {bind(...values){return {async run(){const r=sqlite.prepare(sql).run(...values);return {meta:{changes:Number(r.changes)}};}};}};}};
const root=resolve('public');
const env={DB,ESA_REVAMP_ENABLED:'true',ASSETS:{async fetch(req){const path=resolve(root,'.'+decodeURIComponent(new URL(req.url).pathname));if(!path.startsWith(root+'/')&&!path.startsWith(root+'\\'))return new Response('Not found',{status:404});try{const body=readFileSync(path);const type={'.js':'text/javascript','.html':'text/html','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.mp4':'video/mp4'}[extname(path)]||'application/octet-stream';return new Response(body,{headers:{'content-type':type}});}catch{return new Response('Not found',{status:404});}}}};
createServer(async(req,res)=>{try{
 const chunks=[];for await(const chunk of req)chunks.push(chunk);
 const host=process.argv.includes('--affordable')||req.headers['x-esa-preview-host']==='ecomsa.store'?'https://ecomsa.store':'http://127.0.0.1:4319';
 const request=new Request(host+req.url,{method:req.method,headers:req.headers,...(!['GET','HEAD'].includes(req.method)?{body:Buffer.concat(chunks)}:{})});
 let response;
 if(new URL(request.url).pathname.startsWith('/esa/')||new URL(request.url).pathname==='/favicon.png')response=await env.ASSETS.fetch(request);
 else response=await worker.fetch(request,env,{waitUntil(){}});
 res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
}catch(error){console.error(error.message);res.writeHead(500);res.end('Preview unavailable');}}).listen(4319,'127.0.0.1',()=>console.log('ESA preview: http://127.0.0.1:4319 (isolated test registrations)'));
