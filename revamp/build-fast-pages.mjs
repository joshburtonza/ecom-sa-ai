// Publish the approved public pages as assets, keeping payment APIs on the Worker.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
const pages={home:'index.html',community:'community/index.html',mastermind:'mastermind/index.html','done-for-you':'done-for-you.html',contact:'contact/index.html',terms:'terms/index.html','checkout-community':'checkout/community/index.html','checkout-mastermind':'checkout/mastermind/index.html','checkout-mentorship':'checkout/mentorship/index.html','checkout-store':'checkout/store/index.html','checkout-complete':'checkout/complete/index.html','checkout-ads':'checkout/ads/index.html'};
// Keep the server-rendered first view rather than replacing it and refetching its media.
const scriptPath='public/esa/app.js';
let script=readFileSync(scriptPath,'utf8');
// Keep the historical SPA checkout on the same provider logic as the chrome pages.
const storefront=readFileSync('revamp/storefront.js','utf8');
for(const [start,end] of [['const MEMBERS_BUY_URL','function valueStack('],['function memberCheckout(','function storefrontHtml(']]) {
 const a=script.indexOf(start),b=script.indexOf(end,a),c=storefront.indexOf(start),d=storefront.indexOf(end,c);
 if([a,b,c,d].some(index=>index<0))throw new Error('Missing shared checkout source boundary');
 script=script.slice(0,a)+storefront.slice(c,d)+script.slice(b);
}
const stitchForm=html=>html.replaceAll('Continue to Yoco ${arrow}', 'Continue to Stitch ${arrow}')
 .replaceAll('Card details are entered securely on Yoco. You will return to the Ecom SA members site after payment.', 'Payment opens securely on Stitch. Your confirmation follows after verified payment.');
script=stitchForm(script);
if(!script.includes("main.dataset.staticRoute!==route"))script=script.replace('main.innerHTML=paymentReturn?',"if(!initial||main.dataset.staticRoute!==route)main.innerHTML=paymentReturn?");
script=script.replaceAll('preload="metadata"','preload="none"');
writeFileSync(scriptPath,script);
let css=['style.css','storefront.css','mobile.css'].map(file=>readFileSync('public/esa/'+file,'utf8')).join('\n').replaceAll("url('assets/", "url('/esa/assets/");
// Make the first paint use the final fonts, without a separate font waterfall or late swap.
for(const font of ['manrope-regular','manrope-bold','barlow-condensed-bold'])css=css.replace(`/esa/assets/fonts/${font}.woff2`,`data:font/woff2;base64,${readFileSync(`public/esa/assets/fonts/${font}.woff2`).toString('base64')}`);
for(const [route,path] of Object.entries(pages)){
 let html=readFileSync('public/esa/'+route+'.txt','utf8');
 if(['checkout-community','checkout-store','checkout-complete','checkout-ads'].includes(route))html=stitchForm(html).replace(/Continue to Yoco/g,'Continue to Stitch');
 html=html.replace(/<link rel="stylesheet" href="\/esa\/(?:style|storefront|mobile)\.css[^\"]*">/g,'');
 html=html.replace('</head>',`<style data-esa-critical>${css}</style><link rel="preconnect" href="https://members.joinecomsa.co.za"></head>`);
 html=html.replace('<main id="content"',`<main data-static-route="${route}" id="content"`);
 html=html.replace(/<script src="\/esa\/app.js[^\"]*"><\/script>/,'<script src="/esa/app.js?v=20261026-stitch" defer></script>');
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
