(() => {
  'use strict';

  const root = document.documentElement;

  /* ============ THEME TOGGLE ============ */
  const themeButtons = document.querySelectorAll('[data-theme-toggle]');
  function updateThemeLabels(theme) {
    const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
    themeButtons.forEach(btn => {
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
    });
  }
  updateThemeLabels(root.getAttribute('data-theme') || 'light');

  themeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (_) { /* ignore */ }
      updateThemeLabels(next);
    });
  });

  /* ============ MOBILE NAVIGATION ============ */
  const navToggle = document.getElementById('navToggle');
  const navDrawer = document.getElementById('navDrawer');
  const siteNav = document.getElementById('siteNav');

  function setMenuOpen(open, restoreFocus) {
    if (!navToggle || !navDrawer) return;
    navDrawer.classList.toggle('open', open);
    navToggle.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (!open && restoreFocus) navToggle.focus();
  }

  if (navToggle && navDrawer) {
    navToggle.addEventListener('click', () => {
      const isOpen = navDrawer.classList.contains('open');
      setMenuOpen(!isOpen, false);
    });

    navDrawer.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => setMenuOpen(false, false));
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && navDrawer.classList.contains('open')) {
        setMenuOpen(false, true);
      }
    });

    document.addEventListener('click', e => {
      if (
        navDrawer.classList.contains('open') &&
        siteNav &&
        !siteNav.contains(e.target)
      ) {
        setMenuOpen(false, false);
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 960 && navDrawer.classList.contains('open')) {
        setMenuOpen(false, false);
      }
    }, { passive: true });
  }

  /* ============ SCROLL STATE + PROGRESS BAR ============ */
  const scrollProgress = document.getElementById('scrollProgress');
  let ticking = false;
  function updateScroll() {
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
    if (scrollProgress) scrollProgress.style.transform = `scaleX(${ratio.toFixed(4)})`;
    if (siteNav) siteNav.classList.toggle('scrolled', y > 8);
    ticking = false;
  }
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateScroll);
    }
  }, { passive: true });
  updateScroll();

  /* ============ ACTIVE NAV LINK ============ */
  const navAnchors = Array.from(document.querySelectorAll('[data-nav]'));
  const observedSections = navAnchors
    .map(a => document.querySelector(a.getAttribute('href')))
    .filter(Boolean);

  if ('IntersectionObserver' in window && observedSections.length) {
    const navObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const id = '#' + entry.target.id;
        navAnchors.forEach(a => a.classList.toggle('active', a.getAttribute('href') === id));
      });
    }, { rootMargin: '-35% 0px -55% 0px', threshold: 0 });
    observedSections.forEach(sec => navObserver.observe(sec));
  }

  /* ============ ACHIEVEMENTS LIGHTBOX ============ */
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxCounter = document.getElementById('lightboxCounter');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxPrev = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');
  const triggers = Array.from(document.querySelectorAll('[data-lightbox-index]'));

  if (lightbox && lightboxImg && triggers.length) {
    const items = triggers.map(btn => {
      const img = btn.querySelector('img');
      const cap = btn.closest('figure')?.querySelector('.ach-title')?.textContent?.trim() || '';
      const when = btn.closest('figure')?.querySelector('.ach-when')?.textContent?.trim() || '';
      return {
        src: img ? img.currentSrc || img.getAttribute('src') : '',
        alt: img ? img.getAttribute('alt') : '',
        caption: when ? `${when} — ${cap}` : cap,
      };
    });

    let activeIndex = 0;
    let lastTrigger = null;

    function renderSlide(idx) {
      activeIndex = (idx + items.length) % items.length;
      const item = items[activeIndex];
      lightboxImg.src = item.src;
      lightboxImg.alt = item.alt;
      if (lightboxCaption) lightboxCaption.textContent = item.caption;
      if (lightboxCounter) lightboxCounter.textContent = `${activeIndex + 1} / ${items.length}`;
    }

    function openLightbox(idx, triggerEl) {
      lastTrigger = triggerEl || null;
      renderSlide(idx);
      lightbox.hidden = false;
      document.body.style.overflow = 'hidden';
      if (lightboxClose) lightboxClose.focus();
    }

    function closeLightbox() {
      lightbox.hidden = true;
      document.body.style.overflow = '';
      if (lastTrigger) lastTrigger.focus();
    }

    triggers.forEach((btn, idx) => {
      btn.addEventListener('click', () => openLightbox(idx, btn));
    });

    lightbox.querySelectorAll('[data-lightbox-close]').forEach(el => {
      el.addEventListener('click', closeLightbox);
    });
    if (lightboxPrev) lightboxPrev.addEventListener('click', () => renderSlide(activeIndex - 1));
    if (lightboxNext) lightboxNext.addEventListener('click', () => renderSlide(activeIndex + 1));

    document.addEventListener('keydown', e => {
      if (lightbox.hidden) return;
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') renderSlide(activeIndex - 1);
      else if (e.key === 'ArrowRight') renderSlide(activeIndex + 1);
    });
  }

  /* ============ COPY EMAIL BUTTON ============ */
  const copyBtn = document.getElementById('copyEmailBtn');
  const copyLabel = document.getElementById('copyEmailLabel');
  const copyStatus = document.getElementById('copyStatus');
  let copyTimer = null;

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const email = copyBtn.getAttribute('data-copy-email') || '';
      let ok = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(email);
          ok = true;
        }
      } catch (_) { /* fallback below */ }
      if (!ok) {
        try {
          const ta = document.createElement('textarea');
          ta.value = email;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          ok = document.execCommand('copy');
          document.body.removeChild(ta);
        } catch (_) { ok = false; }
      }
      if (copyLabel) copyLabel.textContent = ok ? 'Copied' : 'Copy failed';
      if (copyStatus) copyStatus.textContent = ok ? 'Email address copied to clipboard.' : 'Could not copy email address.';
      copyBtn.classList.toggle('copied', ok);
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        if (copyLabel) copyLabel.textContent = 'Copy email';
        if (copyStatus) copyStatus.textContent = '';
        copyBtn.classList.remove('copied');
      }, 2200);
    });
  }
})();
