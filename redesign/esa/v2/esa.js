// Ecom SA v2 interactions. Small, deferred, and optional: every link and
// price on the page works without it.
(() => {
  const d = document;
  const $ = (selector, root = d) => root.querySelector(selector);
  const $$ = (selector, root = d) => [...root.querySelectorAll(selector)];
  const read = (store, key) => { try { return store.getItem(key); } catch { return null; } };
  const write = (store, key, value) => { try { store.setItem(key, value); } catch {} };
  // ?esa_quiet=1 holds back the automatic popup, for screenshots and reviews.
  const quiet = new URLSearchParams(location.search).has('esa_quiet');
  d.documentElement.classList.add('js');

  // Mobile navigation
  const nav = $('[data-nav]');
  const toggle = $('[data-nav-toggle]');
  if (nav && toggle) {
    const set = open => {
      nav.toggleAttribute('data-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    };
    toggle.addEventListener('click', () => set(!nav.hasAttribute('data-open')));
    nav.addEventListener('click', event => { if (event.target.closest('a')) set(false); });
    d.addEventListener('keydown', event => { if (event.key === 'Escape') set(false); });
  }

  // Story player: the visitor picks and starts every film. Nothing autoplays.
  const stage = $('[data-stories]');
  if (stage) {
    const player = $('[data-story-player]', stage);
    const poster = $('img', player);
    const video = $('video', player);
    const play = $('[data-story-play]', stage);
    const title = $('[data-story-title]', stage);
    const meta = $('[data-story-meta]', stage);
    const stories = $$('[data-story]', stage);
    const start = () => {
      video.src = player.dataset.src;
      player.setAttribute('data-playing', '');
      video.play().catch(() => {});
    };
    const select = story => {
      stories.forEach(item => item.setAttribute('aria-pressed', String(item === story)));
      video.pause();
      video.removeAttribute('src');
      video.load();
      player.removeAttribute('data-playing');
      player.dataset.src = story.dataset.src;
      poster.src = story.dataset.poster;
      poster.alt = story.dataset.title;
      title.textContent = story.dataset.title;
      meta.textContent = story.dataset.meta;
      play.setAttribute('aria-label', `Watch ${story.dataset.title}`);
    };
    play.addEventListener('click', start);
    stories.forEach(story => story.addEventListener('click', () => { select(story); start(); }));
  }

  // Dialogs: member films and full-size result screenshots
  const closeOnBackdrop = dialog => dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  $$('[data-dialog-close]').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
  const videoDialog = $('[data-video-dialog]');
  if (videoDialog?.showModal) {
    const film = $('video', videoDialog);
    closeOnBackdrop(videoDialog);
    $$('[data-video-open]').forEach(button => button.addEventListener('click', () => {
      $('[data-video-label]', videoDialog).textContent = button.dataset.videoTitle;
      film.src = button.dataset.videoUrl;
      videoDialog.showModal();
      film.play().catch(() => {});
    }));
    videoDialog.addEventListener('close', () => { film.pause(); film.removeAttribute('src'); film.load(); });
  }
  const proofDialog = $('[data-proof-dialog]');
  if (proofDialog?.showModal) {
    closeOnBackdrop(proofDialog);
    $$('[data-proof-open]').forEach(button => button.addEventListener('click', () => {
      const image = $('img', proofDialog);
      image.src = button.dataset.proofUrl;
      image.alt = button.dataset.proofCaption;
      $('[data-proof-label]', proofDialog).textContent = button.dataset.proofCaption;
      proofDialog.showModal();
    }));
  }

  // Dated sale: labels and links switch only while the sale is really on.
  const saleEnd = Number($('[data-sale-end]')?.dataset.saleEnd || 0);
  const onSale = saleEnd > 0 && Date.now() < saleEnd;
  if (onSale) {
    $$('a[data-sale-href]').forEach(link => {
      link.href = link.dataset.saleHref;
      const label = $('[data-label]', link);
      if (label && link.dataset.saleLabel) label.textContent = link.dataset.saleLabel;
    });
  } else {
    $$('[data-sale-end]').forEach(element => { element.hidden = true; });
  }

  // Discount quiz. It opens early, once per visit, never over a playing film
  // or an open dialog, and stays away for a day after it is dismissed.
  const QUIZ_DELAY = 2000;
  const quiz = $('[data-identity-modal]');
  if (quiz?.showModal && onSale) {
    const frame = $('[data-identity-frame]', quiz);
    const SEEN = 'esa-identity-welcome-seen';
    const DISMISSED = 'esa-identity-dismissed-at';
    const RESUME = 'esa-identity-resume-step';
    const seen = () => read(sessionStorage, SEEN) || Date.now() - Number(read(localStorage, DISMISSED) || 0) < 864e5;
    const load = identity => {
      if (frame.getAttribute('src') && !identity) return;
      const url = new URL('/esa/identity/', location.origin);
      url.search = location.search;
      url.searchParams.set('embed', '1');
      if (identity) {
        url.searchParams.set('identity', identity);
        url.searchParams.set('step', '2');
      } else {
        url.searchParams.set('step', read(sessionStorage, RESUME) || '1');
      }
      frame.src = url.href;
    };
    const open = identity => {
      if (quiz.open || $('dialog[open]')) return;
      load(identity);
      quiz.showModal();
      write(sessionStorage, SEEN, '1');
    };
    const busy = () => $('dialog[open]') || $$('video').some(film => !film.paused && !film.ended) ||
      d.activeElement?.matches('input,textarea,select');
    const auto = () => {
      if (seen() || d.visibilityState !== 'visible') return;
      if (busy()) { setTimeout(auto, 2000); return; }
      open();
    };
    $$('[data-esa-offer-open]').forEach(button => button.addEventListener('click', () => open()));
    $$('[data-identity-open]').forEach(link => link.addEventListener('click', event => {
      event.preventDefault();
      open(link.dataset.identity);
    }));
    $$('[data-offer-dismiss]', quiz).forEach(button => button.addEventListener('click', () => quiz.close()));
    closeOnBackdrop(quiz);
    quiz.addEventListener('close', () => write(localStorage, DISMISSED, String(Date.now())));
    window.addEventListener('message', event => {
      if (event.origin !== location.origin || event.source !== frame.contentWindow) return;
      if (event.data === 'esa:identity:close') quiz.close();
      if (event.data?.type === 'esa:identity:step') write(sessionStorage, RESUME, String(event.data.step));
    });
    if (!quiet) {
      setTimeout(() => { if (!seen()) load(); }, 300);
      setTimeout(auto, QUIZ_DELAY);
    }
  } else {
    $$('[data-esa-offer-open]').forEach(button => { button.hidden = true; });
  }

  // Join bar: arrives on the first scroll or after two seconds, and steps
  // aside only while the packages, the closing button or the footer are on screen.
  const dock = $('[data-dock]');
  if (dock) {
    const blocked = new Set();
    let armed = false;
    const update = () => dock.toggleAttribute('data-show', armed && blocked.size === 0);
    const arm = () => { if (!armed) { armed = true; update(); } };
    setTimeout(arm, 2000);
    addEventListener('scroll', () => { if (scrollY > 40) arm(); }, {passive: true});
    if ('IntersectionObserver' in window) {
      const watch = new IntersectionObserver(entries => {
        entries.forEach(entry => blocked[entry.isIntersecting ? 'add' : 'delete'](entry.target));
        update();
      }, {rootMargin: '0px 0px -80px 0px'});
      $$('[data-dock-hide]').forEach(element => watch.observe(element));
    }
  }

  // Mastermind clock. The class runs every Wednesday at 19:00 SAST and bookings
  // close the Tuesday before at 22:00 SAST; after that the next Wednesday is
  // shown. Real dates only: the countdown is the true time left to book.
  const sessionLabel = $('[data-session-long]');
  if (sessionLabel) {
    const SAST = 2 * 3600e3; // UTC+2 all year
    const DAY = 24 * 3600e3;
    const format = (time, options) => new Intl.DateTimeFormat('en-ZA', {timeZone: 'UTC', ...options}).format(new Date(time));
    const pad = value => String(value).padStart(2, '0');
    const parts = {days: $('[data-days]'), hours: $('[data-hours]'), minutes: $('[data-minutes]'), seconds: $('[data-seconds]')};
    const cutoffLabel = $('[data-cutoff-long]');
    const render = () => {
      const local = Date.now() + SAST; // South African wall clock, read with getUTC*
      const today = new Date(local);
      const midnight = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
      let session = midnight + ((3 - today.getUTCDay() + 7) % 7) * DAY; // this week's Wednesday
      let cutoff = session - DAY + 22 * 3600e3; // Tuesday 22:00
      if (local >= cutoff) { session += 7 * DAY; cutoff += 7 * DAY; }
      sessionLabel.textContent = format(session, {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'});
      if (cutoffLabel) cutoffLabel.textContent = `${format(cutoff, {weekday: 'long', day: 'numeric', month: 'short'})} at 22:00 SAST`;
      const left = Math.max(0, Math.floor((cutoff - local) / 1000));
      if (parts.days) parts.days.textContent = pad(Math.floor(left / 86400));
      if (parts.hours) parts.hours.textContent = pad(Math.floor((left % 86400) / 3600));
      if (parts.minutes) parts.minutes.textContent = pad(Math.floor((left % 3600) / 60));
      if (parts.seconds) parts.seconds.textContent = pad(left % 60);
    };
    render();
    setInterval(render, 1000);
  }

  // One quiet reveal, once per element
  const reveals = $$('.reveal');
  if (quiet) {
    reveals.forEach(element => element.classList.add('is-in'));
  } else if ('IntersectionObserver' in window) {
    const reveal = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      reveal.unobserve(entry.target);
    }), {rootMargin: '0px 0px -8% 0px'});
    reveals.forEach(element => reveal.observe(element));
  } else {
    reveals.forEach(element => element.classList.add('is-in'));
  }
})();
