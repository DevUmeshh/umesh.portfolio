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

    // Reusable helper: data-motion="reveal-heading" (calm, zero-thrash masked rise)
    function bindHeadingReveal(el) {
      if (!el) return;
      gsap.from(el, {
        y: 16,
        opacity: 0,
        duration: 0.46,
        ease: tokens.ease.out,
        clearProps: 'transform,opacity',
        scrollTrigger: hasST ? { trigger: el, start: 'top 90%', once: true } : undefined,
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

    // Hero entrance choreography (crisp, authentic, finishes under 0.9s)
    function playHeroIntro() {
      const portraitBlock = document.querySelector('.portrait-block');
      const portraitRule = document.querySelector('.portrait-rule');

      clearMotionPrep();

      const heroTl = gsap.timeline({
        defaults: { ease: tokens.ease.out },
        onComplete: () => {
          if (portraitBlock) gsap.set(portraitBlock, { clearProps: 'clipPath,transform,opacity' });
          if (portraitRule) gsap.set(portraitRule, { clearProps: 'transform' });
        },
      });

      heroTl
        .from('.hero-meta', { y: 10, opacity: 0, duration: 0.34, clearProps: 'transform,opacity' }, 0)
        .from('.hero-name', { y: 18, opacity: 0, duration: 0.46, clearProps: 'transform,opacity' }, 0.06)
        .from('.hero-role', { y: 12, opacity: 0, duration: 0.4, clearProps: 'transform,opacity' }, 0.16)
        .from('.hero-lead', { y: 12, opacity: 0, duration: 0.4, clearProps: 'transform,opacity' }, 0.24)
        .from('.hero-honor', { y: 10, opacity: 0, duration: 0.36, clearProps: 'transform,opacity' }, 0.34)
        .from('.hero-cta .btn', { y: 10, opacity: 0, duration: 0.34, stagger: 0.06, clearProps: 'transform,opacity' }, 0.42)
        .from('.hero-facts', { y: 8, opacity: 0, duration: 0.32, clearProps: 'transform,opacity' }, 0.54);

      if (portraitBlock) {
        heroTl.fromTo(
          portraitBlock,
          { clipPath: 'inset(100% 0% 0% 0%)' },
          { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.62, ease: tokens.ease.out },
          0.1
        );
      }

      if (portraitRule) {
        heroTl.fromTo(
          portraitRule,
          { scaleX: 0 },
          { scaleX: 1, duration: 0.48, ease: tokens.ease.out },
          0.34
        );
      }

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
        if (typeof app.clearRcStepLock === 'function') app.clearRcStepLock();
        if (typeof app.applyRcStaticStep === 'function') app.applyRcStaticStep(-1);
        if (tl) tl.kill();
        edges.forEach(p => gsap.set(p, { strokeDashoffset: edgeMap[p.id].len }));
        [pulseStatic, pulseApi, pulseDdb].forEach(d => {
          if (d) gsap.set(d, { opacity: 0 });
        });
        tl = gsap.timeline();
        if (edgeMap[ids.cf]) tl.to(edgeMap[ids.cf].el, { strokeDashoffset: 0, duration: 0.42, ease: tokens.ease.soft }, 0);
        if (edgeMap[ids.s3]) tl.to(edgeMap[ids.s3].el, { strokeDashoffset: 0, duration: 0.42, ease: tokens.ease.soft }, 0.08);
        if (edgeMap[ids.apigw]) tl.to(edgeMap[ids.apigw].el, { strokeDashoffset: 0, duration: 0.34, ease: tokens.ease.soft }, 0.42);
        if (edgeMap[ids.lambda]) tl.to(edgeMap[ids.lambda].el, { strokeDashoffset: 0, duration: 0.34, ease: tokens.ease.soft }, 0.72);
        if (edgeMap[ids.bedrock]) tl.to(edgeMap[ids.bedrock].el, { strokeDashoffset: 0, duration: 0.34, ease: tokens.ease.soft }, 1.02);

        travelAlong(pulseStatic, [ids.cf], edgeMap, 0.7, tl, 0.12);
        travelAlong(pulseDdb, [ids.s3], edgeMap, 0.7, tl, 0.2);
        travelAlong(pulseApi, [ids.apigw, ids.lambda, ids.bedrock], edgeMap, 1.3, tl, 0.62);
      };
    }

    // Use gsap.matchMedia() for desktop, mobile, and reduced motion
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: reduce)', () => {
      revealAll();
      document.querySelectorAll('[data-pipe-stage], [data-pm-stage]').forEach(el => el.classList.add('is-lit'));
      document.querySelectorAll('.sec-kicker').forEach(el => el.style.setProperty('--kicker-scale', '1'));
      if (typeof app.setRcReplayHandler === 'function') app.setRcReplayHandler(null);
      if (typeof app.setLightboxAnimator === 'function') app.setLightboxAnimator(null);
      if (typeof app.setStaticModeLabels === 'function') app.setStaticModeLabels();
    });

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      playHeroIntro();

      // Declarative [data-motion] bindings
      document.querySelectorAll('[data-motion="reveal-heading"]').forEach(bindHeadingReveal);
      document.querySelectorAll('[data-motion="fade-up"]').forEach(el => bindFadeUp(el));

      // Subtle scroll depth parallax on JalRakshya screenshot frame (transform-only)
      const jalImg = document.querySelector('.shot-frame img');
      const jalFrame = document.querySelector('.shot-frame');
      if (jalImg && jalFrame && hasST) {
        gsap.fromTo(
          jalImg,
          { yPercent: -2.5, scale: 1.05 },
          {
            yPercent: 2.5,
            scale: 1.05,
            ease: 'none',
            scrollTrigger: {
              trigger: jalFrame,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }

      // Section kickers draw their line once on scroll enter
      if (hasST) {
        document.querySelectorAll('.sec-kicker').forEach(kicker => {
          gsap.fromTo(
            kicker,
            { '--kicker-scale': 0 },
            {
              '--kicker-scale': 1,
              duration: 0.48,
              ease: tokens.ease.out,
              scrollTrigger: { trigger: kicker, start: 'top 90%', once: true },
            }
          );
        });
      }

      // Stack rows stagger in + icons draw their strokes once
      if (hasST) {
        document.querySelectorAll('.stack-group').forEach(group => {
          const rows = group.querySelectorAll('.stack-row');
          if (rows.length) {
            gsap.from(rows, {
              y: 14,
              opacity: 0,
              duration: 0.38,
              stagger: 0.045,
              ease: tokens.ease.soft,
              clearProps: 'transform,opacity',
              scrollTrigger: { trigger: group, start: 'top 86%', once: true },
            });
          }
          const shapes = Array.from(group.querySelectorAll('.stack-icon svg path, .stack-icon svg circle, .stack-icon svg rect, .stack-icon svg ellipse, .stack-icon svg line'));
          const drawable = shapes.filter(s => typeof s.getTotalLength === 'function');
          if (drawable.length) {
            drawable.forEach(s => {
              try {
                const len = s.getTotalLength();
                s.style.strokeDasharray = `${len}`;
                s.style.strokeDashoffset = `${len}`;
              } catch (_) { /* ignore */ }
            });
            gsap.to(drawable, {
              strokeDashoffset: 0,
              duration: 0.65,
              stagger: 0.02,
              ease: tokens.ease.soft,
              clearProps: 'strokeDasharray,strokeDashoffset',
              scrollTrigger: { trigger: group, start: 'top 84%', once: true },
            });
          }
        });
      }

      // Achievement photos reveal with clip-path wipe
      if (hasST) {
        document.querySelectorAll('.ach-trigger').forEach((trigger, i) => {
          gsap.fromTo(
            trigger,
            { clipPath: 'inset(100% 0% 0% 0%)' },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              duration: 0.62,
              delay: i * 0.08,
              ease: tokens.ease.out,
              clearProps: 'clipPath',
              scrollTrigger: { trigger: trigger.closest('.ach-card') || trigger, start: 'top 88%', once: true },
            }
          );
        });
      }

      // CGPA 9.86 count-up once (final value stays in HTML)
      if (hasST) {
        document.querySelectorAll('[data-count-to]').forEach(el => {
          const target = parseFloat(el.getAttribute('data-count-to') || '0');
          if (!Number.isFinite(target)) return;
          const proxy = { v: 0 };
          window.ScrollTrigger.create({
            trigger: el,
            start: 'top 90%',
            once: true,
            onEnter: () => {
              gsap.to(proxy, {
                v: target,
                duration: 0.9,
                ease: 'power2.out',
                onUpdate: () => { el.textContent = proxy.v.toFixed(2); },
                onComplete: () => { el.textContent = target.toFixed(2); },
              });
            },
          });
        });
      }

      // FLIP-style lightbox open & close from clicked thumbnail
      if (typeof app.setLightboxAnimator === 'function') {
        app.setLightboxAnimator({
          open(panel, backdrop, fromRect) {
            if (!panel) return;
            gsap.killTweensOf([panel, backdrop].filter(Boolean));
            if (backdrop) gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.24, ease: 'power2.out' });
            const toRect = panel.getBoundingClientRect();
            if (fromRect && toRect.width > 0 && toRect.height > 0) {
              const dx = (fromRect.left + fromRect.width / 2) - (toRect.left + toRect.width / 2);
              const dy = (fromRect.top + fromRect.height / 2) - (toRect.top + toRect.height / 2);
              const sx = Math.max(0.2, Math.min(0.95, fromRect.width / toRect.width));
              const sy = Math.max(0.2, Math.min(0.95, fromRect.height / toRect.height));
              const scale = Math.max(sx, sy);
              gsap.fromTo(
                panel,
                { x: dx, y: dy, scale, opacity: 0.6 },
                { x: 0, y: 0, scale: 1, opacity: 1, duration: 0.36, ease: tokens.ease.out, clearProps: 'transform,opacity' }
              );
            } else {
              gsap.fromTo(panel, { scale: 0.94, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: tokens.ease.out, clearProps: 'transform,opacity' });
            }
          },
          close(panel, backdrop, toRect, onDone) {
            if (!panel) return onDone();
            gsap.killTweensOf([panel, backdrop].filter(Boolean));
            if (backdrop) gsap.to(backdrop, { opacity: 0, duration: 0.22, ease: 'power2.in' });
            const fromRect = panel.getBoundingClientRect();
            if (toRect && fromRect.width > 0 && fromRect.height > 0 && toRect.bottom > 0 && toRect.top < window.innerHeight) {
              const dx = (toRect.left + toRect.width / 2) - (fromRect.left + fromRect.width / 2);
              const dy = (toRect.top + toRect.height / 2) - (fromRect.top + fromRect.height / 2);
              const scale = Math.max(0.2, Math.min(0.95, Math.max(toRect.width / fromRect.width, toRect.height / fromRect.height)));
              gsap.to(panel, {
                x: dx,
                y: dy,
                scale,
                opacity: 0,
                duration: 0.26,
                ease: 'power2.in',
                onComplete: () => {
                  gsap.set([panel, backdrop].filter(Boolean), { clearProps: 'transform,opacity' });
                  onDone();
                },
              });
            } else {
              gsap.to(panel, {
                scale: 0.94,
                opacity: 0,
                duration: 0.22,
                ease: 'power2.in',
                onComplete: () => {
                  gsap.set([panel, backdrop].filter(Boolean), { clearProps: 'transform,opacity' });
                  onDone();
                },
              });
            }
          },
        });
      }

      // Experience timeline drawn rail + staggered rows & bullets
      const expList = document.getElementById('expList');
      const expRail = document.getElementById('expRailProgress');
      if (expList && expRail && hasST) {
        gsap.fromTo(
          expRail,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: expList,
              start: 'top 80%',
              end: 'bottom 60%',
              scrub: true,
            },
          }
        );
      }
      if (hasST) {
        document.querySelectorAll('.exp-row').forEach(row => {
          const bullets = row.querySelectorAll('.exp-bullets li');
          const tl = gsap.timeline({
            scrollTrigger: { trigger: row, start: 'top 86%', once: true },
          });
          tl.from(row, { y: 18, opacity: 0, duration: 0.48, ease: tokens.ease.soft, clearProps: 'transform,opacity' });
          if (bullets.length) {
            tl.from(
              bullets,
              { y: 10, opacity: 0, duration: 0.34, stagger: 0.055, ease: tokens.ease.soft, clearProps: 'transform,opacity' },
              '-=0.22'
            );
          }
        });
      }

      // Desktop DevOps pipeline: line draws + packet travels Code -> Monitor, lighting each node
      const pipeLine = document.getElementById('pipeProgress');
      const pipeWrap = document.getElementById('pipelineWrap');
      const pipePacket = document.getElementById('pipePacket');
      const pipeStages = Array.from(document.querySelectorAll('[data-pipe-stage]'));
      if (pipeLine && pipeWrap && hasST) {
        const len = pipeLine.getTotalLength();
        pipeLine.style.strokeDasharray = `${len}`;
        pipeLine.style.strokeDashoffset = `${len}`;
        const startX = 88;
        const endX = 872;
        const thresholds = [0.0, 0.25, 0.5, 0.75, 0.98];

        gsap.to(pipeLine, {
          strokeDashoffset: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: pipeWrap,
            start: 'top 82%',
            end: 'center 46%',
            scrub: true,
            onUpdate: self => {
              const p = self.progress;
              if (pipePacket) {
                gsap.set(pipePacket, {
                  x: (endX - startX) * p,
                  opacity: p > 0.01 && p < 0.995 ? 1 : 0,
                });
              }
              pipeStages.forEach((stage, i) => {
                stage.classList.toggle('is-lit', p >= thresholds[i]);
              });
            },
          },
        });
      }

      // Mobile vertical pipeline: rail draws + packet travels 01 -> 05, lighting each node
      const pmWrap = document.getElementById('pipelineMobileWrap');
      const pmRail = document.getElementById('pipeMobileProgress');
      const pmPacket = document.getElementById('pipeMobilePacket');
      const pmStages = Array.from(document.querySelectorAll('[data-pm-stage]'));
      if (pmWrap && pmRail && hasST) {
        const thresholds = [0.0, 0.25, 0.5, 0.75, 0.98];
        gsap.fromTo(
          pmRail,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: pmWrap,
              start: 'top 84%',
              end: 'bottom 46%',
              scrub: true,
              onUpdate: self => {
                const p = self.progress;
                if (pmPacket) {
                  const travelH = Math.max(0, pmRail.offsetHeight - 12);
                  gsap.set(pmPacket, {
                    y: travelH * p,
                    opacity: p > 0.01 && p < 0.995 ? 1 : 0,
                  });
                }
                pmStages.forEach((stage, i) => {
                  stage.classList.toggle('is-lit', p >= thresholds[i]);
                });
              },
            },
          }
        );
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
