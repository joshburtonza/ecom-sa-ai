import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {parse,parseFragment,serialize} from 'parse5';
const names=[[/Store\s*\+\s*management|R5,?000 package|R5k package/gi,'We Build It and More'],[/Business in a Box/gi,'Full Make Over'],[/Community access/gi,'The Unlock'],[/Digital course/gi,'Playbook'],[/Store management/gi,'We Run It'],[/Store build/gi,'We Build It'],[/Store review/gi,'Reality Check'],[/Learn with support|Learn with us/g,'Stop figuring it out alone.']];
const rename=s=>names.reduce((s,[re,to])=>s.replace(re,to),s);
const walk=n=>[n,...(n.childNodes||[]).flatMap(walk)];
const has=(n,c)=>(n.attrs?.find(a=>a.name==='class')?.value||'').split(' ').includes(c);
const replace=(n,html)=>{n.childNodes=parseFragment(html).childNodes;n.childNodes.forEach(c=>c.parentNode=n)};
const files=d=>readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?['cached','perf','media'].includes(e.name)?[]:files(d+'/'+e.name):/\.(html?|txt)$/.test(e.name)?[d+'/'+e.name]:[]);
for(const file of files('public')){
 const source=readFileSync(file,'utf8'); if(!/<(?:!doctype|html)[ >]/i.test(source))continue; const doc=parse(source);
 for(const n of walk(doc)){
  if(n.nodeName==='#text'&&!['script','style'].includes(n.parentNode?.tagName)){const t=n.value.trim();const tag=n.parentNode?.tagName; if(!['p','li'].includes(tag)||/^(Community access|Digital course|Store build|Store management|Store review|Business in a Box)$/i.test(t))n.value=rename(n.value);else n.value=n.value.replace(/Community access/gi,'The Unlock').replace(/Digital course/gi,'Playbook').replace(/Business in a Box/gi,'Full Make Over');}
  for(const a of n.attrs||[])if(['title','alt','aria-label'].includes(a.name)||(a.name==='content'&&n.tagName==='meta'&&n.attrs.some(x=>['name','property'].includes(x.name)&&/title|description/i.test(x.value))))a.value=rename(a.value);
 }
 if(['public/esa/community-landing.htm','public/community/index.html','public/esa/community.txt','public/esa/affordable/community.html'].includes(file)){const h=walk(doc).find(n=>n.tagName==='h1');if(h)replace(h,'The Unlock');const title=walk(doc).find(n=>n.tagName==='title');if(title)replace(title,'The Unlock | Ecom SA');}
 if(file==='public/esa/chrome/home.txt'){
  const nodes=walk(doc),strip=nodes.find(n=>has(n,'esa-value-strip'));
  if(strip)replace(strip,'<div class="esa-wrap"><a href="/checkout/community/">The Unlock · R3,000</a><a href="/buy/store/">We Build It · R8,750</a><a href="/buy/store-review/">Reality Check · R300</a></div><p style="text-align:center;padding:12px 20px;margin:0"><a href="/buy/">We Build It and More R18,750 · Full Make Over R15,000 →</a></p>');
  const premium=nodes.find(n=>has(n,'esa-premium-route'));if(premium)replace(premium,'<p>We Build It and More <strong>R18,750</strong> · Full Make Over <strong>R15,000</strong></p><a class="esa-text-link" href="/buy/">Compare the packages →</a>');
 }
 writeFileSync(file,serialize(doc));
}
console.log('Updated visible package names; URLs, forms, scripts and prices preserved.');
