(() => {
  function init(root) {
    if (root.dataset.initialized) return;
    root.dataset.initialized = 'true';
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
