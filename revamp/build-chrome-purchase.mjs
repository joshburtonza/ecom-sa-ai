import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {transformSync} from 'esbuild';
import {storeBuildPage} from './chrome/store-build.mjs';
import {refundNotice, refundPolicy} from './chrome/refund-policy.mjs';

const root = 'public/esa/chrome';
const copy = JSON.parse(readFileSync('revamp/chrome/buy-copy.json','utf8'));
const esc = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Lucide icon paths, under the existing esa-lucide-license.txt.
const icons = JSON.parse(readFileSync('revamp/chrome/purchase-icons.json','utf8'));
const icon = name => icons[name];
const header = `<header class="purchase-header"><a class="purchase-brand" href="/" aria-label="Ecom SA home">ECOM<span>SA</span>${icon('arrow')}</a><nav aria-label="Main navigation"><a href="/buy/">Explore offers</a><a href="https://wa.me/27812705358">Talk to us</a><a class="purchase-login" href="https://members.joinecomsa.co.za/">Member login ${icon('arrow')}</a></nav></header>`;
const footer = `<footer class="purchase-footer"><span>ECOM SA &middot; Built for South African business.</span><nav aria-label="Footer"><a href="/terms/">Terms &amp; costs</a><a href="/refund-policy/">Refund policy</a><a href="https://wa.me/27812705358">Need help?</a></nav></footer>`;
const portrait = `<div class="checkout-preview"><img src="/esa/chrome/esa-joshua-clean.webp" alt="Joshua from Ecom SA" width="92" height="92"><div><strong>Build with people who do the work.</strong><span>E-commerce education and business services,<br>right here in South Africa.</span></div></div>`;
function shell(title,path,main,checkout=false) {
  if (path === '/buy/') main += `<section class="purchase-catalog">${refundNotice()}</section>`;
  return `<!doctype html><html lang="en-ZA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#f5f7f9"><title>${esc(title)} | Ecom SA</title><meta name="description" content="Choose your Ecom SA course, mentorship or business package. Review the full price and what's included before payment."><link rel="canonical" href="https://ecomsa.store${path}"><link rel="icon" href="/favicon.png">${checkout?'<meta name="robots" content="noindex,nofollow">':''}<link rel="preload" as="font" type="font/woff2" href="/esa/chrome/esa-manrope-regular.woff2" crossorigin><link rel="stylesheet" href="/esa/chrome/purchase.css?v=20261026-2"><script src="/esa/track.js?v=20260927" defer></script><script src="https://members.joinecomsa.co.za/storefront-traffic.js?v=20260929" defer></script><script src="/esa/chrome/purchase.js?v=20261026-stitch" defer></script></head><body class="esa-purchase"><a class="skip" href="#content">Skip to content</a>${header}<main id="content" tabindex="-1">${main}</main>${footer}</body></html>`;
}
const formSource = readFileSync('public/esa/checkout-community.txt','utf8').match(/<form class="member-payment-form"[\s\S]*?<\/form>/)?.[0];
if (!formSource) throw new Error('Checkout form source is missing');
const modernForm = form => form
  .replace('<label class="purchase-consent"><input type="checkbox" id="purchase-consent"', refundNotice()+'<label class="purchase-consent"><input type="checkbox" id="purchase-consent"')
  .replace('data-member-tier=','data-provider="stitch" data-member-tier=')
  .replace('minlength="2"','minlength="3"')
  .replace(/Continue to Yoco[^<]*(?:<span[^>]*>[^<]*<\/span>)?/,'Continue to Stitch')
  .replace('Card details are entered securely on Yoco. You will return to the Ecom SA members site after payment.','Payment opens securely on Stitch. Your confirmation follows after verified payment.')
  .replace('<p class="fine">Payment opens','<p class="fine" data-provider-note>Payment opens');

mkdirSync(root,{recursive:true});
writeFileSync(`${root}/refund-policy.txt`,shell('Refund policy','/refund-policy/',refundPolicy));
writeFileSync(`${root}/done-for-you.txt`,shell('Your store, built for you','/done-for-you/',storeBuildPage(icon, refundNotice)).replace('class="esa-purchase"','class="esa-purchase esa-dfy"'));
for (const tier of ['community','store','complete','ads']) {
  const source = readFileSync(`public/esa/checkout-${tier}.txt`,'utf8');
  let main = source.match(/<main[^>]*>([\s\S]*?)<\/main>/)?.[1];
  if (!main) throw new Error(`Missing ${tier} checkout`);
  main = main.replace(/<a class="text-link"[^>]*>[^<]*<\/a>/,'<a class="text-link" href="/buy/">&larr; Explore all offers</a>')
    .replace('<details class="checkout-inclusions">',portrait+'<details class="checkout-inclusions">')
    .replace(/<form class="member-payment-form"[\s\S]*?<\/form>/,modernForm);
  writeFileSync(`${root}/checkout-${tier}.txt`,shell(tier==='community'?'Community membership':'Your Ecom SA checkout',`/checkout/${tier}/`,main,true));
}

