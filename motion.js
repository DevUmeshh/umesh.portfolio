(() => {
  'use strict';

  const root = document.documentElement;
  const gsap = window.gsap;
  const hasST = typeof window.ScrollTrigger !== 'undefined';

  function clearPrep() {
    if (window.__motionFallbackTimer) {
      clearTimeout(window.__motionFallbackTimer);
      window.__motionFallbackTimer = null;
    }
    root.classList.remove('motion-prep');
  }

  function scrambleText(el, finalText, durationMs = 520) {
    if (!el) return;
    const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/·';
    const start = performance.now();
    const len = finalText.length;
    function frame(now) {
      const p = Math.min(1, (now - start) / durationMs);
      const revealed = Math.floor(p * len);
      let out = '';
      for (let i = 0; i < len; i++) {
        const ch = finalText[i];
        out += (i < revealed || ch === ' ' || ch === '·' || ch === '&') ? ch : glyphs[Math.floor(Math.random() * glyphs.length)];
      }
      el.textContent = out;
      if (p < 1) requestAnimationFrame(frame);
      else el.textContent = finalText;
    }
    requestAnimationFrame(frame);
  }

  function splitNameChars(el) {
    if (!el || el.dataset.split === '1') return [];
    const visual = el.querySelector('.name-visual');
    const raw = el.getAttribute('data-split-name') || '';
    if (!visual || !raw) return [];
    visual.innerHTML = '';
    const chars = [];
    raw.split('|').forEach(line => {
      const row = document.createElement('span');
      row.className = 'char-line';
      for (const ch of line) {
        const s = document.createElement('span');
        s.className = 'char-span';
        s.textContent = ch === ' ' ? '\u00A0' : ch;
        row.appendChild(s);
        chars.push(s);
      }
      visual.appendChild(row);
    });
    el.dataset.split = '1';
    return chars;
  }

  function initWordHighlight() {
    const el = document.getElementById('wordHighlight');
    if (!el || !hasST || typeof gsap === 'undefined') return;
    const words = (el.textContent || '').trim().split(/\s+/);
    el.textContent = '';
    const spans = words.map((w, idx) => {
      const s = document.createElement('span');
      s.className = 'wh-word';
      s.textContent = w + (idx < words.length - 1 ? ' ' : '');
      el.appendChild(s);
      return s;
    });
    gsap.set(spans, { opacity: 0.24 });
    window.ScrollTrigger.create({
      trigger: el,
      start: 'top 84%',
      end: 'bottom 45%',
      scrub: true,
      onUpdate: self => {
        const lit = Math.floor(self.progress * (spans.length + 1));
        spans.forEach((s, i) => { s.style.opacity = i < lit ? '1' : '0.24'; });
      },
    });
  }

  function init() {
    if (typeof gsap === 'undefined') { clearPrep(); return; }
    if (hasST) gsap.registerPlugin(window.ScrollTrigger);

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: reduce)', () => {
      clearPrep();
      document.querySelectorAll('[data-exp-node]').forEach(n => n.classList.add('is-lit'));
    });

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const playHero = () => {
        clearPrep();
        const nameEl = document.querySelector('[data-split-name]');
        const chars = splitNameChars(nameEl);
        const card = document.querySelector('.portrait-card');
        const rule = document.querySelector('.portrait-rule');
        const chips = document.querySelectorAll('.float-chip');
        const role = document.querySelector('[data-scramble]');

        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
        if (chars.length) {
          tl.fromTo(chars, { yPercent: 112, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.48, stagger: 0.032, clearProps: 'transform,opacity' }, 0);
        }
        tl.fromTo('[data-motion-hero]:not(.portrait-card)', { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.42, stagger: 0.06, clearProps: 'transform,opacity' }, 0.06);
        if (card) tl.fromTo(card, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.62, clearProps: 'clipPath' }, 0.1);
        if (rule) tl.fromTo(rule, { scaleX: 0 }, { scaleX: 1, duration: 0.48, clearProps: 'transform' }, 0.36);
        if (chips.length) tl.fromTo(chips, { y: 12, opacity: 0, scale: 0.94 }, { y: 0, opacity: 1, scale: 1, duration: 0.38, stagger: 0.06, clearProps: 'transform,opacity' }, 0.4);
        if (role) setTimeout(() => scrambleText(role, role.getAttribute('data-scramble') || role.textContent, 520), 140);

        document.querySelectorAll('[data-count]').forEach(el => {
          const target = parseFloat(el.getAttribute('data-count') || '0');
          const dec = parseInt(el.getAttribute('data-decimals') || '1', 10);
          const suffix = el.getAttribute('data-suffix') || '';
          const proxy = { v: 0 };
          gsap.to(proxy, {
            v: target, duration: 0.65, ease: 'power2.out', delay: 0.1,
            onUpdate: () => { el.textContent = proxy.v.toFixed(dec) + suffix; },
            onComplete: () => { el.textContent = target.toFixed(dec) + suffix; },
          });
        });
      };

      // Boot intro ("terraform apply", < 1.3s, skippable, once per session)
      const boot = document.getElementById('bootOverlay');
      const bootBar = document.getElementById('bootBar');
      const bootSkip = document.getElementById('bootSkip');
      let seen = false;
      try { seen = sessionStorage.getItem('bootSeen') === '1'; } catch (_) {}

      if (boot && !seen) {
        try { sessionStorage.setItem('bootSeen', '1'); } catch (_) {}
        let done = false;
        const finish = () => {
          if (done) return; done = true;
          boot.hidden = true; playHero();
        };
        if (bootSkip) bootSkip.addEventListener('click', finish, { once: true });
        boot.hidden = false;
        const lines = boot.querySelectorAll('.boot-line');
        const bt = gsap.timeline({ onComplete: finish });
        bt.fromTo(lines, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.14, stagger: 0.11, ease: 'power2.out' }, 0)
          .fromTo(bootBar, { scaleX: 0 }, { scaleX: 1, duration: 0.68, ease: 'power2.inOut' }, 0)
          .to(boot, { opacity: 0, duration: 0.2, ease: 'power2.out' }, 0.72);
      } else {
        playHero();
      }

      if (hasST) {
        // Section kickers & headings
        document.querySelectorAll('.sec-kicker').forEach(k => {
          gsap.fromTo(k, { '--kicker-scale': 0 }, { '--kicker-scale': 1, duration: 0.45, ease: 'power3.out', scrollTrigger: { trigger: k, start: 'top 90%', once: true } });
        });
        document.querySelectorAll('[data-motion="reveal-heading"]').forEach(h => {
          gsap.from(h, { y: 18, opacity: 0, duration: 0.52, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: h, start: 'top 88%', once: true } });
        });

        // Experience rail draw + lighting nodes
        const expList = document.getElementById('expList');
        const expRail = document.getElementById('expRailProgress');
        const expNodes = Array.from(document.querySelectorAll('[data-exp-node]'));
        if (expList && expRail) {
          gsap.fromTo(expRail, { scaleY: 0 }, {
            scaleY: 1, ease: 'none',
            scrollTrigger: {
              trigger: expList, start: 'top 78%', end: 'bottom 58%', scrub: true,
              onUpdate: self => {
                const p = self.progress;
                expNodes.forEach((n, i) => n.classList.toggle('is-lit', p >= i / Math.max(1, expNodes.length - 0.5)));
              },
            },
          });
        }

        // Bento photo wipes + shine sweep on Rank 1
        document.querySelectorAll('.bento-card').forEach((card, i) => {
          gsap.from(card, { y: 16, opacity: 0, duration: 0.46, delay: (i % 3) * 0.05, ease: 'power2.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: card, start: 'top 90%', once: true } });
        });
        const rankCard = document.querySelector('.bento-shine');
        if (rankCard) {
          window.ScrollTrigger.create({ trigger: rankCard, start: 'top 78%', once: true, onEnter: () => rankCard.classList.add('is-shined') });
        }

        // About word-by-word scroll highlight
        initWordHighlight();
      }
    });

    // Desktop-only: 3D tilt, parallax, spotlight, magnetic CTAs, isometric transition, kinetic footer
    mm.add('(min-width: 768px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
      const hero = document.querySelector('.hero');
      const card = document.querySelector('.portrait-card');
      const chips = document.querySelectorAll('[data-parallax]');
      const cleanups = [];

      if (hero) {
        const rotX = card ? gsap.quickTo(card, 'rotateX', { duration: 0.45, ease: 'power3.out' }) : null;
        const rotY = card ? gsap.quickTo(card, 'rotateY', { duration: 0.45, ease: 'power3.out' }) : null;
        const setters = Array.from(chips).map(c => ({
          d: parseFloat(c.getAttribute('data-parallax') || '0'),
          x: gsap.quickTo(c, 'x', { duration: 0.5, ease: 'power3.out' }),
          y: gsap.quickTo(c, 'y', { duration: 0.5, ease: 'power3.out' }),
        }));
        const onMove = e => {
          const r = hero.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width;
          const py = (e.clientY - r.top) / r.height;
          hero.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
          hero.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
          if (rotX && rotY) { rotX((py - 0.5) * -7); rotY((px - 0.5) * 8); }
          setters.forEach(s => { s.x((px - 0.5) * s.d); s.y((py - 0.5) * s.d * 0.7); });
        };
        const onLeave = () => {
          if (rotX && rotY) { rotX(0); rotY(0); }
          setters.forEach(s => { s.x(0); s.y(0); });
        };
        hero.addEventListener('pointermove', onMove, { passive: true });
        hero.addEventListener('pointerleave', onLeave, { passive: true });
        cleanups.push(() => { hero.removeEventListener('pointermove', onMove); hero.removeEventListener('pointerleave', onLeave); });
      }

      document.querySelectorAll('[data-magnetic]').forEach(btn => {
        const bx = gsap.quickTo(btn, 'x', { duration: 0.28, ease: 'power3.out' });
        const by = gsap.quickTo(btn, 'y', { duration: 0.28, ease: 'power3.out' });
        const onM = e => {
          const r = btn.getBoundingClientRect();
          bx(Math.max(-6, Math.min(6, ((e.clientX - (r.left + r.width / 2)) / (r.width / 2)) * 6)));
          by(Math.max(-4, Math.min(4, ((e.clientY - (r.top + r.height / 2)) / (r.height / 2)) * 4)));
        };
        const onL = () => { bx(0); by(0); };
        btn.addEventListener('pointermove', onM, { passive: true });
        btn.addEventListener('pointerleave', onL, { passive: true });
        cleanups.push(() => { btn.removeEventListener('pointermove', onM); btn.removeEventListener('pointerleave', onL); });
      });

      document.querySelectorAll('[data-spot]').forEach(el => {
        const onM = e => {
          const r = el.getBoundingClientRect();
          el.style.setProperty('--sx', `${(e.clientX - r.left).toFixed(1)}px`);
          el.style.setProperty('--sy', `${(e.clientY - r.top).toFixed(1)}px`);
          el.style.setProperty('--so', '1');
        };
        const onL = () => el.style.setProperty('--so', '0');
        el.addEventListener('pointermove', onM, { passive: true });
        el.addEventListener('pointerleave', onL, { passive: true });
        cleanups.push(() => { el.removeEventListener('pointermove', onM); el.removeEventListener('pointerleave', onL); });
      });

      if (hasST) {
        // Isometric cloud architecture grid transition
        const isoPlane = document.getElementById('isoPlane');
        if (isoPlane) {
          gsap.fromTo(
            isoPlane,
            { rotateX: 28, rotateZ: -6, scale: 0.94, y: 18 },
            { rotateX: 0, rotateZ: 0, scale: 1, y: 0, ease: 'none', scrollTrigger: { trigger: '#isoStage', start: 'top 90%', end: 'center 42%', scrub: true } }
          );
        }

        // Giant kinetic "LET'S BUILD" type
        const l1 = document.getElementById('kineticLine1');
        const l2 = document.getElementById('kineticLine2');
        if (l1 && l2) {
          gsap.fromTo(l1, { xPercent: -4 }, { xPercent: 2, ease: 'none', scrollTrigger: { trigger: '#contact', start: 'top bottom', end: 'bottom top', scrub: true } });
          gsap.fromTo(l2, { xPercent: 4 }, { xPercent: -1, ease: 'none', scrollTrigger: { trigger: '#contact', start: 'top bottom', end: 'bottom top', scrub: true } });
        }
      }

      return () => cleanups.forEach(fn => fn());
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
