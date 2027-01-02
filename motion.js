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

    // Reusable helper: data-motion="reveal-heading" (masked line-by-line reveal)
    function bindHeadingReveal(el) {
      if (!el) return;
      if (!hasST) return;
      window.ScrollTrigger.create({
        trigger: el,
        start: 'top 88%',
        once: true,
        onEnter: () => {
          const split = splitLinesForReveal(el);
          if (!split.lines.length) {
            gsap.from(el, { yPercent: 40, opacity: 0, duration: tokens.dur.slow, ease: tokens.ease.out, clearProps: 'transform,opacity' });
            return;
          }
          gsap.from(split.lines, {
            yPercent: 112,
            opacity: 0,
            duration: 0.56,
            stagger: 0.06,
            ease: tokens.ease.out,
            onComplete: split.restore,
          });
        },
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

    // Split hero name lines into masked chars while preserving accessible name
    function splitHeroNameChars(el) {
      if (!el || el.dataset.splitDone === '1') return [];
      const original = el.innerHTML;
      const lines = original.split(/<br\s*\/?>/i).map(s => s.trim()).filter(Boolean);
      const plainText = lines.join(' ');
      if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', plainText);

      el.innerHTML = '';
      const sr = document.createElement('span');
      sr.className = 'sr-only';
      sr.textContent = plainText;
      el.appendChild(sr);

      const visual = document.createElement('span');
      visual.setAttribute('aria-hidden', 'true');
      const chars = [];

      lines.forEach(lineText => {
        const lineWrap = document.createElement('span');
        lineWrap.className = 'hero-name-line';
        for (const ch of lineText) {
          const span = document.createElement('span');
          span.className = 'hero-char';
          span.textContent = ch === ' ' ? '\u00A0' : ch;
          lineWrap.appendChild(span);
          chars.push(span);
        }
        visual.appendChild(lineWrap);
      });

      el.appendChild(visual);
      el.dataset.splitDone = '1';
      el._restoreHeroName = () => {
        el.innerHTML = original;
        delete el.dataset.splitDone;
      };
      return chars;
    }

    // Wrap element text into visual lines (restores original HTML after animation completes)
    function splitLinesForReveal(el) {
      if (!el || el.dataset.linesSplit === '1') return { lines: [], restore: () => {} };
      const original = el.innerHTML;
      const text = (el.textContent || '').trim();
      if (!text) return { lines: [], restore: () => {} };

      const words = text.split(/\s+/);
      el.textContent = '';
      const wordSpans = words.map((word, idx) => {
        const s = document.createElement('span');
        s.textContent = idx < words.length - 1 ? word + ' ' : word;
        s.style.display = 'inline';
        el.appendChild(s);
        return s;
      });

      const lineGroups = [];
      let currentTop = null;
      let bucket = [];
      wordSpans.forEach(s => {
        const top = Math.round(s.getBoundingClientRect().top);
        if (currentTop === null || Math.abs(top - currentTop) <= 4) {
          bucket.push(s.textContent);
          currentTop = top;
        } else {
          lineGroups.push(bucket.join('').trim());
          bucket = [s.textContent];
          currentTop = top;
        }
      });
      if (bucket.length) lineGroups.push(bucket.join('').trim());

      el.innerHTML = '';
      const inners = lineGroups.map(lineStr => {
        const outer = document.createElement('span');
        outer.className = 'mask-line';
        const inner = document.createElement('span');
        inner.className = 'mask-line-inner';
        inner.textContent = lineStr;
        outer.appendChild(inner);
        el.appendChild(outer);
        return inner;
      });

      el.dataset.linesSplit = '1';
      const restore = () => {
        if (el.dataset.linesSplit === '1') {
          el.innerHTML = original;
          delete el.dataset.linesSplit;
        }
      };
      return { lines: inners, restore };
    }

    // Hero entrance choreography (finishes within 1.4s total)
    function playHeroIntro() {
      const heroName = document.querySelector('.hero-name');
      const heroRole = document.querySelector('.hero-role');
      const heroLead = document.querySelector('.hero-lead');
      const portraitBlock = document.querySelector('.portrait-block');
      const portraitRule = document.querySelector('.portrait-rule');

      const chars = splitHeroNameChars(heroName);
      const roleSplit = splitLinesForReveal(heroRole);
      const leadSplit = splitLinesForReveal(heroLead);

      clearMotionPrep();

      const heroTl = gsap.timeline({
        defaults: { ease: tokens.ease.out },
        onComplete: () => {
          roleSplit.restore();
          leadSplit.restore();
          if (heroName && typeof heroName._restoreHeroName === 'function') {
            heroName._restoreHeroName();
          }
          if (portraitBlock) gsap.set(portraitBlock, { clearProps: 'clipPath,transform,opacity' });
          if (portraitRule) gsap.set(portraitRule, { clearProps: 'transform' });
        },
      });

      heroTl.from('.hero-meta', { y: 10, opacity: 0, duration: 0.32, clearProps: 'transform,opacity' }, 0);

      if (chars.length) {
        heroTl.from(
          chars,
          {
            yPercent: 112,
            opacity: 0,
            duration: 0.42,
            stagger: 0.028,
            clearProps: 'transform,opacity',
          },
          0.06
        );
      } else {
        heroTl.from('.hero-name', { y: tokens.dist.md, opacity: 0, duration: 0.45, clearProps: 'transform,opacity' }, 0.06);
      }

      if (portraitBlock) {
        heroTl.fromTo(
          portraitBlock,
          { clipPath: 'inset(100% 0% 0% 0%)' },
          { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.65, ease: tokens.ease.out },
          0.12
        );
      }

      if (portraitRule) {
        heroTl.fromTo(
          portraitRule,
          { scaleX: 0 },
          { scaleX: 1, duration: 0.5, ease: tokens.ease.out },
          0.36
        );
      }

      if (roleSplit.lines.length) {
        heroTl.from(
          roleSplit.lines,
          { yPercent: 110, opacity: 0, duration: 0.38, stagger: 0.05 },
          0.38
        );
      }

      if (leadSplit.lines.length) {
        heroTl.from(
          leadSplit.lines,
          { yPercent: 108, opacity: 0, duration: 0.38, stagger: 0.06 },
          0.48
        );
      }

      heroTl
        .from('.hero-honor', { y: 10, opacity: 0, duration: 0.34, clearProps: 'transform,opacity' }, 0.56)
        .from('.hero-cta .btn', { y: 12, opacity: 0, duration: 0.36, stagger: 0.06, clearProps: 'transform,opacity' }, 0.68)
        .from('.hero-facts', { y: 8, opacity: 0, duration: 0.34, clearProps: 'transform,opacity' }, 0.84);

      return heroTl;
    }

    // Desktop-only subtle portrait pointer parallax + magnetic CTA buttons
    function bindHeroPointerEffects() {
      const hero = document.querySelector('.hero');
      const portraitImg = document.querySelector('.portrait-img');
      const portraitLabel = document.querySelector('.portrait-label');
      const ctaBtns = Array.from(document.querySelectorAll('.hero-cta .btn'));
      const cleanups = [];

      if (hero && portraitImg) {
        const imgX = gsap.quickTo(portraitImg, 'x', { duration: 0.45, ease: 'power3.out' });
        const imgY = gsap.quickTo(portraitImg, 'y', { duration: 0.45, ease: 'power3.out' });
        const lblX = portraitLabel ? gsap.quickTo(portraitLabel, 'x', { duration: 0.5, ease: 'power3.out' }) : null;
        const lblY = portraitLabel ? gsap.quickTo(portraitLabel, 'y', { duration: 0.5, ease: 'power3.out' }) : null;

        const onMove = e => {
          const rect = hero.getBoundingClientRect();
          const nx = (e.clientX - rect.left) / rect.width - 0.5;
          const ny = (e.clientY - rect.top) / rect.height - 0.5;
          imgX(nx * 16);
          imgY(ny * 10);
          if (lblX && lblY) {
            lblX(nx * -6);
            lblY(ny * -4);
          }
        };
        const onLeave = () => {
          imgX(0);
          imgY(0);
          if (lblX && lblY) {
            lblX(0);
            lblY(0);
          }
        };
        hero.addEventListener('pointermove', onMove, { passive: true });
        hero.addEventListener('pointerleave', onLeave, { passive: true });
        cleanups.push(() => {
          hero.removeEventListener('pointermove', onMove);
          hero.removeEventListener('pointerleave', onLeave);
          gsap.set(portraitImg, { clearProps: 'transform' });
          if (portraitLabel) gsap.set(portraitLabel, { clearProps: 'transform' });
        });
      }

      ctaBtns.forEach(btn => {
        const bx = gsap.quickTo(btn, 'x', { duration: 0.28, ease: 'power3.out' });
        const by = gsap.quickTo(btn, 'y', { duration: 0.28, ease: 'power3.out' });
        const onMove = e => {
          const rect = btn.getBoundingClientRect();
          const nx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
          const ny = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
          bx(Math.max(-6, Math.min(6, nx * 6)));
          by(Math.max(-4, Math.min(4, ny * 4)));
        };
        const onLeave = () => {
          bx(0);
          by(0);
        };
        btn.addEventListener('pointermove', onMove, { passive: true });
        btn.addEventListener('pointerleave', onLeave, { passive: true });
        cleanups.push(() => {
          btn.removeEventListener('pointermove', onMove);
          btn.removeEventListener('pointerleave', onLeave);
          gsap.set(btn, { clearProps: 'transform' });
        });
      });

      return () => cleanups.forEach(fn => fn());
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

    mm.add('(min-width: 768px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
      const heroCleanup = bindHeroPointerEffects();
      // Cursor spotlight on project frames & profile cards (fine pointers only)
      const spotCards = Array.from(document.querySelectorAll('.diagram-frame, .shot-frame, .profile-link'));
      const cleanups = [];
      spotCards.forEach(card => {
        const onMove = e => {
          const rect = card.getBoundingClientRect();
          card.style.setProperty('--spot-x', `${(e.clientX - rect.left).toFixed(1)}px`);
          card.style.setProperty('--spot-y', `${(e.clientY - rect.top).toFixed(1)}px`);
          card.style.setProperty('--spot-o', '1');
        };
        const onLeave = () => {
          card.style.setProperty('--spot-o', '0');
        };
        card.addEventListener('pointermove', onMove, { passive: true });
        card.addEventListener('pointerleave', onLeave, { passive: true });
        cleanups.push(() => {
          card.removeEventListener('pointermove', onMove);
          card.removeEventListener('pointerleave', onLeave);
          card.style.removeProperty('--spot-o');
        });
      });
      return () => {
        if (typeof heroCleanup === 'function') heroCleanup();
        cleanups.forEach(fn => fn());
      };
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
        const wrap = document.getElementById('rcagenDiagramWrap');
        if (hasST && wrap) {
          const totalSteps = (app.rcSteps || []).length || 6;
          let activeStep = -1;
          window.ScrollTrigger.create({
            trigger: wrap,
            start: 'top 92px',
            end: '+=900',
            pin: true,
            pinSpacing: true,
            anticipatePin: 1,
            onEnter: () => {
              if (typeof app.isRcStepLocked === 'function' && app.isRcStepLocked()) return;
              activeStep = 0;
              if (typeof app.applyRcStaticStep === 'function') app.applyRcStaticStep(0);
            },
            onUpdate: self => {
              if (typeof app.isRcStepLocked === 'function' && app.isRcStepLocked()) return;
              const idx = Math.min(totalSteps - 1, Math.floor(self.progress * totalSteps));
              if (idx !== activeStep) {
                activeStep = idx;
                if (typeof app.applyRcStaticStep === 'function') app.applyRcStaticStep(idx);
              }
            },
            onLeave: () => {
              if (typeof app.isRcStepLocked === 'function' && app.isRcStepLocked()) return;
              activeStep = -1;
              if (typeof app.applyRcStaticStep === 'function') app.applyRcStaticStep(-1);
              playDesktop();
            },
            onLeaveBack: () => {
              if (typeof app.isRcStepLocked === 'function' && app.isRcStepLocked()) return;
              activeStep = -1;
              if (typeof app.applyRcStaticStep === 'function') app.applyRcStaticStep(-1);
            },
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
          const totalSteps = (app.rcSteps || []).length || 6;
          let activeStep = -1;
          window.ScrollTrigger.create({
            trigger: app.rcSvgMobile,
            start: 'top 72%',
            end: 'bottom 35%',
            onUpdate: self => {
              if (typeof app.isRcStepLocked === 'function' && app.isRcStepLocked()) return;
              const idx = Math.min(totalSteps - 1, Math.floor(self.progress * totalSteps));
              if (idx !== activeStep) {
                activeStep = idx;
                if (typeof app.applyRcStaticStep === 'function') app.applyRcStaticStep(idx);
              }
            },
            onLeave: () => {
              if (typeof app.isRcStepLocked === 'function' && app.isRcStepLocked()) return;
              activeStep = -1;
              if (typeof app.applyRcStaticStep === 'function') app.applyRcStaticStep(-1);
            },
            onLeaveBack: () => {
              if (typeof app.isRcStepLocked === 'function' && app.isRcStepLocked()) return;
              activeStep = -1;
              if (typeof app.applyRcStaticStep === 'function') app.applyRcStaticStep(-1);
            },
          });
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
