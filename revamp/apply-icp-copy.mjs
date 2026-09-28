// Exact copy migration across static HTML and its existing rendering sources.
// Deliberately excludes tracking, media, pricing configuration and legal terms.
import {readFileSync, writeFileSync, readdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const replacements=JSON.parse(readFileSync(new URL('./icp-copy.json',import.meta.url),'utf8'));
const files=['revamp/buy-copy.json','revamp/storefront.js','revamp/production.js','public/esa/app.js',
  ...readdirSync('public/esa').filter(f=>f.endsWith('.txt')&&f!=='terms.txt').map(f=>'public/esa/'+f)];
const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const output=new Map(files.map(f=>[f,readFileSync(f,'utf8')]));
for(const [from,to] of replacements.sort((a,b)=>b[0].length-a[0].length)){
 let count=0;
 for(const [file,source] of output){
  let next=source;
  for(const [a,b] of new Map([[from,to],[escape(from),escape(to)],[JSON.stringify(from).slice(1,-1),JSON.stringify(to).slice(1,-1)]])){
   if(next.includes(a)){count++;next=next.replaceAll(a,b);}
  }
  output.set(file,next);
 }
 assert.ok(count>0,`Copy not found: ${from}`);
}
for(const [file,next] of output)if(next!==readFileSync(file,'utf8'))writeFileSync(file,next);
console.log('Updated public copy and matching render sources; no regeneration.');
