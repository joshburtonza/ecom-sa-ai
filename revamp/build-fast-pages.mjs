// Publish the approved public pages as assets, keeping payment APIs on the Worker.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
const pages={home:'index.html',community:'community/index.html',mastermind:'mastermind/index.html','done-for-you':'done-for-you.html',contact:'contact/index.html',terms:'terms/index.html','checkout-community':'checkout/community/index.html','checkout-mastermind':'checkout/mastermind/index.html','checkout-mentorship':'checkout/mentorship/index.html','checkout-store':'checkout/store/index.html','checkout-complete':'checkout/complete/index.html','checkout-ads':'checkout/ads/index.html'};
// Keep the server-rendered first view rather than replacing it and refetching its media.
const scriptPath='public/esa/app.js';
let script=readFileSync(scriptPath,'utf8');
if(!script.includes("main.dataset.staticRoute!==route"))script=script.replace('main.innerHTML=paymentReturn?',"if(!initial||main.dataset.staticRoute!==route)main.innerHTML=paymentReturn?");
script=script.replaceAll('preload="metadata"','preload="none"');
writeFileSync(scriptPath,script);
let css=['style.css','storefront.css','mobile.css'].map(file=>readFileSync('public/esa/'+file,'utf8')).join('\n').replaceAll("url('assets/", "url('/esa/assets/");
// Make the first paint use the final fonts, without a separate font waterfall or late swap.
for(const font of ['manrope-regular','manrope-bold','barlow-condensed-bold'])css=css.replace(`/esa/assets/fonts/${font}.woff2`,`data:font/woff2;base64,${readFileSync(`public/esa/assets/fonts/${font}.woff2`).toString('base64')}`);
for(const [route,path] of Object.entries(pages)){
 let html=readFileSync('public/esa/'+route+'.txt','utf8');
 html=html.replace(/<link rel="stylesheet" href="\/esa\/(?:style|storefront|mobile)\.css[^\"]*">/g,'');
 html=html.replace('</head>',`<style data-esa-critical>${css}</style><link rel="preconnect" href="https://members.joinecomsa.co.za"></head>`);
 html=html.replace('<main id="content"',`<main data-static-route="${route}" id="content"`);
 html=html.replace(/<script src="\/esa\/app.js[^\"]*"><\/script>/,'<script src="/esa/app.js?v=20261001-speed" defer></script>');
 html=html.replace(/(<video[^>]*data-intro-video[^>]*>)/g,m=>m.replace('preload="metadata"','preload="none"'));
 html=html.replace(/(<img[^>]*src="\/esa\/assets\/shopify-proof.png"[^>]*)(>)/,'$1 loading="lazy" decoding="async"$2');
 const file='public/'+path;mkdirSync(dirname(file),{recursive:true});writeFileSync(file,html);
 // Keep optimized legacy offers independently addressable after premium generation.
 const affordable=html.replaceAll('https://joinecomsa.co.za','https://ecomsa.store');
 mkdirSync('public/esa/affordable',{recursive:true});
 writeFileSync('public/esa/affordable/'+route+'.html',affordable);
 if(route==='community')writeFileSync('public/esa/community-landing.htm',html);
}
console.log('Prepared 12 direct static pages with inline styles; approved source pages and track.js unchanged.');
