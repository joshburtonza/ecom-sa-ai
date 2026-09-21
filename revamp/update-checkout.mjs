// Regenerate public pages from the preserved design and storefront sources.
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
const copy=JSON.parse(read('buy-copy.json'));
const program=payment+'\n'+old.slice(start,end)+read('production.js')+'\nconst BUY_COPY = '+JSON.stringify(copy)+';\n'+read('storefront.js');
const context=vm.createContext({document:{getElementById(){return {};}}});vm.runInContext(program,context);
const paths=vm.runInContext('releasePaths',context);
for(const route of Object.keys(paths)){
 const expression=route.startsWith('checkout-')?`checkout(${JSON.stringify(route.slice(9))})`:`pages[${JSON.stringify(route)}]()`;
 const body=vm.runInContext(`storefrontHtml(${expression})`,context).replace(/href="#([a-z-]+)"/g,(match,key)=>paths[key]?`href="${paths[key]}"`:match);
 const file=new URL('../public/esa/'+route+'.txt',import.meta.url);
 let html=readFileSync(file,'utf8');
 assert.match(html,/<main id="content"/);
 html=html.replace(/(<main id="content"[^>]*>)[\s\S]*?(<\/main>)/,(_m,a,b)=>a+body+b);
 html=html.replaceAll('R1,999','R2,500').replace(/src="\/esa\/app.js(?:\?[^"]*)?"/g,'src="/esa/app.js?v=20260921-mobile-reading"');
 html=html.replace(/href="\/esa\/storefront.css(?:\?[^"]*)?"/g,'href="/esa/storefront.css?v=20260919-hero-benefits"');
 if(!html.includes('/esa/storefront.css'))html=html.replace('</head>','<link rel="stylesheet" href="/esa/storefront.css?v=20260919-price-notice"></head>');
 if(route==='home'&&!html.includes('rel="preload" as="image"'))html=html.replace('<meta name="viewport"','<link rel="preload" as="image" href="/esa/media/ecom-sa-intro-poster.jpg" fetchpriority="high"><meta name="viewport"');
 if(!html.includes('/esa/mobile.css'))html=html.replace('</head>','<link rel="stylesheet" href="/esa/mobile.css?v=20260919-mobile"></head>');
 html=html.replace(/href="\/esa\/mobile.css(?:\?[^"]*)?"/g,'href="/esa/mobile.css?v=20260921-mobile-reading"');
 if(route==='done-for-you')html=html.replace(/<meta name="description" content="[^"]*">/,'<meta name="description" content="Your Shopify store built and handed over. Done4U Store Build R2,500, Complete R4,999 and Launch Ads R1,000.">');
 writeFileSync(file,html.replace(/[\t ]+$/gm,''));
}
writeFileSync(new URL('../public/esa/app.js',import.meta.url),program+'\n'+tail);
console.log('Updated '+Object.keys(paths).length+' storefront pages and shared checkout script.');
