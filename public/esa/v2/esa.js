// Ecom SA v2 interactions. Small, deferred, and optional: every link and
// price on the page works without it.
(() => {
  const d = document;
  const $ = (selector, root = d) => root.querySelector(selector);
  const $$ = (selector, root = d) => [...root.querySelectorAll(selector)];
  // ?esa_quiet=1 shows every section at once, for screenshots and reviews.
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

  // Live member count. The number in the page is the last confirmed one; it is
  // replaced only by a valid answer from the members site, and says which it is.
  const counter = $('[data-community-counter]');
  if (counter) {
    const number = $('[data-student-count]', counter);
    const status = $('[data-community-status]', counter);
    let pending = false;
    const refresh = async () => {
      if (pending || d.hidden) return;
      pending = true;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      try {
        const response = await fetch('https://members.joinecomsa.co.za/api/community-count', {credentials: 'omit', cache: 'no-store', signal: controller.signal});
        if (!response.ok) throw new Error('Count unavailable');
        const result = await response.json();
        if (!Number.isSafeInteger(result.count) || result.count < 0) throw new Error('Invalid count');
        number.textContent = result.count.toLocaleString('en-ZA');
        status.textContent = 'Live count';
        counter.dataset.live = 'true';
      } catch {
        status.textContent = 'Last confirmed count';
        delete counter.dataset.live;
      } finally { clearTimeout(timeout); pending = false; }
    };
    refresh();
    let interval = setInterval(refresh, 30000);
    d.addEventListener('visibilitychange', () => { if (!d.hidden) refresh(); });
    addEventListener('pagehide', () => clearInterval(interval));
    addEventListener('pageshow', event => { if (event.persisted) { interval = setInterval(refresh, 30000); refresh(); } });
  }

  // Story player: the visitor picks and starts every film. Nothing autoplays,
  // and a film that ends stays ended: one never rolls into the next.
  const stage = $('[data-stories]');
  if (stage) {
    const player = $('[data-story-player]', stage);
    const poster = $('img', player);
    const video = $('video', player);
    const play = $('[data-story-play]', stage);
    const title = $('[data-story-title]', stage);
    const meta = $('[data-story-meta]', stage);
    const stories = $$('[data-story]', stage);
    const failed = $('[data-story-error]', stage);
    const start = () => {
      if (failed) failed.hidden = true;
      video.src = player.dataset.src;
      player.setAttribute('data-playing', '');
      video.play().catch(() => {});
    };
    // A film that will not load hands the visitor the file itself.
    video.addEventListener('error', () => {
      if (!failed || !video.getAttribute('src')) return;
      $('a', failed).href = player.dataset.src;
      failed.hidden = false;
      player.removeAttribute('data-playing');
    });
    const select = story => {
      stories.forEach(item => item.setAttribute('aria-pressed', String(item === story)));
      video.pause();
      video.removeAttribute('src');
      video.load();
      player.removeAttribute('data-playing');
      player.dataset.src = story.dataset.src;
      // The build gives the first poster a srcset; without clearing it the
      // browser would keep showing that picture whatever src says.
      poster.removeAttribute('srcset');
      poster.removeAttribute('sizes');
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
    const broken = $('[data-video-error]', videoDialog);
    closeOnBackdrop(videoDialog);
    $$('[data-video-open]').forEach(button => button.addEventListener('click', () => {
      $('[data-video-label]', videoDialog).textContent = button.dataset.videoTitle;
      if (broken) { broken.hidden = true; $('a', broken).href = button.dataset.videoUrl; }
      film.src = button.dataset.videoUrl;
      videoDialog.showModal();
      film.play().catch(() => {});
    }));
    film.addEventListener('error', () => { if (broken && film.getAttribute('src')) broken.hidden = false; });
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

  // The dated sale (labels, links, what shows while it runs) and the discount
  // quiz popup are run by chrome/proof-offer.js on the pages that have them.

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
  const sessionLabels = $$('[data-session-long]');
  if (sessionLabels.length) {
    const SAST = 2 * 3600e3; // UTC+2 all year
    const DAY = 24 * 3600e3;
    const format = (time, options) => new Intl.DateTimeFormat('en-ZA', {timeZone: 'UTC', ...options}).format(new Date(time));
    const pad = value => String(value).padStart(2, '0');
    // A page may show the date and the countdown more than once; every copy is filled.
    const fill = (selector, value) => $$(selector).forEach(element => { element.textContent = value; });
    const render = () => {
      const local = Date.now() + SAST; // South African wall clock, read with getUTC*
      const today = new Date(local);
      const midnight = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
      let session = midnight + ((3 - today.getUTCDay() + 7) % 7) * DAY; // this week's Wednesday
      let cutoff = session - DAY + 22 * 3600e3; // Tuesday 22:00
      if (local >= cutoff) { session += 7 * DAY; cutoff += 7 * DAY; }
      fill('[data-session-long]', format(session, {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'}));
      fill('[data-cutoff-long]', `${format(cutoff, {weekday: 'long', day: 'numeric', month: 'short'})} at 22:00 SAST`);
      const left = Math.max(0, Math.floor((cutoff - local) / 1000));
      fill('[data-days]', pad(Math.floor(left / 86400)));
      fill('[data-hours]', pad(Math.floor((left % 86400) / 3600)));
      fill('[data-minutes]', pad(Math.floor((left % 3600) / 60)));
      fill('[data-seconds]', pad(left % 60));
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
