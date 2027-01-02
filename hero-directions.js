(() => {
  'use strict';

  const root = document.documentElement;
  const THEME_COLORS = { light: '#F4F5F2', dark: '#0B0F17' };
  const themeColorMeta = document.getElementById('themeColorMeta');
  const themeBtns = document.querySelectorAll('[data-theme-toggle]');
  const reduceMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isFineDesktop = () => window.matchMedia && window.matchMedia('(min-width: 768px) and (hover: hover) and (pointer: fine)').matches;

  /* ============ THEME TOGGLE (CIRCULAR VIEW TRANSITION) ============ */
  function applyTheme(theme) {
    const safe = theme === 'dark' ? 'dark' : 'light';
    root.setAttribute('data-theme', safe);
    if (themeColorMeta) themeColorMeta.setAttribute('content', THEME_COLORS[safe]);
  }
  applyTheme(root.getAttribute('data-theme') || 'light');

  themeBtns.forEach(btn => {
    btn.addEventListener('click', e => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      if (typeof document.startViewTransition !== 'function' || reduceMotion()) {
        applyTheme(next);
        try { localStorage.setItem('theme', next); } catch (_) {}
        return;
      }
      const rect = btn.getBoundingClientRect();
      const x = e.clientX || rect.left + rect.width / 2;
      const y = e.clientY || rect.top + rect.height / 2;
      const endR = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      const vt = document.startViewTransition(() => {
        applyTheme(next);
        try { localStorage.setItem('theme', next); } catch (_) {}
      });
      vt.ready.then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${endR}px at ${x}px ${y}px)`] },
          { duration: 420, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', pseudoElement: '::view-transition-new(root)' }
        );
      }).catch(() => {});
    });
  });

  /* ============ MOBILE MENU ============ */
  const navToggle = document.getElementById('navToggle');
  const navDrawer = document.getElementById('navDrawer');
  if (navToggle && navDrawer) {
    navToggle.addEventListener('click', () => {
      const open = navDrawer.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  /* ============ TEXT SCRAMBLE HELPER ============ */
  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/·';
  function scrambleText(el, finalText, durationMs = 520) {
    if (!el || reduceMotion()) return;
    const start = performance.now();
    const len = finalText.length;
    function frame(now) {
      const p = Math.min(1, (now - start) / durationMs);
      const revealed = Math.floor(p * len);
      let out = '';
      for (let i = 0; i < len; i++) {
        const ch = finalText[i];
        if (i < revealed || ch === ' ' || ch === '·' || ch === '&') out += ch;
        else out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      }
      el.textContent = out;
      if (p < 1) requestAnimationFrame(frame);
      else el.textContent = finalText;
    }
    requestAnimationFrame(frame);
  }

  /* ============ MASKED LETTER SPLIT ============ */
  function splitName(el) {
    if (!el || el.dataset.split === '1') return [];
    const visual = el.querySelector('.name-visual');
    const raw = el.getAttribute('data-split-name') || '';
    if (!visual || !raw) return [];
    const lines = raw.split('|');
    visual.innerHTML = '';
    const chars = [];
    lines.forEach(line => {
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

  /* ============ HERO ANIMATION RUNNER ============ */
  const gsap = window.gsap;
  function getActiveHero() {
    const d = root.getAttribute('data-dir') === 'b' ? 'b' : 'a';
    return document.getElementById(d === 'b' ? 'dirB' : 'dirA');
  }

  function runHeroIntro() {
    const hero = getActiveHero();
    if (!hero || typeof gsap === 'undefined' || reduceMotion()) return;

    const dir = root.getAttribute('data-dir') === 'b' ? 'b' : 'a';
    const nameEl = hero.querySelector('[data-split-name]');
    const chars = splitName(nameEl);
    const items = hero.querySelectorAll(dir === 'b' ? '[data-hb]' : '[data-ha]');
    const card = hero.querySelector('.portrait-card');
    const rule = hero.querySelector('.portrait-rule');
    const chips = hero.querySelectorAll('.float-chip');
    const role = hero.querySelector('[data-scramble]');

    gsap.killTweensOf([chars, items, card, rule, chips].flat());

    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    if (chars.length) {
      tl.fromTo(chars, { yPercent: 112, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.48, stagger: 0.032, clearProps: 'transform,opacity' }, 0);
    }
    tl.fromTo(items, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.42, stagger: 0.06, clearProps: 'transform,opacity' }, 0.08);
    if (card) {
      tl.fromTo(card, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.62, clearProps: 'clipPath' }, 0.1);
    }
    if (rule) {
      tl.fromTo(rule, { scaleX: 0 }, { scaleX: 1, duration: 0.46, clearProps: 'transform' }, 0.36);
    }
    if (chips.length) {
      tl.fromTo(chips, { y: 12, opacity: 0, scale: 0.94 }, { y: 0, opacity: 1, scale: 1, duration: 0.38, stagger: 0.06, clearProps: 'transform,opacity' }, 0.42);
    }

    if (role) {
      const target = role.getAttribute('data-scramble') || role.textContent;
      setTimeout(() => scrambleText(role, target, 520), 140);
    }

    // SGPA / CGPA count-up
    hero.querySelectorAll('[data-count]').forEach(el => {
      const target = parseFloat(el.getAttribute('data-count') || '0');
      const dec = parseInt(el.getAttribute('data-decimals') || '1', 10);
      const suffix = el.getAttribute('data-suffix') || '';
      const proxy = { v: 0 };
      gsap.to(proxy, {
        v: target,
        duration: 0.85,
        ease: 'power2.out',
        delay: 0.2,
        onUpdate: () => { el.textContent = proxy.v.toFixed(dec) + suffix; },
        onComplete: () => { el.textContent = target.toFixed(dec) + suffix; },
      });
    });
  }

  /* ============ BOOT INTRO ("terraform apply", < 1.3s, skippable) ============ */
  const boot = document.getElementById('bootOverlay');
  const bootSkip = document.getElementById('bootSkip');
  const bootProg = document.getElementById('bootProgress');
  let bootDone = false;

  function finishBoot() {
    if (bootDone) return;
    bootDone = true;
    if (boot) boot.hidden = true;
    runHeroIntro();
  }

  function playBoot(force = false) {
    if (!boot || reduceMotion() || typeof gsap === 'undefined') {
      return runHeroIntro();
    }
    if (!force && sessionStorage.getItem('bootSeen') === '1') {
      return runHeroIntro();
    }
    try { sessionStorage.setItem('bootSeen', '1'); } catch (_) {}
    bootDone = false;
    boot.hidden = false;
    const lines = boot.querySelectorAll('.boot-line');
    gsap.killTweensOf([lines, bootProg, boot]);
    gsap.set(lines, { opacity: 0, y: 6 });
    gsap.set(bootProg, { scaleX: 0 });
    const tl = gsap.timeline({ onComplete: finishBoot });
    tl.to(lines, { opacity: 1, y: 0, duration: 0.2, stagger: 0.14, ease: 'power2.out' }, 0)
      .to(bootProg, { scaleX: 1, duration: 0.9, ease: 'power2.inOut' }, 0)
      .to(boot, { opacity: 0, duration: 0.25, ease: 'power2.out', onComplete: () => { gsap.set(boot, { opacity: 1 }); } }, 0.98);
  }

  if (bootSkip) bootSkip.addEventListener('click', () => {
    if (boot) boot.hidden = true;
    finishBoot();
  });

  /* ============ DESKTOP-ONLY: SPOTLIGHT, 3D TILT, PARALLAX, MAGNETIC CTAs ============ */
  if (isFineDesktop() && !reduceMotion() && typeof gsap !== 'undefined') {
    document.querySelectorAll('.hero').forEach(hero => {
      const tilt = hero.querySelector('[data-tilt]');
      const card = tilt ? tilt.querySelector('.portrait-card') : null;
      const chips = hero.querySelectorAll('[data-parallax]');
      const rotX = card ? gsap.quickTo(card, 'rotateX', { duration: 0.45, ease: 'power3.out' }) : null;
      const rotY = card ? gsap.quickTo(card, 'rotateY', { duration: 0.45, ease: 'power3.out' }) : null;
      const chipSetters = Array.from(chips).map(c => ({
        depth: parseFloat(c.getAttribute('data-parallax') || '0'),
        x: gsap.quickTo(c, 'x', { duration: 0.5, ease: 'power3.out' }),
        y: gsap.quickTo(c, 'y', { duration: 0.5, ease: 'power3.out' }),
      }));

      hero.addEventListener('pointermove', e => {
        const r = hero.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        hero.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
        hero.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
        const nx = px - 0.5;
        const ny = py - 0.5;
        if (rotX && rotY) { rotX(ny * -7); rotY(nx * 8); }
        chipSetters.forEach(s => { s.x(nx * s.depth); s.y(ny * s.depth * 0.7); });
      }, { passive: true });

      hero.addEventListener('pointerleave', () => {
        if (rotX && rotY) { rotX(0); rotY(0); }
        chipSetters.forEach(s => { s.x(0); s.y(0); });
      }, { passive: true });
    });

    document.querySelectorAll('[data-magnetic]').forEach(btn => {
      const bx = gsap.quickTo(btn, 'x', { duration: 0.28, ease: 'power3.out' });
      const by = gsap.quickTo(btn, 'y', { duration: 0.28, ease: 'power3.out' });
      btn.addEventListener('pointermove', e => {
        const r = btn.getBoundingClientRect();
        bx(Math.max(-6, Math.min(6, ((e.clientX - (r.left + r.width / 2)) / (r.width / 2)) * 6)));
        by(Math.max(-4, Math.min(4, ((e.clientY - (r.top + r.height / 2)) / (r.height / 2)) * 4)));
      }, { passive: true });
      btn.addEventListener('pointerleave', () => { bx(0); by(0); }, { passive: true });
    });
  }

  /* ============ DIRECTION SWITCHER ============ */
  const dirBtns = document.querySelectorAll('[data-set-dir]');
  function setDir(d) {
    root.setAttribute('data-dir', d);
    dirBtns.forEach(b => b.classList.toggle('is-active', b.getAttribute('data-set-dir') === d));
    runHeroIntro();
  }
  dirBtns.forEach(b => b.addEventListener('click', () => setDir(b.getAttribute('data-set-dir'))));
  const initialDir = root.getAttribute('data-dir') === 'b' ? 'b' : 'a';
  dirBtns.forEach(b => b.classList.toggle('is-active', b.getAttribute('data-set-dir') === initialDir));

  const replayBoot = document.getElementById('replayBoot');
  if (replayBoot) replayBoot.addEventListener('click', () => playBoot(true));

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => runHeroIntro());
  } else {
    runHeroIntro();
  }
})();
