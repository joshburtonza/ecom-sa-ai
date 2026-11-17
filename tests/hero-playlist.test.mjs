import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

// The home page's films: the stage in the hero (one player, a playlist) and the
// dialog that member stories open in. Both are run here against a small
// stand-in for the page, to hold the owner's rule: every film is chosen and
// started by the visitor, and one film never rolls into the next.
const script = readFileSync('public/esa/v2/esa.js', 'utf8');

function node(extra = {}) {
  return {
    listeners: {}, dataset: {}, attributes: {}, children: {},
    addEventListener(event, fn) { this.listeners[event] = fn; },
    setAttribute(key, value) { this.attributes[key] = String(value); },
    getAttribute(key) { return key === 'src' ? this.src ?? null : this.attributes[key] ?? null; },
    removeAttribute(key) { delete this.attributes[key]; if (key === 'src') delete this.src; },
    hasAttribute(key) { return key in this.attributes; },
    querySelector(selector) { return this.children[selector] ?? null; },
    querySelectorAll(selector) { return this.children[selector + '[]'] ?? []; },
    ...extra,
  };
}
const film = () => node({plays: 0, play() { this.plays++; return Promise.resolve(); }, pause() {}, load() {}});

function page() {
  const stageVideo = film();
  const poster = node({src: '/first.webp'});
  poster.attributes.srcset = '/first-480.webp 480w';
  poster.attributes.sizes = '680px';
  const player = node({children: {img: poster, video: stageVideo}});
  player.dataset.src = '/intro.mp4';
  const stageLink = node(), stageError = node({hidden: true, children: {a: stageLink}});
  const stories = [['/intro.mp4', 'Meet Joshua'], ['/omri.mp4', 'Omri’s story'], ['/johan.mp4', 'Johan’s journey']]
    .map(([src, title]) => { const story = node(); story.dataset = {src, title, meta: 'A film', poster: src.replace('.mp4', '.webp')}; return story; });
  const stage = node({children: {
    '[data-story-player]': player, '[data-story-play]': node(), '[data-story-title]': node(), '[data-story-meta]': node(),
    '[data-story-error]': stageError, '[data-story][]': stories,
  }});

  const dialogVideo = film();
  const label = node(), dialogLink = node(), dialogError = node({hidden: true, children: {a: dialogLink}});
  const dialog = node({open: false, showModal() { this.open = true; }, close() { this.open = false; this.listeners.close(); },
    children: {video: dialogVideo, '[data-video-label]': label, '[data-video-error]': dialogError}});
  const openers = [['/kaylan.mp4', 'Kaylan’s story'], ['/omri.mp4', 'Omri’s story']]
    .map(([videoUrl, videoTitle]) => { const button = node(); button.dataset = {videoUrl, videoTitle}; return button; });

  const one = {'[data-stories]': stage, '[data-video-dialog]': dialog};
  const many = {'[data-video-open]': openers};
  const document = {
    documentElement: {classList: {add() {}}}, hidden: false, visibilityState: 'visible', activeElement: null,
    addEventListener() {},
    querySelector: selector => one[selector] ?? null,
    querySelectorAll: selector => many[selector] ?? [],
  };
  runInNewContext(script, {
    document, window: {}, location: {search: '', origin: 'https://ecomsa.store'}, URLSearchParams,
    setTimeout() {}, setInterval() {}, addEventListener() {}, scrollY: 0,
  });
  return {stageVideo, poster, player, stageError, stageLink, stories, dialog, dialogVideo, label, dialogError, dialogLink, openers};
}

test('each film in the hero is chosen and started by the visitor, and never rolls into the next', () => {
  const {stageVideo, poster, player, stories} = page();
  // Nothing plays on arrival.
  assert.equal(stageVideo.plays, 0);
  assert.equal(stageVideo.src, undefined);
  for (const story of [stories[1], stories[2], stories[0]]) {
    story.listeners.click();
    assert.equal(stageVideo.src, story.dataset.src);
    assert.equal(player.dataset.src, story.dataset.src);
    assert.equal(story.attributes['aria-pressed'], 'true');
    assert.deepEqual(stories.filter(item => item.attributes['aria-pressed'] === 'true'), [story]);
    // The poster follows the choice: the first poster's responsive sources are dropped.
    assert.equal(poster.src, story.dataset.poster);
    assert.equal(poster.attributes.srcset, undefined);
    // When the film ends, it stays ended: no listener starts another.
    const plays = stageVideo.plays;
    assert.equal(stageVideo.listeners.ended, undefined);
    assert.equal(stageVideo.src, story.dataset.src);
    assert.equal(stageVideo.plays, plays);
  }
  assert.equal(stageVideo.plays, 3);
});

test('a film that will not load in the hero offers the file itself', () => {
  const {stageVideo, player, stageError, stageLink, stories} = page();
  // An error with nothing selected is the player being cleared, not a failure.
  stageVideo.listeners.error();
  assert.equal(stageError.hidden, true);
  stories[2].listeners.click();
  stageVideo.listeners.error();
  assert.equal(stageError.hidden, false);
  assert.equal(stageLink.href, '/johan.mp4');
  assert.equal(player.hasAttribute('data-playing'), false);
  // Choosing again clears the message.
  stories[1].listeners.click();
  assert.equal(stageError.hidden, true);
});

test('member stories open one at a time in the dialog and stop when it closes', () => {
  const {dialog, dialogVideo, label, dialogError, dialogLink, openers} = page();
  for (const opener of openers) {
    opener.listeners.click();
    assert.equal(dialog.open, true);
    assert.equal(dialogVideo.src, opener.dataset.videoUrl);
    assert.equal(label.textContent, opener.dataset.videoTitle);
    assert.equal(dialogLink.href, opener.dataset.videoUrl);
    assert.equal(dialogError.hidden, true);
    const plays = dialogVideo.plays;
    assert.equal(dialogVideo.listeners.ended, undefined);
    assert.equal(dialogVideo.plays, plays);
    dialogVideo.listeners.error();
    assert.equal(dialogError.hidden, false);
    dialog.close();
    assert.equal(dialogVideo.src, undefined);
  }
});
