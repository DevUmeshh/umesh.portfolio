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
})();
