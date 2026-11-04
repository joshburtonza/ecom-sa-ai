import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

test('each selected hero video plays independently and stops without advancing', () => {
  const node = (extra = {}) => ({
    listeners: {}, dataset: {},
    addEventListener(event, fn) { this.listeners[event] = fn; },
    setAttribute(key, value) { this[key] = value; },
    removeAttribute(key) { delete this[key]; },
    ...extra,
  });
  const video = node({plays: 0, play() { this.plays++; return Promise.resolve(); }, pause() {}, load() {}});
  const label = node(), direct = node(), error = node({querySelector: () => direct});
  const dialog = node({open: false, showModal() { this.open = true; }, querySelector(selector) {
    return {'video': video, '[data-video-label]': label, '[data-video-error]': error}[selector];
  }});
  const nav = node({hidden: true}), menu = node(), proof = node();
  const root = node({querySelectorAll: () => [], querySelector(selector) {
    return {'.esa-menu-button': menu, '.esa-mobile-nav': nav, '.esa-video-dialog': dialog, '.esa-proof-dialog': proof}[selector];
  }});
  runInNewContext(readFileSync('public/esa/chrome/esa-home.js', 'utf8'), {
    window: {matchMedia: () => ({matches: true})}, document: {querySelectorAll: () => [root]},
  });
  const open = dataset => root.listeners.click({target: {closest: selector => selector === '[data-video-open]' ? {dataset} : null}});
  for (const [url, title] of [['/original.mp4', 'Meet Joshua'], ['/new.mp4', 'New film'], ['/johan.mp4', "Johan's journey"]]) {
    open({videoUrl: url, videoTitle: title});
    assert.equal(video.src, url);
    assert.equal(label.textContent, title);
    assert.equal(direct.href, url);
    const plays = video.plays;
    video.listeners.ended?.();
    assert.equal(video.src, url);
    assert.equal(video.plays, plays);
    dialog.open = false;
    dialog.listeners.close();
    assert.equal(video.src, undefined);
  }
});