const offers = [
  {tier:'store-review',name:'Store Review',label:'Know what to fix',icon:'store',description:'Get Josh to review your store, with direct WhatsApp contact for your review.',period:'Once off. One store review.',points:['Feedback on your store','Clear next steps','WhatsApp Josh after payment']},
  {tier:'community',name:'Community membership',label:'Join the community',icon:'users',description:'Lessons, store tools and the ESA community, with one payment for membership.',period:'Once off. No monthly membership fee.',points:['Member dashboard and lessons','Discord and WhatsApp community','Existing membership terms unchanged']},
  {tier:'mentorship',name:'Mentorship',label:'Learn with support',icon:'users',description:'A month in the member workspace, with lessons and the community alongside you.',period:'Per month. Renew manually, no automatic charge.',points:['Member dashboard and lessons','Discord and WhatsApp community','One month of access']},
  {tier:'course',name:'Digital course',label:'Learn at your pace',icon:'book',description:'The lessons, on their own. Work through the material in your own time.',period:'Once off. The course stays yours.',points:['Access to My Courses','Learn using your member login','No mentorship or community included']},
  {tier:'store',name:'Store build',label:'Done for you',icon:'store',description:'Your Shopify store, built and handed over in your own account.',period:'Once off. Full package price, no deposit.',points:['Products, pages and navigation','Payments and shipping setup','Store handover and walkthrough']},
  {tier:'store-5000',name:'R5,000 store build',label:'R5,000 build package',icon:'store',description:'Your store build package, starting from your brand and product brief.',period:'Once off. Full package price, no deposit.',points:['Your brand and product brief','Service confirmation by email','Member dashboard sold separately']},
  {tier:'launch',name:'Launch a Business',label:'Business launch',icon:'arrow',description:'The Launch a Business package, paid in one full amount.',period:'Once off. Full package price, no deposit.',points:['One flat package payment','Service confirmation by email','Next steps sent after payment']},
];
const offerCards = offers.map(offer=>`<li class="purchase-offer${offer.tier==='mentorship'?' purchase-offer-featured':''}"><div class="purchase-offer-top"><span>${esc(offer.label)}</span>${icon(offer.icon)}</div><h2>${esc(offer.name)}</h2><p class="purchase-offer-description">${esc(offer.description)}</p><p class="purchase-offer-price" data-tier-price="${offer.tier}">Checking price</p><p class="purchase-period">${esc(offer.period)}</p><ul class="purchase-points">${offer.points.map(p=>`<li>${icon('check')}<span>${esc(p)}</span></li>`).join('')}</ul><a class="purchase-button" href="/buy/${offer.tier}/">View ${esc(offer.name.toLowerCase())} ${icon('arrow')}</a></li>`).join('');
writeFileSync(`${root}/buy.txt`,shell('Find your next step','/buy/',`<section class="purchase-intro"><p class="eyebrow">Ecom SA / Your next step</p><h1>Build your online business.</h1><p>Learn it yourself, get support as you go, or let our team handle the build. Choose the help you need.</p></section><section class="purchase-catalog" aria-label="Ecom SA offers"><ul class="purchase-offers">${offerCards}</ul><p class="purchase-note" data-catalog-status role="status"></p><div class="purchase-guidance"><img src="/esa/chrome/esa-joshua-clean.webp" alt="Joshua from Ecom SA" width="140" height="88"><div><h2>Not sure which way to go?</h2><p>Tell us where you are now. We will help you choose the right next step.</p></div><a class="purchase-button" href="https://wa.me/27812705358">Talk to the team ${icon('arrow')}</a></div><p class="purchase-note">Shopify subscriptions, apps, stock and advertising spend are separate. A store build or course does not guarantee sales or profit. Existing once-off community members keep their access.</p></section>`));

for (const offer of offers) {
  if (offer.tier === 'community') continue; // Uses the existing once-off checkout and inclusions.
  const tier = offer.tier, detail = copy[tier];
  const sections = detail.sections.map(section=>`<section class="value-group"><h3>${esc(section.title)}</h3><ul class="value-items">${section.items.map(item=>`<li><strong>${esc(item.label)}</strong>${item.detail?`<p>${esc(item.detail)}</p>`:''}</li>`).join('')}</ul></section>`).join('');
  let form = modernForm(formSource,'stitch').replace('data-member-tier="community"',`data-member-tier="${tier}"`).replace('minlength="2"','minlength="3"').replace('maxlength="25" minlength="7" required','maxlength="25" minlength="7"').replace('WhatsApp number<input','WhatsApp number (optional)<input');
  if (!['mentorship','course'].includes(tier)) form=form.replace('Your purchase confirmation and sign-in code go here.','Your service confirmation and next steps go here.');
  const main = `<section class="checkout member-checkout"><div class="wrap member-checkout-grid"><div class="checkout-details"><a class="text-link" href="/buy/">&larr; Explore all offers</a><p class="eyebrow">Ecom SA / ${esc(detail.eyebrow)}</p><h1>${esc(detail.headline)}</h1><div class="offer-price"><strong data-tier-price="${tier}">Checking price</strong><span>${tier==='mentorship'?'per month':'once off'}</span></div><p class="lead">${esc(detail.blurb)}</p>${portrait}<details class="checkout-inclusions"><summary>Everything included</summary><div class="value-stack">${sections}${detail.note?`<p class="notice">${esc(detail.note)}</p>`:''}</div></details></div>${form}</div></section>`;
  writeFileSync(`${root}/buy-${tier}.txt`,shell(offer.name,`/buy/${tier}/`,main,true));
}

// Use the existing quote, coupon and checkout functions, without the old SPA shell.
const storefront = readFileSync('revamp/storefront.js','utf8');
const pricing = storefront.slice(0,storefront.indexOf('function valueStack('));
const checkout = storefront.slice(storefront.indexOf('async function setupMemberCheckout('),storefront.indexOf('function storefrontHtml('));
const init = readFileSync('revamp/chrome/purchase-init.js','utf8');
writeFileSync(`${root}/purchase.js`,`(() => {\n${pricing}\n${checkout}\n${init}\n})();\n`);
mkdirSync('public/esa/cached',{recursive:true});
writeFileSync('public/esa/cached/purchase-pay-later.js',transformSync(readFileSync(`${root}/purchase.js`,'utf8'),{minify:true,target:'es2020'}).code);
console.log('Built chrome purchase catalog and nine checkout pages; prices and coupons remain server-controlled.');
