(() => {
  'use strict';

  const root = document.documentElement;
  const app = window.PortfolioApp || {};

  function clearMotionPrep() {
    if (window.__motionFallbackTimer) {
      clearTimeout(window.__motionFallbackTimer);
      window.__motionFallbackTimer = null;
    }
    root.classList.remove('motion-prep');
  }

  function readCssMs(name, fallbackSec) {
    const raw = getComputedStyle(root).getPropertyValue(name).trim();
    if (!raw) return fallbackSec;
    if (raw.endsWith('ms')) return parseFloat(raw) / 1000;
    if (raw.endsWith('s')) return parseFloat(raw);
    const n = parseFloat(raw);
    return Number.isFinite(n) ? n / 1000 : fallbackSec;
  }

  function readCssPx(name, fallbackPx) {
    const raw = getComputedStyle(root).getPropertyValue(name).trim();
    const n = parseFloat(raw);
    return Number.isFinite(n) ? n : fallbackPx;
  }

  const tokens = {
    dur: {
      fast: readCssMs('--m-dur-fast', 0.18),
      base: readCssMs('--m-dur-base', 0.38),
      slow: readCssMs('--m-dur-slow', 0.62),
    },
    dist: {
      sm: readCssPx('--m-dist-sm', 14),
      md: readCssPx('--m-dist-md', 24),
    },
    stagger: readCssMs('--m-stagger', 0.06),
    ease: {
      out: 'power3.out',
      inOut: 'power2.inOut',
      soft: 'power2.out',
    },
  };

  function revealAll() {
    clearMotionPrep();
    document.querySelectorAll('[data-motion-hero], [data-motion]').forEach(el => {
      el.style.opacity = '';
      el.style.transform = '';
      el.style.clipPath = '';
    });
  }

  function initMotion() {
    const gsap = window.gsap;
    const hasST = typeof window.ScrollTrigger !== 'undefined';

    // No GSAP loaded: reveal everything immediately and keep static step controls
    if (typeof gsap === 'undefined') {
      revealAll();
      if (typeof app.setStaticModeLabels === 'function') app.setStaticModeLabels();
      return;
    }

    if (hasST) gsap.registerPlugin(window.ScrollTrigger);

    // Reusable helper: animate a packet dot along sequential SVG path elements
    function travelAlong(dot, pathIds, edgeMap, duration, tl, position) {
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

    // Reusable helper: data-motion="fade-up"
    function bindFadeUp(el, opts = {}) {
      gsap.from(el, {
        y: opts.distance ?? tokens.dist.sm,
        opacity: 0,
        duration: opts.duration ?? tokens.dur.base,
        ease: tokens.ease.soft,
        clearProps: 'transform,opacity',
        scrollTrigger: hasST ? { trigger: el, start: opts.start || 'top 90%', once: true } : undefined,
      });
    }

    // Reusable helper: data-motion="reveal-heading"
    function bindHeadingReveal(el) {
      gsap.from(el, {
        yPercent: 45,
        opacity: 0,
        duration: tokens.dur.slow,
        ease: tokens.ease.out,
        clearProps: 'transform,opacity',
        scrollTrigger: hasST ? { trigger: el, start: 'top 88%', once: true } : undefined,
      });
    }

    // Reusable helper: data-motion="stagger-group"
    function bindStaggerGroup(group, opts = {}) {
      const children = Array.from(group.children);
      if (!children.length) return;
      gsap.from(children, {
        y: opts.distance ?? tokens.dist.sm,
        opacity: 0,
        duration: opts.duration ?? tokens.dur.base,
        stagger: opts.stagger ?? tokens.stagger,
        ease: tokens.ease.soft,
        clearProps: 'transform,opacity',
        scrollTrigger: hasST ? { trigger: group, start: 'top 88%', once: true } : undefined,
      });
    }

    // Reusable helper: data-motion="draw-line"
    function bindDrawLine(pathEl, triggerEl, opts = {}) {
      if (!pathEl || typeof pathEl.getTotalLength !== 'function') return;
      const len = pathEl.getTotalLength();
      pathEl.style.strokeDasharray = `${len}`;
      pathEl.style.strokeDashoffset = `${len}`;
      gsap.to(pathEl, {
        strokeDashoffset: 0,
        ease: opts.scrub ? 'none' : tokens.ease.out,
        duration: opts.scrub ? undefined : (opts.duration ?? tokens.dur.slow),
        scrollTrigger: hasST
          ? {
              trigger: triggerEl || pathEl,
              start: opts.start || 'top 85%',
              end: opts.end || 'center 48%',
              scrub: Boolean(opts.scrub),
              once: !opts.scrub,
            }
          : undefined,
      });
    }

    // Hero entrance helper
    function playHeroIntro() {
      clearMotionPrep();
      const heroTl = gsap.timeline({ defaults: { ease: tokens.ease.out } });
      heroTl
        .from('.hero-meta', { y: 12, opacity: 0, duration: 0.4, clearProps: 'transform,opacity' })
        .from('.hero-name', { y: tokens.dist.md, opacity: 0, duration: 0.55, clearProps: 'transform,opacity' }, '-=0.25')
        .from('.hero-role', { y: 16, opacity: 0, duration: 0.42, clearProps: 'transform,opacity' }, '-=0.35')
        .from('.hero-lead', { y: tokens.dist.sm, opacity: 0, duration: 0.42, clearProps: 'transform,opacity' }, '-=0.32')
        .from('.hero-cta .btn', { y: 12, opacity: 0, duration: tokens.dur.base, stagger: 0.07, clearProps: 'transform,opacity' }, '-=0.28')
        .from('.hero-facts', { opacity: 0, duration: 0.35, clearProps: 'opacity' }, '-=0.22')
        .from('.portrait-block', { y: 20, opacity: 0, duration: 0.6, clearProps: 'transform,opacity' }, 0.12);
      return heroTl;
    }

    // RCAgen diagram playback helper (works for both desktop & mobile SVGs)
    function createRcagenPlayer(svgEl, ids) {
      if (!svgEl) return null;
      const edges = Array.from(svgEl.querySelectorAll('.dg-edge'));
      const edgeMap = {};
      edges.forEach(p => {
        const len = p.getTotalLength();
        edgeMap[p.id] = { el: p, len };
        p.style.strokeDasharray = `${len}`;
        p.style.strokeDashoffset = '0';
      });
      const pulseStatic = document.getElementById(ids.pulseStatic);
      const pulseApi = document.getElementById(ids.pulseApi);
      const pulseDdb = document.getElementById(ids.pulseDdb);
      let tl = null;

      return () => {
        if (typeof app.applyRcStaticStep === 'function') app.applyRcStaticStep(-1);
        if (tl) tl.kill();
        edges.forEach(p => gsap.set(p, { strokeDashoffset: edgeMap[p.id].len }));
        [pulseStatic, pulseApi, pulseDdb].forEach(d => {
          if (d) gsap.set(d, { opacity: 0 });
        });
        tl = gsap.timeline();
        if (edgeMap[ids.cf]) tl.to(edgeMap[ids.cf].el, { strokeDashoffset: 0, duration: 0.42, ease: tokens.ease.soft }, 0);
        if (edgeMap[ids.s3]) tl.to(edgeMap[ids.s3].el, { strokeDashoffset: 0, duration: 0.3, ease: tokens.ease.soft }, 0.32);
        if (edgeMap[ids.apigw]) tl.to(edgeMap[ids.apigw].el, { strokeDashoffset: 0, duration: 0.42, ease: tokens.ease.soft }, 0.12);
        if (edgeMap[ids.lambda]) tl.to(edgeMap[ids.lambda].el, { strokeDashoffset: 0, duration: 0.3, ease: tokens.ease.soft }, 0.48);
        if (edgeMap[ids.bedrock]) tl.to(edgeMap[ids.bedrock].el, { strokeDashoffset: 0, duration: 0.32, ease: tokens.ease.soft }, 0.72);
        if (edgeMap[ids.ddb]) tl.to(edgeMap[ids.ddb].el, { strokeDashoffset: 0, duration: 0.32, ease: tokens.ease.soft }, 0.78);

        travelAlong(pulseStatic, [ids.cf, ids.s3], edgeMap, 1.1, tl, 0.75);
        travelAlong(pulseApi, [ids.apigw, ids.lambda, ids.bedrock], edgeMap, 1.45, tl, 0.95);
        travelAlong(pulseDdb, [ids.ddb], edgeMap, 0.65, tl, 1.85);
      };
    }

    // Use gsap.matchMedia() for desktop, mobile, and reduced motion
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: reduce)', () => {
      revealAll();
      if (typeof app.setRcReplayHandler === 'function') app.setRcReplayHandler(null);
      if (typeof app.setStaticModeLabels === 'function') app.setStaticModeLabels();
    });

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      playHeroIntro();

      // Declarative [data-motion] bindings
      document.querySelectorAll('[data-motion="reveal-heading"]').forEach(bindHeadingReveal);
      document.querySelectorAll('[data-motion="fade-up"]').forEach(el => bindFadeUp(el));

      // DevOps pipeline draw on scroll
      const pipeLine = document.getElementById('pipeProgress');
      const pipeWrap = document.getElementById('pipelineWrap');
      if (pipeLine && pipeWrap) {
        bindDrawLine(pipeLine, pipeWrap, { scrub: true, start: 'top 85%', end: 'center 48%' });
      }
    });

    mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
      document.querySelectorAll('[data-motion="stagger-group"]').forEach(group => bindStaggerGroup(group));

      const playDesktop = createRcagenPlayer(app.rcSvg, {
        cf: 'rc-edge-cf',
        s3: 'rc-edge-s3',
        apigw: 'rc-edge-apigw',
        lambda: 'rc-edge-lambda',
        bedrock: 'rc-edge-bedrock',
        ddb: 'rc-edge-ddb',
        pulseStatic: 'rcPulseStatic',
        pulseApi: 'rcPulseApi',
        pulseDdb: 'rcPulseDdb',
      });
      if (playDesktop) {
        if (typeof app.setRcReplayHandler === 'function') app.setRcReplayHandler(playDesktop);
        if (hasST && app.rcSvg) {
          window.ScrollTrigger.create({
            trigger: app.rcSvg,
            start: 'top 82%',
            once: true,
            onEnter: playDesktop,
          });
        } else {
          playDesktop();
        }
      }
    });

    mm.add('(max-width: 767px) and (prefers-reduced-motion: no-preference)', () => {
      const playMobile = createRcagenPlayer(app.rcSvgMobile, {
        cf: 'rc-m-edge-cf',
        s3: 'rc-m-edge-s3',
        apigw: 'rc-m-edge-apigw',
        lambda: 'rc-m-edge-lambda',
        bedrock: 'rc-m-edge-bedrock',
        ddb: 'rc-m-edge-ddb',
        pulseStatic: 'rcPulseStaticM',
        pulseApi: 'rcPulseApiM',
        pulseDdb: 'rcPulseDdbM',
      });
      if (playMobile) {
        if (typeof app.setRcReplayHandler === 'function') app.setRcReplayHandler(playMobile);
        if (hasST && app.rcSvgMobile) {
          window.ScrollTrigger.create({
            trigger: app.rcSvgMobile,
            start: 'top 85%',
            once: true,
            onEnter: playMobile,
          });
        } else {
          playMobile();
        }
      }
    });

    window.PortfolioMotion = {
      tokens,
      revealAll,
      bindFadeUp,
      bindHeadingReveal,
      bindStaggerGroup,
      bindDrawLine,
      travelAlong,
      matchMedia: mm,
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMotion);
  } else {
    initMotion();
  }
})();
