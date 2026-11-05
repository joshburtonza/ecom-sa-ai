import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {legacyHomeScript} from '../worker/chrome-home.ts';
import {refundNotice} from './chrome/refund-policy.mjs';
import {parse, serialize} from 'parse5';
import {heroCarousel} from './chrome/hero-carousel.mjs';

const template = readFileSync('revamp/chrome/home.html', 'utf8');
if (!template.includes('<!--ESA_LEGACY_ROUTING-->')) throw new Error('Missing legacy routing slot');
if (!template.includes('<!--ESA_REFUND_POLICY-->')) throw new Error('Missing refund policy slot');
const html = template.replace('<!--ESA_HERO_CAROUSEL-->',heroCarousel()).replace('<!--ESA_LEGACY_ROUTING-->', `<script data-esa-legacy-routing>${legacyHomeScript()}</script>`)
  .replace('<!--ESA_REFUND_POLICY-->', `<section class="refund-band"><div class="esa-wrap">${refundNotice()}</div></section>`);
const document = parse(html);
function find(node, predicate) {
  if (predicate(node)) return node;
  for (const child of node.childNodes || []) {
    const match = find(child, predicate);
    if (match) return match;
  }
}
const byId = id => node => node.attrs?.some(attr => attr.name === 'id' && attr.value === id);
const main = find(document, byId('esa-content-home'));
const offers = find(main, byId('esa-offers-home'));
const strip = main.childNodes.find(node => node.attrs?.some(attr => attr.name === 'class' && attr.value === 'esa-value-strip'));
if (!offers || !strip || offers.parentNode !== main) throw new Error('Missing homepage pricing position');
// Keep visual, reading and keyboard order aligned: pricing follows the hero.
main.childNodes.splice(main.childNodes.indexOf(offers), 1);
main.childNodes.splice(main.childNodes.indexOf(strip) + 1, 0, offers);
mkdirSync('public/esa/chrome', {recursive:true});
writeFileSync('public/esa/chrome/home.txt', serialize(document));
console.log('Built the chrome ESA homepage on the existing backend; payment routes unchanged.');
