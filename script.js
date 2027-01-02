(() => {
  'use strict';

  const root = document.documentElement;
  const header = document.querySelector('header.site-nav');
  const mainEl = document.querySelector('main');
  const footerEl = document.querySelector('footer');
  const reduceMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function setPageInert(flag, includeHeader) {
    const els = includeHeader ? [header, mainEl, footerEl] : [mainEl, footerEl];
    els.forEach(el => {
      if (!el) return;
      el.inert = flag;
      if (flag) el.setAttribute('inert', '');
      else el.removeAttribute('inert');
    });
  }

  /* ============ 1. THEME TOGGLE (CIRCULAR VIEW TRANSITION + OS SYNC) ============ */
  const THEME_COLORS = { light: '#F4F5F2', dark: '#0B0F17' };
  const themeMeta = document.getElementById('themeColorMeta');
  const themeBtns = document.querySelectorAll('[data-theme-toggle]');
  const schemeMQ = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function getSavedTheme() {
    try {
      const s = localStorage.getItem('theme');
      return s === 'light' || s === 'dark' ? s : null;
    } catch (_) { return null; }
  }
  function applyTheme(t) {
    const safe = t === 'dark' ? 'dark' : 'light';
    root.setAttribute('data-theme', safe);
    if (themeMeta) themeMeta.setAttribute('content', THEME_COLORS[safe]);
    const label = safe === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
    themeBtns.forEach(b => { b.setAttribute('aria-label', label); b.setAttribute('title', label); });
  }
  function toggleTheme(originX, originY) {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    const save = () => { applyTheme(next); try { localStorage.setItem('theme', next); } catch (_) {} };
    if (typeof document.startViewTransition !== 'function' || reduceMotion()) return save();
    const x = originX ?? window.innerWidth / 2;
    const y = originY ?? 32;
    const endR = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const vt = document.startViewTransition(save);
    vt.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${endR}px at ${x}px ${y}px)`] },
        { duration: 420, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(() => {});
  }
  applyTheme(root.getAttribute('data-theme') || 'light');
  themeBtns.forEach(btn => {
    btn.addEventListener('click', e => {
      const r = btn.getBoundingClientRect();
      toggleTheme(e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2);
    });
  });
  if (schemeMQ && typeof schemeMQ.addEventListener === 'function') {
    schemeMQ.addEventListener('change', e => {
      if (!getSavedTheme()) applyTheme(e.matches ? 'dark' : 'light');
    });
  }

  /* ============ 2. MOBILE MENU ============ */
  const navToggle = document.getElementById('navToggle');
  const navDrawer = document.getElementById('navDrawer');
  function setMenuOpen(open, restore) {
    if (!navToggle || !navDrawer) return;
    navDrawer.classList.toggle('open', open);
    navToggle.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.style.overflow = open ? 'hidden' : '';
    setPageInert(open, false);
    if (!open && restore) navToggle.focus();
  }
  if (navToggle && navDrawer) {
    navToggle.addEventListener('click', () => setMenuOpen(!navDrawer.classList.contains('open'), false));
    navDrawer.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenuOpen(false, false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && navDrawer.classList.contains('open')) setMenuOpen(false, true); });
    window.addEventListener('resize', () => { if (window.innerWidth > 960 && navDrawer.classList.contains('open')) setMenuOpen(false, false); }, { passive: true });
  }

  /* ============ 3. NAVBAR SCROLL, PROGRESS & SLIDING ACTIVE INDICATOR ============ */
  const progressBar = document.getElementById('scrollProgress');
  const navTrack = document.getElementById('navTrack');
  const navIndicator = document.getElementById('navIndicator');
  const navLinks = Array.from(document.querySelectorAll('#navTrack a[data-nav]'));
  const navHashes = new Set(navLinks.map(a => a.getAttribute('href')));
  const allSections = Array.from(document.querySelectorAll('main section[id]'));

  function moveIndicator(activeLink) {
    if (!navIndicator || !navTrack) return;
    if (!activeLink || window.innerWidth <= 960) {
      navIndicator.style.opacity = '0';
      return;
    }
    const tr = navTrack.getBoundingClientRect();
    const lr = activeLink.getBoundingClientRect();
    navIndicator.style.opacity = '1';
    navIndicator.style.width = `${Math.max(12, lr.width - 22)}px`;
    navIndicator.style.transform = `translateX(${(lr.left - tr.left + 11).toFixed(1)}px)`;
  }

  let currentHash = '';
  let ticking = false;
  function updateScroll() {
    const y = window.scrollY || 0;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (progressBar) progressBar.style.transform = `scaleX(${(max > 0 ? Math.min(1, y / max) : 0).toFixed(4)})`;
    if (header) header.classList.toggle('scrolled', y > 8);

    const probe = y + Math.min(window.innerHeight * 0.35, 280);
    let found = '';
    if (y >= 160) {
      for (const sec of allSections) {
        if (sec.offsetTop <= probe) found = '#' + sec.id;
      }
    }
    const valid = navHashes.has(found) ? found : '';
    if (valid !== currentHash) {
      currentHash = valid;
      let activeEl = null;
      navLinks.forEach(a => {
        const hit = valid && a.getAttribute('href') === valid;
        a.classList.toggle('active', Boolean(hit));
        if (hit) { a.setAttribute('aria-current', 'location'); activeEl = a; }
        else a.removeAttribute('aria-current');
      });
      moveIndicator(activeEl);
    }
    ticking = false;
  }
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(updateScroll); }
  }, { passive: true });
  window.addEventListener('resize', () => {
    const activeEl = navLinks.find(a => a.classList.contains('active'));
    moveIndicator(activeEl);
  }, { passive: true });
  updateScroll();

  /* ============ 4. IAC SENTINEL INTERACTIVE DRIFT DEMO ============ */
  const btnDrift = document.getElementById('btnDriftAction');
  const btnReset = document.getElementById('btnDriftReset');
  const stateBadge = document.getElementById('driftStateBadge');
  const stepCount = document.getElementById('dcStepCount');
  const dcOutput = document.getElementById('dcOutput');
  const driftItems = Array.from(document.querySelectorAll('#driftSteps li'));

  const driftStages = [
    {
      btn: 'Introduce drift',
      badge: 'IN SYNC',
      state: 'synced',
      step: 'STEP 0 / 4',
      html: `# Expected Terraform state matches live AWS resources.\ningress {\n  from_port   = 443\n  to_port     = 443\n  cidr_blocks = ["10.0.0.0/16"]  # private VPC\n}\n# Status: No configuration drift detected.`,
    },
    {
      btn: 'Run AI analysis',
      badge: 'DRIFT DETECTED',
      state: 'drifted',
      step: 'STEP 1 / 4',
      html: `# Drift Detector: Expected vs live AWS resource mismatch\ningress {\n  from_port   = 443\n  to_port     = 443\n<span class="diff-del">- cidr_blocks = ["10.0.0.0/16"]</span>\n<span class="diff-add">+ cidr_blocks = ["0.0.0.0/0"]    # out-of-band console edit</span>\n}`,
    },
    {
      btn: 'Generate PR fix',
      badge: 'RISK: HIGH',
      state: 'analyzing',
      step: 'STEP 2 / 4',
      html: `<span class="diff-warn"># AI-Assisted Analysis</span>\nSummary : Port 443 ingress widened from VPC CIDR to 0.0.0.0/0.\nRisk    : HIGH (public network exposure change)\nAction  : Restore declared CIDR ["10.0.0.0/16"] via Terraform PR.`,
    },
    {
      btn: 'Approve PR & apply',
      badge: 'PR OPENED',
      state: 'pr',
      step: 'STEP 3 / 4',
      html: `# Automated GitHub Pull Request generated\nbranch  : fix/sg-app-drift-remediation\nfile    : security_group.tf\n<span class="diff-add">+ cidr_blocks = ["10.0.0.0/16"]</span>\n<span class="diff-warn">status  : Awaiting human approval before apply</span>`,
    },
    {
      btn: 'Introduce drift',
      badge: 'REMEDIATED',
      state: 'synced',
      step: 'STEP 4 / 4',
      html: `<span class="diff-add"># Human approval granted — PR merged &amp; synced</span>\ningress {\n  from_port   = 443\n  to_port     = 443\n  cidr_blocks = ["10.0.0.0/16"]  # matches Terraform\n}\n# Status: Infrastructure back in sync.`,
    },
  ];
  let driftIdx = 0;
  function renderDrift(i) {
    driftIdx = i;
    const st = driftStages[i];
    if (btnDrift) btnDrift.textContent = st.btn;
    if (btnReset) btnReset.disabled = i === 0;
    if (stateBadge) { stateBadge.textContent = st.badge; stateBadge.setAttribute('data-state', st.state); }
    if (stepCount) stepCount.textContent = st.step;
    if (dcOutput) dcOutput.innerHTML = `<code>${st.html}</code>`;
    driftItems.forEach((li, k) => {
      li.classList.toggle('is-done', k + 1 < i);
      li.classList.toggle('is-active', k + 1 === i);
    });
  }
  if (btnDrift) {
    btnDrift.addEventListener('click', () => {
      const next = driftIdx >= 4 ? 1 : driftIdx + 1;
      renderDrift(next);
    });
  }
  if (btnReset) btnReset.addEventListener('click', () => renderDrift(0));

  /* ============ 5. INTERACTIVE STACK NODE GRAPH ============ */
  const graphShell = document.getElementById('stackGraph');
  const toolBtns = Array.from(document.querySelectorAll('#toolNodes .g-node'));
  const targetCards = Array.from(document.querySelectorAll('#targetNodes .g-target'));
  const graphReadout = document.getElementById('graphReadout');
  const graphReset = document.getElementById('graphReset');
  let activeTool = null;

  function selectTool(btn) {
    if (!graphShell) return;
    if (!btn || btn === activeTool) {
      activeTool = null;
      graphShell.classList.remove('has-selection');
      toolBtns.forEach(b => b.classList.remove('is-selected'));
      targetCards.forEach(c => c.classList.remove('is-linked'));
      if (graphReadout) graphReadout.textContent = 'Select a skill node above to inspect its connected projects and internships.';
      return;
    }
    activeTool = btn;
    const linked = (btn.getAttribute('data-projects') || '').split(',').filter(Boolean);
    const name = btn.childNodes[0]?.textContent?.trim() || btn.textContent.trim();
    const matchedNames = [];
    graphShell.classList.add('has-selection');
    toolBtns.forEach(b => b.classList.toggle('is-selected', b === btn));
    targetCards.forEach(c => {
      const hit = linked.includes(c.getAttribute('data-project'));
      c.classList.toggle('is-linked', hit);
      if (hit) matchedNames.push(c.querySelector('strong')?.textContent?.trim());
    });
    if (graphReadout) graphReadout.textContent = `${name} connects to: ${matchedNames.join(' · ')}.`;
  }
  toolBtns.forEach(b => b.addEventListener('click', () => selectTool(b)));
  if (graphReset) graphReset.addEventListener('click', () => selectTool(null));

  /* ============ 6. LIGHTBOX (FOCUS TRAP + SWIPE) ============ */
  const lb = document.getElementById('lightbox');
  const lbImg = document.getElementById('lightboxImg');
  const lbCap = document.getElementById('lightboxCaption');
  const lbCount = document.getElementById('lightboxCounter');
  const lbClose = document.getElementById('lightboxClose');
  const lbPrev = document.getElementById('lightboxPrev');
  const lbNext = document.getElementById('lightboxNext');
  const triggers = Array.from(document.querySelectorAll('[data-lightbox-index]'));
  if (lb && lbImg && triggers.length) {
    const items = triggers.map(btn => {
      const img = btn.querySelector('img');
      const fig = btn.closest('figure');
      const t = fig?.querySelector('.bento-title')?.textContent?.trim() || '';
      const k = fig?.querySelector('.bento-kicker')?.textContent?.trim() || '';
      return { src: img?.currentSrc || img?.getAttribute('src') || '', alt: img?.getAttribute('alt') || '', cap: k ? `${k} — ${t}` : t };
    });
    let idx = 0, lastTrig = null;
    const render = i => {
      idx = (i + items.length) % items.length;
      lbImg.src = items[idx].src; lbImg.alt = items[idx].alt;
      if (lbCap) lbCap.textContent = items[idx].cap;
      if (lbCount) lbCount.textContent = `${idx + 1} / ${items.length}`;
    };
    const open = (i, el) => {
      lastTrig = el; render(i); lb.hidden = false;
      document.body.style.overflow = 'hidden'; setPageInert(true, true);
      if (lbClose) lbClose.focus();
    };
    const close = () => {
      lb.hidden = true; setPageInert(false, true); document.body.style.overflow = '';
      lbImg.removeAttribute('src'); lbImg.alt = '';
      if (lastTrig) lastTrig.focus();
    };
    triggers.forEach((b, i) => b.addEventListener('click', () => open(i, b)));
    lb.querySelectorAll('[data-lightbox-close]').forEach(el => el.addEventListener('click', close));
    if (lbPrev) lbPrev.addEventListener('click', () => render(idx - 1));
    if (lbNext) lbNext.addEventListener('click', () => render(idx + 1));
    const stage = lb.querySelector('.lightbox-stage');
    if (stage) {
      let sx = 0, sy = 0;
      stage.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
      stage.addEventListener('touchend', e => {
        const dx = e.changedTouches[0].clientX - sx;
        const dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.2) render(dx > 0 ? idx - 1 : idx + 1);
      }, { passive: true });
    }
    document.addEventListener('keydown', e => {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') render(idx - 1);
      else if (e.key === 'ArrowRight') render(idx + 1);
      else if (e.key === 'Tab') {
        const f = Array.from(lb.querySelectorAll('button')).filter(x => x.offsetParent !== null);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
  }

  /* ============ 7. COPY EMAIL ============ */
  const copyBtn = document.getElementById('copyEmailBtn');
  const copyLabel = document.getElementById('copyEmailLabel');
  const copyStatus = document.getElementById('copyStatus');
  let copyTimer = null;
  async function copyEmail() {
    const email = 'umeshrajput24196@gmail.com';
    let ok = false;
    try { await navigator.clipboard.writeText(email); ok = true; } catch (_) {}
    if (!ok) {
      try {
        const ta = document.createElement('textarea'); ta.value = email; ta.style.cssText = 'position:fixed;opacity:0';
        document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); document.body.removeChild(ta);
      } catch (_) {}
    }
    if (copyBtn) copyBtn.classList.toggle('copied', ok);
    if (copyLabel) copyLabel.textContent = ok ? 'Copied' : 'Copy failed';
    if (copyStatus) copyStatus.textContent = ok ? 'Email copied to clipboard.' : 'Copy failed.';
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      if (copyBtn) copyBtn.classList.remove('copied');
      if (copyLabel) copyLabel.textContent = 'Copy email';
      if (copyStatus) copyStatus.textContent = '';
    }, 2200);
  }
  if (copyBtn) copyBtn.addEventListener('click', copyEmail);

  /* ============ 8. CTRL+K COMMAND PALETTE ============ */
  const palette = document.getElementById('paletteModal');
  const paletteInput = document.getElementById('paletteInput');
  const paletteList = document.getElementById('paletteList');
  const commands = [
    { label: 'Go to Projects', hint: '#projects', run: () => location.hash = '#projects' },
    { label: 'Go to IaC Sentinel Case Study', hint: '#iac-sentinel', run: () => location.hash = '#iac-sentinel' },
    { label: 'Go to JalRakshya', hint: '#jalrakshya', run: () => location.hash = '#jalrakshya' },
    { label: 'Go to Experience & GDG Nashik', hint: '#experience', run: () => location.hash = '#experience' },
    { label: 'Go to Interactive Stack Graph', hint: '#stack', run: () => location.hash = '#stack' },
    { label: 'Go to Achievements Bento', hint: '#achievements', run: () => location.hash = '#achievements' },
    { label: 'Go to About & Education', hint: '#about', run: () => location.hash = '#about' },
    { label: 'Go to Contact', hint: '#contact', run: () => location.hash = '#contact' },
    { label: 'Open Mini Terminal', hint: '>_', run: () => openTerminal() },
    { label: 'Toggle Light / Dark Theme', hint: 'Theme', run: () => toggleTheme() },
    { label: 'Copy Email Address', hint: 'Clipboard', run: () => copyEmail() },
    { label: 'Download Résumé PDF', hint: 'PDF', run: () => window.open('assets/Umesh_Jadhav_Resume.pdf', '_blank') },
    { label: 'Open GitHub Profile', hint: 'External', run: () => window.open('https://github.com/DevUmeshh', '_blank', 'noopener') },
    { label: 'Open LinkedIn Profile', hint: 'External', run: () => window.open('https://www.linkedin.com/in/umeshjadhav09', '_blank', 'noopener') },
    { label: 'Open HackerRank Profile', hint: 'External', run: () => window.open('https://www.hackerrank.com/profile/umeshjadhav09', '_blank', 'noopener') },
  ];
  let palActive = 0, filteredCmds = commands, palReturn = null;
  function renderPalette() {
    if (!paletteList) return;
    const q = (paletteInput?.value || '').trim().toLowerCase();
    filteredCmds = commands.filter(c => c.label.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q));
    palActive = 0;
    paletteList.innerHTML = '';
    if (!filteredCmds.length) {
      const li = document.createElement('li');
      li.className = 'palette-item';
      li.textContent = 'No matching commands.';
      paletteList.appendChild(li);
      return;
    }
    filteredCmds.forEach((cmd, i) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'palette-item' + (i === 0 ? ' is-active' : '');
      btn.innerHTML = `<span>${cmd.label}</span><span>${cmd.hint}</span>`;
      btn.addEventListener('click', () => { closePalette(); cmd.run(); });
      li.appendChild(btn);
      paletteList.appendChild(li);
    });
  }
  function openPalette() {
    if (!palette) return;
    closeTerminal();
    palReturn = document.activeElement;
    palette.hidden = false; document.body.style.overflow = 'hidden'; setPageInert(true, true);
    if (paletteInput) { paletteInput.value = ''; renderPalette(); paletteInput.focus(); }
  }
  function closePalette() {
    if (!palette || palette.hidden) return;
    palette.hidden = true; document.body.style.overflow = ''; setPageInert(false, true);
    if (palReturn && palReturn.focus) palReturn.focus();
  }
  document.querySelectorAll('[data-open-palette]').forEach(b => b.addEventListener('click', openPalette));
  document.querySelectorAll('[data-close-palette]').forEach(b => b.addEventListener('click', closePalette));
  if (paletteInput) {
    paletteInput.addEventListener('input', renderPalette);
    paletteInput.addEventListener('keydown', e => {
      const btns = Array.from(paletteList.querySelectorAll('button.palette-item'));
      if (e.key === 'ArrowDown' && btns.length) { e.preventDefault(); palActive = (palActive + 1) % btns.length; btns.forEach((b, i) => b.classList.toggle('is-active', i === palActive)); btns[palActive].scrollIntoView({ block: 'nearest' }); }
      else if (e.key === 'ArrowUp' && btns.length) { e.preventDefault(); palActive = (palActive - 1 + btns.length) % btns.length; btns.forEach((b, i) => b.classList.toggle('is-active', i === palActive)); btns[palActive].scrollIntoView({ block: 'nearest' }); }
      else if (e.key === 'Enter' && filteredCmds[palActive]) { e.preventDefault(); const c = filteredCmds[palActive]; closePalette(); c.run(); }
    });
  }

  /* ============ 9. MINI CLOUD CONSOLE TERMINAL ============ */
  const terminal = document.getElementById('terminalModal');
  const termForm = document.getElementById('termForm');
  const termInput = document.getElementById('termInput');
  const termLog = document.getElementById('termLog');
  let termReturn = null;
  function appendTerm(text, cls = 'term-out') {
    if (!termLog) return;
    const p = document.createElement('p');
    p.className = cls;
    p.textContent = text;
    termLog.appendChild(p);
    termLog.scrollTop = termLog.scrollHeight;
  }
  function openTerminal() {
    if (!terminal) return;
    closePalette();
    termReturn = document.activeElement;
    terminal.hidden = false; document.body.style.overflow = 'hidden'; setPageInert(true, true);
    if (termInput) termInput.focus();
  }
  function closeTerminal() {
    if (!terminal || terminal.hidden) return;
    terminal.hidden = true; document.body.style.overflow = ''; setPageInert(false, true);
    if (termReturn && termReturn.focus) termReturn.focus();
  }
  document.querySelectorAll('[data-open-terminal]').forEach(b => b.addEventListener('click', openTerminal));
  document.querySelectorAll('[data-close-terminal]').forEach(b => b.addEventListener('click', closeTerminal));
  if (termForm && termInput) {
    termForm.addEventListener('submit', e => {
      e.preventDefault();
      const raw = termInput.value.trim();
      const cmd = raw.toLowerCase();
      termInput.value = '';
      if (!raw) return;
      appendTerm(`$ ${raw}`, 'term-cmd');
      if (cmd === 'help') appendTerm('Commands: help, whoami, projects, experience, stack, resume, contact, theme, clear, exit');
      else if (cmd === 'whoami') appendTerm('Umesh Jadhav — Software Developer · Cloud & DevOps\nB.E. AI & DS (2023–2027) · CGPA 9.5/10 · Rank 1 (SGPA 9.86)\nNashik, Maharashtra, India');
      else if (cmd === 'projects') appendTerm('01 IaC Sentinel — AI-Assisted Terraform Drift Detection & Remediation\n02 JalRakshya — Sold to Nashik Municipal Corp. (jal-rakshya.vercel.app)');
      else if (cmd === 'experience') appendTerm('• DevOps (AWS) Intern — Arrow Technologies (Jan–Feb 2026)\n• AWS DevOps Engineer Intern — Sumago Infotech (Aug–Oct 2025)\n• Design Co-Lead — GDG Nashik');
      else if (cmd === 'stack') appendTerm('Cloud: AWS (EC2/S3/IAM/CW/Lambda/CloudFront), Terraform, CI/CD, Linux, Vercel\nWeb: React.js, Node/Express, MongoDB, Git/GitHub, Figma, Canva\nCS: C++ (DSA, 5★ HackerRank), Python, MySQL');
      else if (cmd === 'resume') { appendTerm('Opening résumé PDF...'); window.open('assets/Umesh_Jadhav_Resume.pdf', '_blank'); }
      else if (cmd === 'contact') appendTerm('Email: umeshrajput24196@gmail.com\nPhone: +91 9309900501\nGitHub: github.com/DevUmeshh');
      else if (cmd === 'theme') { toggleTheme(); appendTerm(`Switched to ${root.getAttribute('data-theme')} theme.`); }
      else if (cmd === 'clear') { if (termLog) termLog.innerHTML = ''; }
      else if (cmd === 'exit') closeTerminal();
      else appendTerm(`Command not found: ${raw}. Type 'help'.`, 'term-muted');
    });
  }

  /* Global shortcuts */
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (palette && !palette.hidden) closePalette();
      else openPalette();
    } else if (e.key === 'Escape') {
      if (palette && !palette.hidden) closePalette();
      else if (terminal && !terminal.hidden) closeTerminal();
    }
  });

  /* Footer year */
  const yr = document.getElementById('footerYear');
  if (yr) yr.textContent = String(new Date().getFullYear());

  window.CloudConsole = { reduceMotion, toggleTheme, openPalette, openTerminal };
})();
