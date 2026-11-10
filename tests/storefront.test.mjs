import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../revamp/storefront.js', import.meta.url), 'utf8');
const copy = JSON.parse(readFileSync(new URL('../revamp/buy-copy.json', import.meta.url), 'utf8'));
const context = vm.createContext({pages:{home:()=>'',terms:()=>''},render(){},BUY_COPY:copy});
vm.runInContext(source, context);
const run = expression => JSON.parse(JSON.stringify(vm.runInContext(expression, context)));

test('second homepage video sits between the introduction and benefits, without autoplay or preload', () => {
  const html=readFileSync(new URL('../public/esa/home.txt',import.meta.url),'utf8');
  assert.equal((html.match(/<video /g)||[]).length,2);
  assert.ok(html.indexOf('data-intro-video')<html.indexOf('data-south-africa-video'));
  assert.ok(html.indexOf('data-south-africa-video')<html.indexOf('hero-membership-summary'));
  assert.match(html,/<video controls playsinline preload="none" poster="\/esa\/media\/ecommerce-south-africa-poster.jpg"[^>]*data-south-africa-video/);
  assert.doesNotMatch(html,/<video[^>]*autoplay/);
});

test('hero lists every membership benefit under the video and removes only the Mastermind offer card', () => {
  const html=readFileSync(new URL('../public/esa/home.txt',import.meta.url),'utf8');
  const summary=html.slice(html.indexOf('<aside class="hero-membership-summary"'),html.indexOf('<div class="hero-benefit-total">'));
  assert.equal((summary.match(/<strong>Included<\/strong>/g)||[]).length,14);
  assert.match(html,/<div class="hero-right-column"><aside class="intro-video-card"/);
  assert.doesNotMatch(html,/WANT A SMALLER FIRST STEP|Start with a Mastermind\./);
  assert.match(html,/href="\/mastermind\/"/);
});

test('homepage stacks every membership benefit and bonus with no invented savings', () => {
  const html=readFileSync(new URL('../public/esa/home.txt',import.meta.url),'utf8');
  const section=html.slice(html.indexOf('<section class="section membership-inclusions"'),html.indexOf('<div class="slim-strip">'));
  assert.ok(section.length>0);
  for(const item of [...copy.community.sections.flatMap(s=>s.items),...copy.community.bonuses]) {
    assert.ok(section.includes(vm.runInContext(`escapeCopy(${JSON.stringify(item.label)})`,context)),item.label);
    assert.ok(section.includes(vm.runInContext(`escapeCopy(${JSON.stringify(item.detail)})`,context)),item.label);
  }
  assert.match(section,/data-tier-price="community"/);
  assert.match(section,/href="\/checkout\/community\/"/);
  assert.match(section,/R2,500/);assert.match(section,/R4,999/);
  assert.match(section,/Done4U services and personal mentorship are separate/);
});

test('homepage prioritises the video poster and metadata without autoplay', () => {
  const html=readFileSync(new URL('../public/esa/home.txt',import.meta.url),'utf8');
  assert.match(html,/<link rel="preload" as="image" href="\/esa\/media\/ecom-sa-intro-poster.jpg" fetchpriority="high">/);
  assert.ok(html.indexOf('rel="preload"')<html.indexOf('<body>'));
  assert.match(html,/<video[^>]+preload="metadata"/);
  assert.doesNotMatch(html,/<video[^>]+autoplay/);
});

test('membership step copy rolls over exactly at midnight SAST and uses actual previous prices', () => {
  for (const [date, amount, previous, next] of [
    ['2026-09-30T21:59:59Z',84900,null,'Going up to R1,049 on 1 October.'],
    ['2026-09-30T22:00:00Z',104900,84900,'Going up to R1,249 on 1 November.'],
    ['2026-10-31T22:00:00Z',124900,104900,'Going up to R1,449 on 1 December.'],
    ['2026-11-30T22:00:00Z',144900,124900,''],
  ]) assert.deepEqual(run(`membershipPriceContext(${amount},Date.parse('${date}'))`), {previous,next});
  assert.deepEqual(run("membershipPriceContext(84900,Date.parse('2026-10-02'))"), {previous:null,next:''});
});

test('catalog and discount quotes accept valid integer cents and reject unavailable prices', () => {
  assert.deepEqual(run('normaliseQuote({products:[{tier:"store",amount:250000}]},"store")'), {amount:250000,listAmount:250000,discount:null,provider:null,payLater:false});
  // Pay Later is only ever what the members API reports for this exact quote.
  assert.equal(run('normaliseQuote({products:[{tier:"store",amount:250000,pay_later:true}]},"store")').payLater,true);
  assert.equal(run('normaliseQuote({amount:74900,list_amount:84900,pay_later:false,discount:{code:"SAVE",saved:10000}},"community")').payLater,false);
  assert.equal(run('normaliseQuote({amount:74900,list_amount:84900,discount:{code:"SAVE",saved:10000}},"community")').amount,74900);
  for (const data of ['{available:false}', '{amount:0}', '{amount:100.5}', '{amount:100,list_amount:50}', '{products:[{tier:"ads",amount:100000}]}']) {
    assert.throws(()=>vm.runInContext(`normaliseQuote(${data},"store")`,context));
  }
});

test('all four offer tiers include every approved section, item and bonus', () => {
  for(const tier of ['community','store','complete','ads']) {
    const html=vm.runInContext(`valueStack('${tier}')`, context);
    for(const section of copy[tier].sections) {
      assert.ok(html.includes(section.title));
      assert.ok(section.summary && html.includes(vm.runInContext(`escapeCopy(${JSON.stringify(section.summary)})`,context)));
      for(const item of section.items) assert.ok(html.includes(vm.runInContext(`escapeCopy(${JSON.stringify(item.label)})`,context)));
    }
    for(const item of copy[tier].bonuses || []) assert.ok(html.includes(item.label));
  }
});
