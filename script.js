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
    btn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { localStorage.setItem('theme', next); } catch (_) { /* ignore */ }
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

  function setActiveNav(hash) {
    const validHash = hash && navIds.has(hash) ? hash : '';
    navAnchors.forEach(a => {
      const active = validHash !== '' && a.getAttribute('href') === validHash;
      a.classList.toggle('active', active);
      if (active) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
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
      lastTrigger = triggerEl || document.activeElement || null;
      renderSlide(idx);
      lightbox.hidden = false;
      document.body.style.overflow = 'hidden';
      setPageInert(true, true);
      if (lightboxClose) lightboxClose.focus();
    }

    function closeLightbox() {
      lightbox.hidden = true;
      setPageInert(false, true);
      document.body.style.overflow = '';
      lightboxImg.removeAttribute('src');
      lightboxImg.alt = '';
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
      lastTrigger = null;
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

  /* ============ RCAGEN DIAGRAM CONTROLS (ALWAYS ATTACHED) ============ */
  const rcSteps = [
    { id: 'browser', label: 'Browser — Incident form & UI where users submit cloud incident details.' },
    { id: 'cloudfront', label: 'CloudFront & Amazon S3 — CDN delivery of static frontend assets.' },
    { id: 'apigw', label: 'API Gateway — REST endpoint receiving incident submissions.' },
    { id: 'lambda', label: 'AWS Lambda — Serverless handler orchestrating the RCA request.' },
    { id: 'bedrock', label: 'Amazon Bedrock — Generates the structured AI Root Cause Analysis report.' },
    { id: 'dynamodb', label: 'DynamoDB — Stores RCA report history for later inspection.' },
  ];

  const rcSvg = document.getElementById('rcagenSvg');
  const rcSvgMobile = document.getElementById('rcagenSvgMobile');
  const rcSvgs = [rcSvg, rcSvgMobile].filter(Boolean);
  const replayBtn = document.getElementById('replayRcagen');
  const rcStepIdxEl = document.getElementById('rcagenStepIdx');
  const rcStepCapEl = document.getElementById('rcagenStepCaption');
  const rcDefaultCaption = rcStepCapEl ? rcStepCapEl.textContent : '';
  let rcStaticStep = -1;
  let rcReplayHandler = null;

  function applyRcStaticStep(stepIndex) {
    if (!rcSvgs.length) return;
    if (stepIndex < 0 || stepIndex >= rcSteps.length) {
      rcSvgs.forEach(svg => {
        svg.classList.remove('has-step-focus');
        svg.querySelectorAll('[data-step-node]').forEach(n => n.classList.remove('is-step-active'));
        svg.querySelectorAll('[data-step-edge]').forEach(e => e.classList.remove('is-step-active'));
      });
      if (rcStepIdxEl) rcStepIdxEl.textContent = 'FLOW';
      if (rcStepCapEl) rcStepCapEl.textContent = rcDefaultCaption;
      return;
    }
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
    if (rcStepIdxEl) rcStepIdxEl.textContent = `STEP 0${stepIndex + 1}/0${rcSteps.length}`;
    if (rcStepCapEl) rcStepCapEl.textContent = step.label;
  }

  function stepRcStatic() {
    rcStaticStep = (rcStaticStep + 1) >= rcSteps.length ? 0 : rcStaticStep + 1;
    applyRcStaticStep(rcStaticStep);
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

  /* ============ MOTION (GSAP 3.12.5 + ScrollTrigger) ============ */
  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = () => window.matchMedia('(max-width: 767px)').matches;

  function setupMotion() {
    if (prefersReduced || typeof window.gsap === 'undefined') {
      if (replayBtn) {
        const span = replayBtn.querySelector('span');
        if (span) span.textContent = 'Step through flow';
        replayBtn.setAttribute('aria-label', 'Step through flow — RCAgen architecture diagram');
      }
      document.querySelectorAll('.diagram-hint-desktop, .diagram-hint-mobile').forEach(el => {
        el.textContent = 'Click diagram or step through';
      });
      return;
    }
    const gsap = window.gsap;
    const hasST = typeof window.ScrollTrigger !== 'undefined';
    if (hasST) gsap.registerPlugin(window.ScrollTrigger);

    // 1. Hero entrance sequence (strictly under 1.2s total, transform + opacity only)
    const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    heroTl
      .from('.hero-meta', { y: 12, opacity: 0, duration: 0.4 })
      .from('.hero-name', { y: 24, opacity: 0, duration: 0.55 }, '-=0.25')
      .from('.hero-role', { y: 16, opacity: 0, duration: 0.42 }, '-=0.35')
      .from('.hero-lead', { y: 14, opacity: 0, duration: 0.42 }, '-=0.32')
      .from('.hero-cta .btn', { y: 12, opacity: 0, duration: 0.38, stagger: 0.07 }, '-=0.28')
      .from('.hero-facts', { opacity: 0, duration: 0.35 }, '-=0.22')
      .from('.portrait-block', { y: 20, opacity: 0, duration: 0.6 }, 0.12);

    // 2. Section heading masked reveals (transform + opacity only)
    if (hasST) {
      document.querySelectorAll('[data-reveal-heading]').forEach(heading => {
        gsap.from(heading, {
          yPercent: 45,
          opacity: 0,
          duration: 0.62,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: heading,
            start: 'top 88%',
            once: true,
          },
        });
      });

      // Desktop-only gentle entrance for subtle structural blocks
      if (!isMobile()) {
        document.querySelectorAll('.exp-row, .stack-group, .profile-link').forEach(el => {
          gsap.from(el, {
            y: 18,
            opacity: 0,
            duration: 0.5,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 90%',
              once: true,
            },
          });
        });
      }
    }

    // 3. RCAgen SVG diagram: draw connectors, then travel request packets once; replay on tap
    const rcEdges = Array.from(document.querySelectorAll('#rcagenSvg .dg-edge'));
    const pulseStatic = document.getElementById('rcPulseStatic');
    const pulseApi = document.getElementById('rcPulseApi');
    const pulseDdb = document.getElementById('rcPulseDdb');

    const edgeMap = {};
    rcEdges.forEach(p => {
      const len = p.getTotalLength();
      edgeMap[p.id] = { el: p, len };
      p.style.strokeDasharray = `${len}`;
      p.style.strokeDashoffset = '0';
    });

    function travelAlong(dot, pathIds, duration, tl, position) {
      if (!dot) return;
      const segments = pathIds.map(id => edgeMap[id]).filter(Boolean);
      if (!segments.length) return;
      const total = segments.reduce((acc, s) => acc + s.len, 0);
      const startPt = segments[0].el.getPointAtLength(0);
      gsap.set(dot, { x: startPt.x, y: startPt.y });

      const proxy = { d: 0 };
      tl.set(dot, { opacity: 1 }, position);
      tl.to(proxy, {
        d: total,
        duration,
        ease: 'power1.inOut',
        onUpdate: () => {
          let rem = proxy.d;
          for (let i = 0; i < segments.length; i++) {
            const seg = segments[i];
            if (rem <= seg.len || i === segments.length - 1) {
              const pt = seg.el.getPointAtLength(Math.min(seg.len, Math.max(0, rem)));
              gsap.set(dot, { x: pt.x, y: pt.y });
              break;
            }
            rem -= seg.len;
          }
        },
      }, position);
      tl.to(dot, { opacity: 0, duration: 0.25 }, position + duration - 0.1);
    }

    let rcTimeline = null;
    function playRcagen() {
      applyRcStaticStep(-1);
      if (rcTimeline) rcTimeline.kill();
      rcEdges.forEach(p => {
        const len = edgeMap[p.id].len;
        gsap.set(p, { strokeDashoffset: len });
      });
      [pulseStatic, pulseApi, pulseDdb].forEach(d => {
        if (d) gsap.set(d, { opacity: 0 });
      });

      const tl = gsap.timeline();
      rcTimeline = tl;

      // Draw static frontend path
      if (edgeMap['rc-edge-cf']) tl.to(edgeMap['rc-edge-cf'].el, { strokeDashoffset: 0, duration: 0.42, ease: 'power2.out' }, 0);
      if (edgeMap['rc-edge-s3']) tl.to(edgeMap['rc-edge-s3'].el, { strokeDashoffset: 0, duration: 0.3, ease: 'power2.out' }, 0.32);

      // Draw API / AI / DB path
      if (edgeMap['rc-edge-apigw']) tl.to(edgeMap['rc-edge-apigw'].el, { strokeDashoffset: 0, duration: 0.42, ease: 'power2.out' }, 0.12);
      if (edgeMap['rc-edge-lambda']) tl.to(edgeMap['rc-edge-lambda'].el, { strokeDashoffset: 0, duration: 0.3, ease: 'power2.out' }, 0.48);
      if (edgeMap['rc-edge-bedrock']) tl.to(edgeMap['rc-edge-bedrock'].el, { strokeDashoffset: 0, duration: 0.32, ease: 'power2.out' }, 0.72);
      if (edgeMap['rc-edge-ddb']) tl.to(edgeMap['rc-edge-ddb'].el, { strokeDashoffset: 0, duration: 0.32, ease: 'power2.out' }, 0.78);

      // Travel request dots once along both paths
      travelAlong(pulseStatic, ['rc-edge-cf', 'rc-edge-s3'], 1.1, tl, 0.75);
      travelAlong(pulseApi, ['rc-edge-apigw', 'rc-edge-lambda', 'rc-edge-bedrock'], 1.45, tl, 0.95);
      travelAlong(pulseDdb, ['rc-edge-ddb'], 0.65, tl, 1.85);
    }

    if (rcSvg && rcEdges.length) {
      rcReplayHandler = playRcagen;
      if (hasST) {
        window.ScrollTrigger.create({
          trigger: rcSvg,
          start: 'top 82%',
          once: true,
          onEnter: playRcagen,
        });
      } else {
        playRcagen();
      }
    }

    // 4. DevOps pipeline SVG line draws with scroll
    const pipeLine = document.getElementById('pipeProgress');
    const pipeWrap = document.getElementById('pipelineWrap');
    if (pipeLine && pipeWrap && hasST) {
      const len = pipeLine.getTotalLength();
      pipeLine.style.strokeDasharray = `${len}`;
      pipeLine.style.strokeDashoffset = `${len}`;
      gsap.to(pipeLine, {
        strokeDashoffset: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: pipeWrap,
          start: 'top 85%',
          end: 'center 48%',
          scrub: true,
        },
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupMotion);
  } else {
    setupMotion();
  }
})();
