(() => {
  'use strict';

  const root = document.documentElement;
  const siteHeader = document.querySelector('header.site-nav');
  const mainEl = document.querySelector('main');
  const footerEl = document.querySelector('footer');

  /* ============ THEME TOGGLE & OS SYNC ============ */
  const THEME_COLORS = { light: '#F4F5F2', dark: '#0E1116' };
  const themeButtons = document.querySelectorAll('[data-theme-toggle]');
  const themeColorMeta = document.getElementById('themeColorMeta') || document.querySelector('meta[name="theme-color"]');
  const colorSchemeMQ = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function getSavedTheme() {
    try {
      const s = localStorage.getItem('theme');
      return (s === 'light' || s === 'dark') ? s : null;
    } catch (_) {
      return null;
    }
  }

  function updateThemeLabels(theme) {
    const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
    themeButtons.forEach(btn => {
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
    });
  }

  function applyTheme(theme) {
    const safe = theme === 'dark' ? 'dark' : 'light';
    root.setAttribute('data-theme', safe);
    if (themeColorMeta) themeColorMeta.setAttribute('content', THEME_COLORS[safe]);
    updateThemeLabels(safe);
  }

  applyTheme(root.getAttribute('data-theme') || 'light');

  themeButtons.forEach(btn => {
    btn.addEventListener('click', e => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const canTransition = typeof document.startViewTransition === 'function' && !reduce;

      if (!canTransition) {
        applyTheme(next);
        try { localStorage.setItem('theme', next); } catch (_) { /* ignore */ }
        return;
      }

      const rect = btn.getBoundingClientRect();
      const x = e.clientX || (rect.left + rect.width / 2);
      const y = e.clientY || (rect.top + rect.height / 2);
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      const vt = document.startViewTransition(() => {
        applyTheme(next);
        try { localStorage.setItem('theme', next); } catch (_) { /* ignore */ }
      });

      vt.ready.then(() => {
        root.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 420,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );
      }).catch(() => { /* ignore cancelled transition */ });
    });
  });

  if (colorSchemeMQ) {
    const onSchemeChange = e => {
      if (!getSavedTheme()) applyTheme(e.matches ? 'dark' : 'light');
    };
    if (typeof colorSchemeMQ.addEventListener === 'function') {
      colorSchemeMQ.addEventListener('change', onSchemeChange);
    } else if (typeof colorSchemeMQ.addListener === 'function') {
      colorSchemeMQ.addListener(onSchemeChange);
    }
  }

  /* ============ MOBILE NAVIGATION ============ */
  const navToggle = document.getElementById('navToggle');
  const navDrawer = document.getElementById('navDrawer');
  const siteNav = document.getElementById('siteNav');
  let menuScrollLocked = false;

  function setPageInert(isInert, includeHeader) {
    const targets = includeHeader ? [siteHeader, mainEl, footerEl] : [mainEl, footerEl];
    targets.forEach(el => {
      if (!el) return;
      el.inert = isInert;
      if (isInert) el.setAttribute('inert', '');
      else el.removeAttribute('inert');
    });
  }

  function setMenuOpen(open, restoreFocus) {
    if (!navToggle || !navDrawer) return;
    const wasOpen = navDrawer.classList.contains('open');
    navDrawer.classList.toggle('open', open);
    navToggle.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');

    if (open && !wasOpen) {
      menuScrollLocked = true;
      document.body.style.overflow = 'hidden';
      setPageInert(true, false);
    } else if (!open && wasOpen) {
      menuScrollLocked = false;
      const lightboxOpen = document.getElementById('lightbox') && !document.getElementById('lightbox').hidden;
      if (!lightboxOpen) {
        document.body.style.overflow = '';
        setPageInert(false, false);
      }
      if (restoreFocus) navToggle.focus();
    } else if (!open && restoreFocus) {
      navToggle.focus();
    }
  }

  if (navToggle && navDrawer) {
    navToggle.addEventListener('click', () => {
      const isOpen = navDrawer.classList.contains('open');
      setMenuOpen(!isOpen, isOpen);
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
        setMenuOpen(false, navDrawer.contains(document.activeElement));
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 960 && navDrawer.classList.contains('open')) {
        setMenuOpen(false, false);
      }
    }, { passive: true });
  }

  /* ============ SCROLL STATE + PROGRESS BAR + ACTIVE NAV ============ */
  const scrollProgress = document.getElementById('scrollProgress');
  let ticking = false;
  const navAnchors = Array.from(document.querySelectorAll('[data-nav]'));
  const navIds = new Set(navAnchors.map(a => a.getAttribute('href')));
  const allSections = Array.from(document.querySelectorAll('main section[id]'));

  const navSecIndicator = document.getElementById('navSecIndicator');
  const sectionLabels = {
    '#projects': '01 Projects',
    '#experience': '02 Experience',
    '#stack': '03 Stack',
    '#achievements': '04 Achievements',
    '#about': '05 About',
    '#profiles': '06 Profiles',
    '#contact': '07 Contact',
  };

  function setActiveNav(hash) {
    const validHash = hash && navIds.has(hash) ? hash : '';
    navAnchors.forEach(a => {
      const active = validHash !== '' && a.getAttribute('href') === validHash;
      a.classList.toggle('active', active);
      if (active) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
    if (navSecIndicator) {
      const label = hash && sectionLabels[hash] ? sectionLabels[hash] : '';
      if (label) {
        navSecIndicator.textContent = label;
        navSecIndicator.classList.add('is-visible');
      } else {
        navSecIndicator.classList.remove('is-visible');
      }
    }
  }

  function syncActiveNavByScroll() {
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    if (y < 140) {
      setActiveNav('');
      return;
    }
    const probeY = y + Math.min(window.innerHeight * 0.35, 280);
    let currentId = '';
    for (let i = 0; i < allSections.length; i++) {
      const sec = allSections[i];
      if (sec.offsetTop <= probeY) {
        currentId = '#' + sec.id;
      }
    }
    // Clear highlight when in #top or #profiles (no matching nav entry)
    setActiveNav(currentId);
  }

  function updateScroll() {
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
    if (scrollProgress) scrollProgress.style.transform = `scaleX(${ratio.toFixed(4)})`;
    if (siteNav) siteNav.classList.toggle('scrolled', y > 8);
    if (!menuScrollLocked) syncActiveNavByScroll();
    ticking = false;
  }
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateScroll);
    }
  }, { passive: true });
  updateScroll();

  /* ============ ACHIEVEMENTS LIGHTBOX ============ */
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxStage = lightbox ? lightbox.querySelector('.lightbox-stage') : null;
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
    let isClosingLightbox = false;

    function getLightboxFocusable() {
      return Array.from(
        lightbox.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')
      ).filter(el => el.offsetParent !== null);
    }

    function renderSlide(idx) {
      activeIndex = (idx + items.length) % items.length;
      const item = items[activeIndex];
      lightboxImg.src = item.src;
      lightboxImg.alt = item.alt;
      if (lightboxCaption) lightboxCaption.textContent = item.caption;
      if (lightboxCounter) lightboxCounter.textContent = `${activeIndex + 1} / ${items.length}`;
    }

    function openLightbox(idx, triggerEl) {
      if (isClosingLightbox) return;
      lastTrigger = triggerEl || document.activeElement || null;
      const fromRect = triggerEl ? triggerEl.getBoundingClientRect() : null;
      renderSlide(idx);
      lightbox.hidden = false;
      document.body.style.overflow = 'hidden';
      setPageInert(true, true);
      if (lightboxClose) lightboxClose.focus();
      if (lightboxAnimator && typeof lightboxAnimator.open === 'function') {
        lightboxAnimator.open(lightbox.querySelector('.lightbox-panel'), lightbox.querySelector('.lightbox-backdrop'), fromRect);
      }
    }

    function finalizeClose() {
      lightbox.hidden = true;
      setPageInert(false, true);
      document.body.style.overflow = '';
      lightboxImg.removeAttribute('src');
      lightboxImg.alt = '';
      isClosingLightbox = false;
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
      lastTrigger = null;
    }

    function closeLightbox() {
      if (lightbox.hidden || isClosingLightbox) return;
      const activeTrigger = triggers[activeIndex] || lastTrigger;
      const toRect = activeTrigger ? activeTrigger.getBoundingClientRect() : null;
      if (lightboxAnimator && typeof lightboxAnimator.close === 'function') {
        isClosingLightbox = true;
        lightboxAnimator.close(lightbox.querySelector('.lightbox-panel'), lightbox.querySelector('.lightbox-backdrop'), toRect, finalizeClose);
      } else {
        finalizeClose();
      }
    }

    triggers.forEach((btn, idx) => {
      btn.addEventListener('click', () => openLightbox(idx, btn));
    });

    lightbox.querySelectorAll('[data-lightbox-close]').forEach(el => {
      el.addEventListener('click', closeLightbox);
    });
    if (lightboxPrev) lightboxPrev.addEventListener('click', () => renderSlide(activeIndex - 1));
    if (lightboxNext) lightboxNext.addEventListener('click', () => renderSlide(activeIndex + 1));

    // Touch swipe on lightbox stage
    if (lightboxStage) {
      let touchStartX = 0;
      let touchStartY = 0;
      lightboxStage.addEventListener('touchstart', e => {
        if (!e.touches || !e.touches.length) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }, { passive: true });
      lightboxStage.addEventListener('touchend', e => {
        if (lightbox.hidden || !e.changedTouches || !e.changedTouches.length) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          if (dx > 0) renderSlide(activeIndex - 1);
          else renderSlide(activeIndex + 1);
        }
      }, { passive: true });
    }

    document.addEventListener('keydown', e => {
      if (lightbox.hidden) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === 'ArrowLeft') {
        renderSlide(activeIndex - 1);
      } else if (e.key === 'ArrowRight') {
        renderSlide(activeIndex + 1);
      } else if (e.key === 'Tab') {
        const focusable = getLightboxFocusable();
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !lightbox.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last || !lightbox.contains(document.activeElement)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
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

  /* ============ FOOTER YEAR ============ */
  const footerYearEl = document.getElementById('footerYear');
  if (footerYearEl) footerYearEl.textContent = String(new Date().getFullYear());

  /* ============ IAC SENTINEL DIAGRAM CONTROLS (ALWAYS ATTACHED) ============ */
  const rcSteps = [
    { id: 'terraform', label: 'Terraform Config — Expected infrastructure state defined as code.' },
    { id: 'aws', label: 'AWS Cloud — Actual live cloud resources inspected for drift.' },
    { id: 'detect', label: 'Drift Detector — Compares expected Terraform config against actual AWS resources.' },
    { id: 'analyze', label: 'AI Analysis — Explains each difference and classifies its risk level to prioritize fixes.' },
    { id: 'pr', label: 'GitHub PR — Generates corrective Terraform code automatically as a pull request.' },
    { id: 'approval', label: 'Human Approval — Keeps every infrastructure remediation under human review.' },
  ];

  const rcSvg = document.getElementById('rcagenSvg');
  const rcSvgMobile = document.getElementById('rcagenSvgMobile');
  const rcSvgs = [rcSvg, rcSvgMobile].filter(Boolean);
  const replayBtn = document.getElementById('replayRcagen');
  const rcStepBtns = Array.from(document.querySelectorAll('[data-rc-step-btn]'));
  const rcStepIdxEl = document.getElementById('rcagenStepIdx');
  const rcStepCapEl = document.getElementById('rcagenStepCaption');
  const rcStepProgEl = document.getElementById('rcagenStepProgress');
  const rcDefaultCaption = rcStepCapEl ? rcStepCapEl.textContent : '';
  let rcStaticStep = -1;
  let rcManualScrollY = null;
  let rcReplayHandler = null;
  let lightboxAnimator = null;

  function applyRcStaticStep(stepIndex, isManual) {
    if (!rcSvgs.length) return;
    if (isManual) {
      rcManualScrollY = stepIndex >= 0 ? (window.scrollY || 0) : null;
    }
    if (stepIndex < 0 || stepIndex >= rcSteps.length) {
      rcStaticStep = -1;
      rcSvgs.forEach(svg => {
        svg.classList.remove('has-step-focus');
        svg.querySelectorAll('[data-step-node]').forEach(n => n.classList.remove('is-step-active'));
        svg.querySelectorAll('[data-step-edge]').forEach(e => e.classList.remove('is-step-active'));
      });
      rcStepBtns.forEach(btn => {
        btn.classList.remove('is-active');
        btn.setAttribute('aria-pressed', 'false');
      });
      if (rcStepIdxEl) rcStepIdxEl.textContent = 'FLOW';
      if (rcStepCapEl) rcStepCapEl.textContent = rcDefaultCaption;
      if (rcStepProgEl) rcStepProgEl.style.transform = 'scaleX(0)';
      return;
    }
    rcStaticStep = stepIndex;
    const step = rcSteps[stepIndex];
    rcSvgs.forEach(svg => {
      svg.classList.add('has-step-focus');
      svg.querySelectorAll('[data-step-node]').forEach(n =>
        n.classList.toggle('is-step-active', n.getAttribute('data-step-node') === step.id)
      );
      svg.querySelectorAll('[data-step-edge]').forEach(e =>
        e.classList.toggle('is-step-active', e.getAttribute('data-step-edge') === step.id)
      );
    });
    rcStepBtns.forEach((btn, i) => {
      const active = i === stepIndex;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (rcStepIdxEl) rcStepIdxEl.textContent = `STEP 0${stepIndex + 1}/0${rcSteps.length}`;
    if (rcStepCapEl) rcStepCapEl.textContent = step.label;
    if (rcStepProgEl) rcStepProgEl.style.transform = `scaleX(${((stepIndex + 1) / rcSteps.length).toFixed(4)})`;
  }

  rcStepBtns.forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const idx = parseInt(btn.getAttribute('data-rc-step-btn') || '-1', 10);
      if (idx === rcStaticStep) applyRcStaticStep(-1, true);
      else applyRcStaticStep(idx, true);
    });
  });

  function stepRcStatic() {
    rcStaticStep = (rcStaticStep + 1) >= rcSteps.length ? 0 : rcStaticStep + 1;
    applyRcStaticStep(rcStaticStep, true);
  }

  function triggerRcDiagram() {
    if (typeof rcReplayHandler === 'function') {
      rcReplayHandler();
    } else {
      stepRcStatic();
    }
  }

  if (rcSvgs.length) {
    if (replayBtn) replayBtn.addEventListener('click', triggerRcDiagram);
    rcSvgs.forEach(svg => {
      svg.addEventListener('click', triggerRcDiagram);
      svg.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerRcDiagram();
        }
      });
    });
  }

  /* ============ PUBLIC BRIDGE FOR MOTION.JS ============ */
  window.PortfolioApp = {
    rcSteps,
    rcSvgs,
    rcSvg,
    rcSvgMobile,
    replayBtn,
    applyRcStaticStep,
    isRcStepLocked() {
      if (rcManualScrollY === null) return false;
      if (Math.abs((window.scrollY || 0) - rcManualScrollY) > 60) {
        rcManualScrollY = null;
        return false;
      }
      return true;
    },
    clearRcStepLock() {
      rcManualScrollY = null;
    },
    setRcReplayHandler(fn) {
      rcReplayHandler = typeof fn === 'function' ? fn : null;
    },
    setLightboxAnimator(anim) {
      lightboxAnimator = anim || null;
    },
    setStaticModeLabels() {
      if (replayBtn) {
        const span = replayBtn.querySelector('span');
        if (span) span.textContent = 'Step through flow';
        replayBtn.setAttribute('aria-label', 'Step through flow — IaC Sentinel architecture diagram');
      }
      document.querySelectorAll('.diagram-hint-desktop, .diagram-hint-mobile').forEach(el => {
        el.textContent = 'Select a step to inspect';
      });
    },
  };
})();
