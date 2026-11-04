import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

test('hero advances once, stops at the end, resets on reopening, and leaves standalone videos alone', () => {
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
  const hero = {videoUrl: '/original.mp4', videoTitle: 'Meet Joshua', videoNextUrl: '/new.mp4', videoNextTitle: 'New film'};
  open(hero);
  assert.equal(video.src, '/original.mp4');
  assert.equal(label.textContent, '1 of 2 · Meet Joshua');
  video.listeners.ended();
  assert.equal(video.src, '/new.mp4');
  assert.equal(direct.href, '/new.mp4');
  assert.equal(label.textContent, '2 of 2 · New film');
  assert.equal(video.plays, 2);
  video.listeners.ended();
  assert.equal(video.plays, 2);
  dialog.open = false;
  dialog.listeners.close();
  video.listeners.ended();
  assert.equal(video.src, undefined);
  open(hero);
  assert.equal(video.src, '/original.mp4');
  open({videoUrl: '/conversation.mp4', videoTitle: 'Conversation'});
  const plays = video.plays;
  video.listeners.ended();
  assert.equal(video.src, '/conversation.mp4');
  assert.equal(video.plays, plays);
  assert.equal(label.textContent, 'Conversation');
});
