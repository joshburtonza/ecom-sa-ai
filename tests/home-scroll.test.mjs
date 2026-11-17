import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

// Sections of the v2 pages fade in once as they are reached. The rule these
// tests hold: the effect may never cost a visitor the words. Without the
// script, without IntersectionObserver, or with reduced motion, everything is
// simply visible.
const script = readFileSync('public/esa/v2/esa.js', 'utf8');
const css = readFileSync('public/esa/v2/esa.css', 'utf8');

function fixture({supported = true, search = ''} = {}) {
  const items = ['offers', 'results', 'learning'].map(id => {
    const classes = new Set(['reveal']);
    return {id, classes, classList: {add: name => classes.add(name)}};
  });
  const observers = [];
  class Observer {
    constructor(callback) { this.callback = callback; this.observed = new Set(); observers.push(this); }
    observe(item) { this.observed.add(item); }
    unobserve(item) { this.observed.delete(item); }
  }
  const root = new Set();
  const document = {
    documentElement: {classList: {add: name => root.add(name)}}, hidden: false, visibilityState: 'visible', activeElement: null,
    addEventListener() {},
    querySelector: () => null,
    querySelectorAll: selector => selector === '.reveal' ? items : [],
  };
  const window = supported ? {IntersectionObserver: Observer} : {};
  runInNewContext(script, {
    document, window, location: {search, origin: 'https://ecomsa.store'}, URLSearchParams,
    ...(supported ? {IntersectionObserver: Observer} : {}),
    setTimeout() {}, setInterval() {}, addEventListener() {}, scrollY: 0,
  });
  return {items, observers, root};
}

test('sections reveal on entry once, without hiding earlier sections again', () => {
  const {items, observers, root} = fixture();
  // The hidden starting state exists only once the script has said it is running.
  assert.ok(root.has('js'));
  const [reveal] = observers;
  assert.ok(items.every(item => reveal.observed.has(item)));
  assert.equal(items[0].classes.has('is-in'), false);
  reveal.callback([{target: items[0], isIntersecting: true}, {target: items[1], isIntersecting: false}]);
  assert.equal(items[0].classes.has('is-in'), true);
  assert.equal(reveal.observed.has(items[0]), false);
  assert.equal(items[1].classes.has('is-in'), false);
  assert.equal(reveal.observed.has(items[1]), true);
});

test('missing observers and review captures never hide copy', () => {
  for (const options of [{supported: false}, {search: '?esa_quiet=1'}]) {
    const {items} = fixture(options);
    assert.ok(items.every(item => item.classes.has('is-in')), JSON.stringify(options));
  }
});

test('the stylesheet hides nothing without the script or with reduced motion', () => {
  // The only rule that hides a section is scoped to pages where the script runs.
  const hidden = css.replace(/\/\*[\s\S]*?\*\//g, '').match(/[^{}]*\{[^{}]*opacity:\s*0[;\s}][^{}]*\}/g) || [];
  assert.ok(hidden.length > 0);
  for (const rule of hidden.filter(rule => /\.reveal/.test(rule))) assert.match(rule, /^\s*\.js \.reveal\s*\{/, rule);
  // Reduced motion shows every section at once.
  const reduced = css.slice(css.lastIndexOf('@media (prefers-reduced-motion: reduce)'));
  assert.match(reduced, /\.js \.reveal\s*\{\s*opacity:\s*1;\s*transform:\s*none;\s*\}/);
});
