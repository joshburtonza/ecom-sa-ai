import {readFileSync} from 'node:fs';
import {parse, serialize} from 'parse5';

const descendants = node => [node, ...(node.childNodes || []).flatMap(descendants)];

export function storeBuildPage(icon, refundNotice) {
  // Reuse the approved catalog cards rather than maintain a second package list.
  const catalog = descendants(parse(readFileSync('public/buy/index.html', 'utf8')));
  const cards = ['store-5000', 'launch', 'store'].map(tier => {
    const card = catalog.find(node => node.tagName === 'li' && descendants(node).some(child =>
      child.tagName === 'a' && child.attrs?.some(attr => attr.name === 'href' && attr.value === `/buy/${tier}/`)));
    if (!card) throw new Error(`Missing approved store package: ${tier}`);
    return serialize({nodeName: '#document-fragment', childNodes: [card]});
  }).join('');
  const whatsapp = 'https://wa.me/27812705358';
  // A store build is a bigger decision, so the first action is a chat with Josh.
  const talk = `${whatsapp}?text=${encodeURIComponent("Hi Josh, I'd like to talk about a store build before I buy.")}`;
  const faq = [
    ['Already an ESA student?', 'You can buy another package using the same email address. Check what your new package includes before paying.'],
    ['What do you need from me?', 'Your product and brand brief, plus working Shopify collaborator access. Never send your password or login codes.'],
    ['Who owns the store?', 'You do. The store is built in your own Shopify account, and you keep control of it.'],
    ['Is mentorship included?', 'We Build It includes 3 months of mentorship. We Build It and More includes 1 month. Full Make Over includes 3 months. Check each package for its full inclusions.'],
    ['When does work start?', 'After verified payment, working Shopify access and your complete brief. Confirm the scope and delivery timing with us before you buy.'],
    ['Already have a store?', 'Start with a <a href="/buy/store-review/">R300 store review</a>, or ask about <a href="/buy/store-management/">store management at R1,899 a month</a>. Store management is arranged through WhatsApp.'],
  ];
  return `<section class="dfy-hero"><div class="dfy-backdrop" aria-hidden="true"></div><div class="dfy-wrap dfy-hero-inner"><p class="eyebrow">Ecom SA / Done for you</p><h1>Your store.<br>Built for you.</h1><p class="lead">You bring the idea. We help with the build. Choose a store package, keep ownership of your Shopify account, and know what happens next.</p><div class="dfy-actions"><a class="purchase-button" href="${talk}">Talk to Josh first</a><a class="dfy-text-link" href="#store-packages">Compare store packages ${icon('arrow')}</a></div><ul class="dfy-signals"><li>${icon('store')}Your own Shopify account</li><li>${icon('check')}Clear package inclusions</li><li>${icon('users')}Help with your next step</li></ul></div></section>
  <section class="dfy-packages dfy-wrap" id="store-packages"><div class="dfy-section-heading"><div><p class="eyebrow">Choose your level of help</p><h2>One build.<br>A clearer start.</h2></div><p>Get the store built, or choose a package with help running it too. Compare what is included, then talk to Josh before you decide.</p></div><ul class="purchase-offers">${cards}</ul><p class="purchase-note" data-catalog-status role="status"></p><p class="purchase-note">Shopify subscriptions, apps, stock and advertising spend are separate. A store build does not guarantee sales or profit.</p></section>
  <section class="dfy-process" id="process"><div class="dfy-wrap"><p class="eyebrow">What happens next</p><h2>From your idea to your store.</h2><ol class="dfy-steps"><li><span>01 / Share your plan</span><h3>Tell us what you need.</h3><p>Choose your package and share your product and brand brief. We confirm the scope and the access needed.</p></li><li><span>02 / Get the build moving</span><h3>We handle the setup.</h3><p>Work starts after verified payment, working collaborator access and your complete brief. Your account stays yours.</p></li><li><span>03 / Know your next step</span><h3>Get a clear handover.</h3><p>See what has been built and how to use it. Use the support included in your package to keep moving.</p></li></ol></div></section>
  <section class="dfy-faq dfy-wrap"><div><p class="eyebrow">Before you choose</p><h2>A few things<br>worth knowing.</h2><p>Need help choosing? <a href="${whatsapp}">Talk to us before you pay.</a></p></div><div>${faq.map(([question,answer]) => `<details><summary>${question}</summary><p>${answer}</p></details>`).join('')}</div></section>
  <section class="dfy-closing dfy-wrap"><div><p class="eyebrow">Less stuck. More done.</p><h2>Ready for your next step?</h2><p>Choose the help you need. Keep the business yours.</p></div><div class="dfy-actions"><a class="purchase-button" href="${talk}">Talk to Josh first</a><a class="dfy-text-link" href="#store-packages">Choose my package ${icon('arrow')}</a></div></section><section class="dfy-wrap dfy-policy">${refundNotice()}</section>`;
}
