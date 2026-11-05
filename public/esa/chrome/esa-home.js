(() => {
  function init(root) {
    if (root.dataset.initialized) return;
    root.dataset.initialized = 'true';
    const communityCounter = root.querySelector('[data-community-counter]');
    if (communityCounter) {
      const number = communityCounter.querySelector('[data-student-count]');
      const status = communityCounter.querySelector('[data-community-status]');
      let pending = false;
      async function refreshCommunityCount() {
        if (pending || document.hidden) return;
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
          communityCounter.dataset.live = 'true';
        } catch {
          status.textContent = 'Last confirmed count';
          delete communityCounter.dataset.live;
        } finally { clearTimeout(timeout); pending = false; }
      }
      void refreshCommunityCount();
      let interval = setInterval(refreshCommunityCount, 30000);
      const resume = () => { if (!document.hidden) void refreshCommunityCount(); };
      document.addEventListener('visibilitychange', resume);
      window.addEventListener('pagehide', () => { clearInterval(interval); });
      window.addEventListener('pageshow', event => { if (event.persisted) { interval = setInterval(refreshCommunityCount, 30000); void refreshCommunityCount(); } });
    }
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const revealItems = [...root.querySelectorAll('[data-scroll-reveal]')];
    if ('IntersectionObserver' in window && !motion.matches) {
      const revealObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-revealed');
          revealObserver.unobserve(entry.target);
        });
      }, {threshold: 0, rootMargin: '0px 0px -8% 0px'});
      revealItems.forEach(item => {
        item.classList.add('esa-reveal');
        revealObserver.observe(item);
      });
      motion.addEventListener('change', event => {
        if (!event.matches) return;
        revealObserver.disconnect();
        revealItems.forEach(item => item.classList.add('is-revealed'));
      });
    }
    const steps = [...root.querySelectorAll('.esa-principle-list article[id]')];
    const stepLinks = [...root.querySelectorAll('.esa-step-nav a')];
    const setStep = id => stepLinks.forEach(link => {
      if (link.hash === '#' + id) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    });
    stepLinks.forEach(link => link.addEventListener('click', () => setStep(link.hash.slice(1))));
    if ('IntersectionObserver' in window) {
      const visibleSteps = new Map();
      const stepObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) visibleSteps.set(entry.target.id, entry.intersectionRatio);
          else visibleSteps.delete(entry.target.id);
        });
        const current = [...visibleSteps].sort((a, b) => b[1] - a[1])[0];
        if (current) setStep(current[0]);
      }, {rootMargin: '-25% 0px -35% 0px', threshold: [0, .25, .5]});
      steps.forEach(step => stepObserver.observe(step));
    }
    const menu = root.querySelector('.esa-menu-button');
    const nav = root.querySelector('.esa-mobile-nav');
    const closeMenu = () => { nav.hidden = true; menu.setAttribute('aria-expanded', 'false'); menu.setAttribute('aria-label', 'Open navigation'); };
    menu.addEventListener('click', () => {
      nav.hidden = !nav.hidden;
      menu.setAttribute('aria-expanded', String(!nav.hidden));
      menu.setAttribute('aria-label', nav.hidden ? 'Open navigation' : 'Close navigation');
    });
    nav.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
    root.addEventListener('keydown', event => { if (event.key === 'Escape' && !nav.hidden) { closeMenu(); menu.focus(); } });
    const videoDialog = root.querySelector('.esa-video-dialog');
    const proofDialog = root.querySelector('.esa-proof-dialog');
    const video = videoDialog.querySelector('video');
    const error = videoDialog.querySelector('[data-video-error]');
    let opener;
    root.addEventListener('click', event => {
      if (!nav.hidden && !event.target.closest('.esa-header')) closeMenu();
      const videoTrigger = event.target.closest('[data-video-open]');
      const proofTrigger = event.target.closest('[data-proof-open]');
      if (videoTrigger) {
        opener = videoTrigger;
        error.hidden = true;
        videoDialog.querySelector('[data-video-label]').textContent = videoTrigger.dataset.videoTitle;
        videoDialog.setAttribute('aria-label', videoTrigger.dataset.videoTitle);
        error.querySelector('a').href = videoTrigger.dataset.videoUrl;
        video.src = videoTrigger.dataset.videoUrl;
        videoDialog.showModal();
        video.play().catch(() => { /* Native controls remain available when autoplay is denied. */ });
      } else if (proofTrigger) {
        opener = proofTrigger;
        const image = proofDialog.querySelector('img');
        image.src = proofTrigger.dataset.proofUrl;
        image.alt = proofTrigger.dataset.proofCaption;
        proofDialog.querySelector('[data-proof-label]').textContent = proofTrigger.dataset.proofCaption;
        proofDialog.showModal();
      }
      if (event.target.closest('[data-dialog-close]')) event.target.closest('dialog').close();
    });
    video.addEventListener('error', () => { error.hidden = false; });
    [videoDialog, proofDialog].forEach(dialog => {
      dialog.addEventListener('click', event => {
        if (event.target !== dialog) return;
        const bounds = dialog.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
      });
      dialog.addEventListener('close', () => {
        if (dialog === videoDialog) { video.pause(); video.removeAttribute('src'); video.load(); error.hidden = true; }
        if (opener?.isConnected) opener.focus({preventScroll:true});
      });
    });
  }
  document.querySelectorAll('[data-esa-home]').forEach(init);
})();
