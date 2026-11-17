import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {legacyHomeScript} from '../worker/chrome-home.ts';
import {refundNotice} from './chrome/refund-policy.mjs';
import {parse, parseFragment, serialize} from 'parse5';
import {heroCarousel} from './chrome/hero-carousel.mjs';
import {blackFridayEnd, blackFridayOffers} from './black-friday.mjs';

const template = readFileSync('revamp/chrome/home.html', 'utf8');
if (!template.includes('<!--ESA_LEGACY_ROUTING-->')) throw new Error('Missing legacy routing slot');
if (!template.includes('<!--ESA_REFUND_POLICY-->')) throw new Error('Missing refund policy slot');
const html = template.replace('<!--ESA_HERO_CAROUSEL-->',heroCarousel()).replace('<!--ESA_LEGACY_ROUTING-->', `<script data-esa-legacy-routing>${legacyHomeScript()}</script>`)
  .replace('<!--ESA_REFUND_POLICY-->', `<section class="section--tight" data-section="refund"><div class="wrap">${refundNotice().replace('class="refund-notice"', 'class="refund-notice refund chrome"')}</div></section>`)
  .replaceAll('<!--ESA_SALE_END-->', String(blackFridayEnd));
const document = parse(html);
const walk = node => [node, ...(node.childNodes || []).flatMap(walk)];
const attr = (node, name) => node.attrs?.find(item => item.name === name)?.value;
const main = walk(document).find(node => attr(node, 'id') === 'esa-content-home');
const offers = walk(main).find(node => attr(node, 'id') === 'esa-offers-home');
if (!offers || offers.parentNode !== main) throw new Error('Missing homepage offers');

// The order the owner set on 17 Nov 2026: who he is and the films in the hero,
// the three packages, the students' results, what happens after paying, the
// person behind it, then the reasons, the questions and the refund notice.
// Each section of the page names itself with data-section, so this check does
// not depend on how a section is styled.
const order = ['hero', 'offers', 'results', 'learning', 'meet', 'path', 'faq', 'refund', 'closing'];
const sections = main.childNodes.map(node => attr(node, 'data-section')).filter(Boolean);
if (sections.join(' ') !== order.join(' ')) throw new Error('Homepage sections are out of order: ' + sections.join(' | '));

// While the sale runs, the homepage buttons carry the same code as the Black
// Friday tiles on /buy/. Before this, a visitor who clicked a homepage button
// paid full price and one who clicked a tile did not. The sale lives in the
// button label and one line under it, not in a separate coloured box.
const percent = value => /^\d+%$/.test(value) ? value : null;
// A buy link is marked data-buy in the template. data-sale-prefix keeps words
// such as "Ready now? " in front of the sale label on that link.
for (const link of walk(offers).filter(node => node.tagName === 'a' && attr(node, 'data-buy') !== undefined)) {
  const href = attr(link, 'href');
  const sale = blackFridayOffers.find(([, path]) => path === href);
  if (!sale || !percent(sale[3])) continue;
  const siblings = link.parentNode.childNodes;
  const later = siblings.find(node => /esa-pay-later-button/.test(attr(node, 'class') || ''));
  link.attrs.push({name: 'data-sale-href', value: `${sale[1]}?code=${sale[2]}`});
  // With a Pay Later button beside it, the first button is the pay-in-full choice.
  link.attrs.push({name: 'data-sale-label', value: (attr(link, 'data-sale-prefix') || '') + (later ? `Claim ${sale[3]} off · Pay in full` : `Claim ${sale[3]} off until 30 November`)});
  // The cautious wording is the default. Where the members site lets this
  // package's sale price be paid over time, the homepage script swaps in the
  // second wording, the sale instalment and a Pay Later link that keeps the code.
  const tier = later && attr(later, 'data-pay-later');
  const both = tier ? ` data-sale-tier="${tier}" data-sale-code="${sale[2]}" data-sale-later-text="${sale[3]} off ends 30 November 2026. Pay in full or over time." data-sale-later-label="Pay over time · ${sale[3]} off"` : '';
  const [note] = parseFragment(`<p class="fine esa-sale-note" data-sale-end="${blackFridayEnd}"${both} hidden>${sale[3]} off ends 30 November 2026 when you pay in full.${later ? ' Pay Later is at the full price.' : ''}</p>`).childNodes;
  note.parentNode = link.parentNode;
  siblings.splice(siblings.indexOf(later || link) + 1, 0, note);
}

mkdirSync('public/esa/chrome', {recursive:true});
writeFileSync('public/esa/chrome/home.txt', serialize(document));
console.log('Built the chrome ESA homepage on the existing backend; payment routes unchanged.');
