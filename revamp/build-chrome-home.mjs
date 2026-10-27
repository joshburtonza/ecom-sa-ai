import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {legacyHomeScript} from '../worker/chrome-home.ts';
import {refundNotice} from './chrome/refund-policy.mjs';

const template = readFileSync('revamp/chrome/home.html', 'utf8');
if (!template.includes('<!--ESA_LEGACY_ROUTING-->')) throw new Error('Missing legacy routing slot');
if (!template.includes('<!--ESA_REFUND_POLICY-->')) throw new Error('Missing refund policy slot');
const html = template.replace('<!--ESA_LEGACY_ROUTING-->', `<script data-esa-legacy-routing>${legacyHomeScript()}</script>`)
  .replace('<!--ESA_REFUND_POLICY-->', `<section class="refund-band"><div class="esa-wrap">${refundNotice()}</div></section>`);
mkdirSync('public/esa/chrome', {recursive:true});
writeFileSync('public/esa/chrome/home.txt', html);
console.log('Built the chrome ESA homepage on the existing backend; payment routes unchanged.');
