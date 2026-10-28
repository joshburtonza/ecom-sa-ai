import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const script = readFileSync('public/esa/chrome/esa-home.js', 'utf8');
function fixture({reduced = false, supported = true} = {}) {
  const node = (extra = {}) => ({
    dataset: {}, handlers: {}, attributes: new Map(), classes: new Set(),
    addEventListener(name, fn) { this.handlers[name] = fn; },
    setAttribute(name, value) { this.attributes.set(name, value); },
    removeAttribute(name) { this.attributes.delete(name); }, ...extra,
  });
  const items = ['esa-step-sales', 'esa-step-practice', 'esa-step-work'].map(id => {
    const item = node({id});
    item.classList = {add: name => item.classes.add(name)};
    return item;
  });
  const links = items.map(item => node({hash: '#' + item.id}));
  const video = node();
  const dialog = node({querySelector: () => video});
  const menu = node(), nav = node({hidden: true});
  const root = node({
    querySelector(selector) {
      return {'.esa-menu-button': menu, '.esa-mobile-nav': nav,
        '.esa-video-dialog': dialog, '.esa-proof-dialog': dialog}[selector];
    },
    querySelectorAll(selector) {
      return selector === '.esa-step-nav a' ? links : items;
    },
  });
  const observers = [];
  class Observer {
    constructor(callback) { this.callback = callback; this.observed = new Set(); observers.push(this); }
    observe(item) { this.observed.add(item); }
    unobserve(item) { this.observed.delete(item); }
    disconnect() { this.observed.clear(); }
  }
  const media = node({matches: reduced});
  const window = {matchMedia: () => media, ...(supported ? {IntersectionObserver: Observer} : {})};
  runInNewContext(script, {window, IntersectionObserver: Observer, document: {querySelectorAll: () => [root]}});
  return {root, items, links, observers, media};
}

test('sections reveal on entry once, without hiding earlier sections again', () => {
  const {items, observers} = fixture();
  assert.ok(items.every(item => item.classes.has('esa-reveal')));
  assert.equal(items[0].classes.has('is-revealed'), false);
  observers[0].callback([{target: items[0], isIntersecting: true}]);
  assert.equal(items[0].classes.has('is-revealed'), true);
  assert.equal(observers[0].observed.has(items[0]), false);
  assert.equal(items[1].classes.has('is-revealed'), false);
});

test('scroll and step clicks update a single current step', () => {
  const {items, links, observers} = fixture();
  observers[1].callback([{target: items[1], isIntersecting: true, intersectionRatio: .6}]);
  assert.deepEqual(links.map(link => link.attributes.get('aria-current')), [undefined, 'step', undefined]);
  observers[1].callback([{target: items[2], isIntersecting: true, intersectionRatio: .1}]);
  assert.equal(links[1].attributes.get('aria-current'), 'step');
  links[2].handlers.click();
  assert.deepEqual(links.map(link => link.attributes.get('aria-current')), [undefined, undefined, 'step']);
});

test('reduced motion and missing observers never hide copy', () => {
  for (const options of [{reduced: true}, {supported: false}]) {
    const {items} = fixture(options);
    assert.ok(items.every(item => !item.classes.has('esa-reveal')));
  }
  const {items, media, observers} = fixture();
  media.handlers.change({matches: true});
  assert.ok(items.every(item => item.classes.has('is-revealed')));
  assert.equal(observers[0].observed.size, 0);
});
