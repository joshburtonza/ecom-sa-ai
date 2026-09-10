// Refresh only checkout and policy content, preserving approved assets/design.
import {readFileSync,writeFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const payment=read('payments.js').replace('PAYMENT PREVIEW · LIVE PAYMENTS DISABLED','SECURE YOCO CHECKOUT');
const old=read('../public/esa/app.js');
const start=old.indexOf('/* Local proposal.'),end=old.indexOf('// Production-only integration');
assert.ok(start>0&&end>start);
const boot="window.addEventListener('hashchange',render);render();setInterval(tick,1000);";
const tail=old.slice(old.lastIndexOf(boot));assert.ok(tail.startsWith(boot));
const program=payment+'\n'+old.slice(start,end)+read('production.js');
const context=vm.createContext({document:{getElementById(){return {};}}});vm.runInContext(program,context);
const paths=vm.runInContext('releasePaths',context);
for(const route of ['checkout-community','checkout-mastermind','terms']){
 const body=vm.runInContext(route==='terms'?'terms()':`checkout(${JSON.stringify(route.slice(9))})`,context).replace(/href="#([a-z-]+)"/g,(match,key)=>paths[key]?`href="${paths[key]}"`:match);
 const file=new URL('../public/esa/'+route+'.txt',import.meta.url),html=readFileSync(file,'utf8');
 assert.match(html,/<main id="content"/);
 writeFileSync(file,html.replace(/(<main id="content"[^>]*>)[\s\S]*?(<\/main>)/,(_m,a,b)=>a+body+b));
}
writeFileSync(new URL('../public/esa/app.js',import.meta.url),program+'\n'+tail);
console.log('Updated checkout fields, purchase instructions and privacy copy.');
