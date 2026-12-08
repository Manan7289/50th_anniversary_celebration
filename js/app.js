(function () {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Gold leaf and champagne only: a quieter, more refined shower than bright confetti
  const GOLD = ['#C59B43', '#E4C982', '#F2DFAC', '#FFF8E6', '#B8892F'];

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  function haptic(pattern) {
    if (navigator.vibrate) {
      try { navigator.vibrate(pattern); } catch (e) { /* not allowed: ignore */ }
    }
  }

  function scrollTopInstant() {
    try {
      window.scrollTo({ top: 0, behavior: 'instant' });
    } catch (e) {
      window.scrollTo(0, 0);
    }
  }

  /* ============================================================
     TOAST
  ============================================================ */
  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
  }

  /* ============================================================
     CONFETTI
  ============================================================ */
  function fireGoldenConfetti(origin, power) {
    if (typeof window.confetti !== 'function' || reduceMotion) return;
    const p = power || 1;
    const base = { origin: origin || { x: 0.5, y: 0.54 }, colors: GOLD, zIndex: 140, disableForReducedMotion: true };
    window.confetti(Object.assign({}, base, {
      particleCount: Math.round(46 * p), spread: 70, startVelocity: 30, scalar: 0.7,
      shapes: ['circle'], gravity: 0.55, drift: 0.2, ticks: 320, decay: 0.92
    }));
    window.confetti(Object.assign({}, base, {
      particleCount: Math.round(16 * p), spread: 110, startVelocity: 20, scalar: 1,
      shapes: ['star'], gravity: 0.45, ticks: 360, decay: 0.92
    }));
  }

  // Gold leaf drifting down from above, used for blessings and the closing
  function fireGoldShower() {
    if (typeof window.confetti !== 'function' || reduceMotion) return;
    const base = {
      colors: GOLD, zIndex: 140, disableForReducedMotion: true,
      startVelocity: 8, gravity: 0.35, ticks: 520, decay: 0.95, scalar: 0.8, spread: 160, angle: 270
    };
    [0.15, 0.5, 0.85].forEach((x, i) => {
      setTimeout(() => {
        window.confetti(Object.assign({}, base, { particleCount: 22, shapes: ['circle'], origin: { x, y: -0.05 } }));
        window.confetti(Object.assign({}, base, { particleCount: 8, shapes: ['star'], scalar: 1.1, origin: { x, y: -0.05 } }));
      }, i * 260);
    });
  }

  /* ============================================================
     TAP SPARKLES (taps only, never while scrolling)
  ============================================================ */
  function spawnSparkles(x, y, n) {
    for (let i = 0; i < n; i++) {
      const sp = document.createElement('span');
      sp.className = 'click-sparkle';
      const angle = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.5;
      const dist = 20 + Math.random() * 28;
      sp.style.left = (x - 3) + 'px';
      sp.style.top = (y - 3) + 'px';
      sp.style.setProperty('--dx', (Math.cos(angle) * dist).toFixed(1) + 'px');
      sp.style.setProperty('--dy', (Math.sin(angle) * dist).toFixed(1) + 'px');
      document.body.appendChild(sp);
      setTimeout(() => sp.remove(), 820);
    }
  }
  let tapStart = null;
  document.addEventListener('pointerdown', (e) => {
    tapStart = { x: e.clientX, y: e.clientY, t: performance.now() };
  }, { passive: true });
  document.addEventListener('pointerup', (e) => {
    if (!tapStart || reduceMotion) return;
    const moved = Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y);
    const dur = performance.now() - tapStart.t;
    tapStart = null;
    if (moved > 12 || dur > 500) return;
    if (e.target.closest && e.target.closest('input, #scratchCanvas, #venueMap, .lightbox')) return;
    spawnSparkles(e.clientX, e.clientY, 5);
  }, { passive: true });

  /* ============================================================
     AMBIENT GOLD STARDUST & DRIFTING PETALS (with scroll depth)
  ============================================================ */
  const starCanvas = document.getElementById('stardustCanvas');
  const starCtx = starCanvas.getContext('2d');
  let particles = [];
  let petals = [];
  let starW = 0;
  let starRaf = 0;
  let lastScrollY = window.scrollY;

  function seedStars() {
    const w = starCanvas.width;
    const h = starCanvas.height;
    const count = Math.min(48, Math.max(22, Math.floor(w / 30)));
    particles = Array.from({ length: count }, () => {
      const r = Math.random() * 2.1 + 0.7;
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        r,
        vx: (Math.random() - 0.5) * 0.22,
        vy: -Math.random() * 0.28 - 0.08,
        alpha: Math.random() * 0.55 + 0.2,
        phase: Math.random() * Math.PI * 2,
        depth: 0.08 + r * 0.09
      };
    });
    const petalCount = Math.min(14, Math.max(6, Math.floor(w / 110)));
    petals = Array.from({ length: petalCount }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      rx: Math.random() * 4.2 + 3.2,
      ry: Math.random() * 2.2 + 1.6,
      vy: Math.random() * 0.32 + 0.16,
      sway: Math.random() * Math.PI * 2,
      swaySpeed: Math.random() * 0.015 + 0.008,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.018,
      alpha: Math.random() * 0.24 + 0.12,
      depth: 0.3
    }));
  }

  // Mobile browsers fire resize when the address bar shows/hides; only reseed when the width really changes.
  function resizeStars() {
    const w = window.innerWidth;
    starCanvas.width = w;
    starCanvas.height = window.innerHeight;
    if (w !== starW) {
      starW = w;
      seedStars();
    }
  }

  function drawStars() {
    const w = starCanvas.width;
    const h = starCanvas.height;
    const sy = window.scrollY;
    const dy = Math.max(-60, Math.min(60, sy - lastScrollY));
    lastScrollY = sy;
    starCtx.clearRect(0, 0, w, h);
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy - dy * p.depth;
      p.phase += 0.018;
      if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
      if (p.y > h + 10) { p.y = -10; p.x = Math.random() * w; }
      if (p.x < -10) p.x = w + 10;
      if (p.x > w + 10) p.x = -10;
      const tw = p.alpha * (0.65 + 0.35 * Math.sin(p.phase));
      starCtx.beginPath();
      starCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      starCtx.fillStyle = `rgba(197, 155, 67, ${tw.toFixed(3)})`;
      starCtx.fill();
    }
    for (const pt of petals) {
      pt.sway += pt.swaySpeed;
      pt.x += Math.sin(pt.sway) * 0.35;
      pt.y += pt.vy - dy * pt.depth;
      pt.rot += pt.rotSpeed;
      if (pt.y > h + 16) { pt.y = -16; pt.x = Math.random() * w; }
      if (pt.y < -16) { pt.y = h + 16; pt.x = Math.random() * w; }
      starCtx.save();
      starCtx.translate(pt.x, pt.y);
      starCtx.rotate(pt.rot);
      starCtx.beginPath();
      starCtx.ellipse(0, 0, pt.rx, pt.ry, 0, 0, Math.PI * 2);
      starCtx.fillStyle = `rgba(218, 181, 98, ${pt.alpha.toFixed(3)})`;
      starCtx.fill();
      starCtx.restore();
    }
  }

  function starLoop() {
    drawStars();
    starRaf = requestAnimationFrame(starLoop);
  }

  resizeStars();
  if (!reduceMotion) starRaf = requestAnimationFrame(starLoop);
  window.addEventListener('resize', resizeStars);

  /* ============================================================
     REVEALS (only start once the guest has opened the invitation)
  ============================================================ */
  let siteEntered = false;

  // Split section headings into words for a masked slide-up
  document.querySelectorAll('.letter-heading').forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    words.forEach((word, i) => {
      const outer = document.createElement('span');
      outer.className = 'w';
      const inner = document.createElement('span');
      inner.textContent = word;
      inner.style.transitionDelay = (0.12 + i * 0.07).toFixed(2) + 's';
      outer.appendChild(inner);
      el.appendChild(outer);
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
    el.classList.add('split-words', 'reveal');
  });

  function markVisible(el) {
    if (el.classList.contains('is-visible')) return;
    el.classList.add('is-visible');
    setTimeout(() => {
      if (el.classList.contains('is-visible')) el.classList.add('settled');
    }, 1800);
  }

  const observer = new IntersectionObserver((entries) => {
    if (!siteEntered) return;
    for (const entry of entries) {
      if (entry.isIntersecting) {
        markVisible(entry.target);
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });

  document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

  function triggerVisibleReveals() {
    const vh = window.innerHeight;
    document.querySelectorAll('.reveal:not(.is-visible)').forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.95 && rect.bottom > 0) markVisible(el);
    });
  }

  /* ============================================================
     HERO "50" COUNT-UP
  ============================================================ */
  const hero50 = document.getElementById('hero50');
  function startHeroCount() {
    if (reduceMotion || !hero50) return;
    const start = performance.now();
    const dur = 2400;
    hero50.textContent = '0';
    function step(now) {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      hero50.textContent = String(Math.round(eased * 50));
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ============================================================
     OPENING GATE — WAX SEAL BREAK, DOORS, CARD
  ============================================================ */
  const openingGate = document.getElementById('openingGate');
  const sealBtn = document.getElementById('sealBtn');
  const enterSiteBtn = document.getElementById('enterSiteBtn');
  const skipIntroBtn = document.getElementById('skipIntroBtn');
  const replayIntroBtn = document.getElementById('replayIntroBtn');
  let sealBusy = false;

  sealBtn.addEventListener('click', () => {
    if (sealBusy || openingGate.classList.contains('folio-opened')) return;
    sealBusy = true;
    startJubileeMusic();
    openingGate.classList.add('seal-pressed');
    haptic([14, 70, 26]);
    const r = sealBtn.getBoundingClientRect();
    const origin = {
      x: (r.left + r.width / 2) / window.innerWidth,
      y: (r.top + r.height / 2) / window.innerHeight
    };
    setTimeout(() => {
      openingGate.classList.add('folio-opened');
      fireGoldenConfetti(origin, 1.1);
      sealBusy = false;
      setTimeout(() => enterSiteBtn.focus({ preventScroll: true }), 1500);
    }, reduceMotion ? 0 : 640);
  });

  function unlockMainSite() {
    if (openingGate.classList.contains('gate-hidden')) return;
    openingGate.classList.add('gate-hidden');
    document.body.classList.remove('gate-locked');
    scrollTopInstant();
    siteEntered = true;
    haptic(10);
    setTimeout(() => {
      triggerVisibleReveals();
      startHeroCount();
    }, reduceMotion ? 0 : 160);
    setTimeout(() => {
      if (venueMapInstance) venueMapInstance.invalidateSize();
      moveIndicator();
    }, 450);
    setTimeout(() => openingGate.classList.remove('seal-pressed'), 1000);
  }

  enterSiteBtn.addEventListener('click', () => { startJubileeMusic(); unlockMainSite(); });
  skipIntroBtn.addEventListener('click', () => { startJubileeMusic(); unlockMainSite(); });

  replayIntroBtn.addEventListener('click', () => {
    document.querySelectorAll('#hero .reveal').forEach((el) => {
      el.classList.remove('is-visible', 'settled');
      observer.observe(el);
    });
    openingGate.classList.remove('gate-hidden', 'folio-opened', 'seal-pressed', 'gate-intro');
    void openingGate.offsetWidth; // restart the intro animations
    openingGate.classList.add('gate-intro');
    document.body.classList.add('gate-locked');
  });

  /* ============================================================
     SCROLL: PROGRESS BAR, HERO PARALLAX, TIMELINE THREAD
  ============================================================ */
  const scrollProgress = document.getElementById('scrollProgress');
  const heroSection = document.getElementById('hero');
  const heroHalo = document.getElementById('heroHalo');
  const memoryTimeline = document.getElementById('memoryTimeline');
  let scrollTicking = false;

  function onScrollFrame() {
    scrollTicking = false;
    const y = window.scrollY;
    const vh = window.innerHeight;
    const docH = document.documentElement.scrollHeight - vh;
    scrollProgress.style.setProperty('--p', docH > 0 ? Math.min(1, y / docH).toFixed(4) : '0');

    if (!reduceMotion && y < vh * 1.3) {
      if (heroHalo) heroHalo.style.transform = `translate(-50%, calc(-52% + ${(y * 0.14).toFixed(1)}px)) rotate(${(y * 0.04).toFixed(2)}deg)`;
      heroSection.style.setProperty('--py', (y * 0.1).toFixed(1) + 'px');
      heroSection.style.setProperty('--hero-fade', Math.max(0.1, 1 - y / (vh * 1.1)).toFixed(3));
    }

    if (memoryTimeline) {
      const r = memoryTimeline.getBoundingClientRect();
      if (r.top < vh && r.bottom > 0) {
        const prog = (vh * 0.62 - r.top) / r.height;
        memoryTimeline.style.setProperty('--tl', Math.max(0, Math.min(1, prog)).toFixed(4));
      }
    }
  }
  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(onScrollFrame);
    }
  }, { passive: true });

  /* ============================================================
     CHAMPAGNE-GOLD SCRATCH CARD (crisp on retina, continuous strokes)
  ============================================================ */
  const scratchCanvas = document.getElementById('scratchCanvas');
  const scratchShell = document.getElementById('scratchShell');
  const revealScratchBtn = document.getElementById('revealScratchBtn');
  const sCtx = scratchCanvas.getContext('2d', { willReadFrequently: true });
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const BRUSH = 24;
  let scratchRevealed = false;
  let isScratching = false;
  let scratchMoves = 0;
  let scratchW = 0;
  let scratchH = 0;
  let lastPt = null;
  let lastFlake = 0;

  function initScratchCanvas() {
    // clientWidth ignores the reveal's scale() transform, unlike getBoundingClientRect
    const w = Math.max(240, scratchShell.clientWidth);
    const h = Math.max(150, scratchShell.clientHeight);
    scratchW = w;
    scratchH = h;
    scratchCanvas.width = Math.round(w * dpr);
    scratchCanvas.height = Math.round(h * dpr);
    sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scratchCanvas.classList.remove('revealed');
    scratchRevealed = false;
    scratchMoves = 0;

    const grad = sCtx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#D7B360');
    grad.addColorStop(0.35, '#ECD28D');
    grad.addColorStop(0.65, '#C69B40');
    grad.addColorStop(1, '#A67D29');
    sCtx.globalCompositeOperation = 'source-over';
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, w, h);

    sCtx.strokeStyle = 'rgba(255, 250, 232, 0.18)';
    sCtx.lineWidth = 1;
    for (let i = -h; i < w + h; i += 14) {
      sCtx.beginPath();
      sCtx.moveTo(i, 0);
      sCtx.lineTo(i - h * 0.4, h);
      sCtx.stroke();
    }
    for (let i = 0; i < 110; i++) {
      sCtx.fillStyle = `rgba(255, 250, 230, ${(Math.random() * 0.55).toFixed(2)})`;
      sCtx.fillRect(Math.random() * w, Math.random() * h, 1.3, 1.3);
    }

    sCtx.strokeStyle = 'rgba(255, 250, 232, 0.55)';
    sCtx.lineWidth = 1.2;
    sCtx.strokeRect(10, 10, w - 20, h - 20);

    sCtx.fillStyle = '#FFFDF6';
    sCtx.font = '600 22px "Cormorant Garamond", Georgia, serif';
    sCtx.textAlign = 'center';
    sCtx.fillText('The Golden Day', w / 2, h / 2 - 6);
    sCtx.font = '500 11px "Plus Jakarta Sans", sans-serif';
    sCtx.fillStyle = 'rgba(255, 252, 240, 0.9)';
    sCtx.fillText('BRUSH GENTLY TO REVEAL', w / 2, h / 2 + 18);
  }

  function completeScratch() {
    if (scratchRevealed) return;
    scratchRevealed = true;
    isScratching = false;
    scratchCanvas.classList.add('revealed');
    scratchShell.classList.add('revealed');
    revealScratchBtn.style.display = 'none';
    haptic([20, 50, 30]);
    const r = scratchShell.getBoundingClientRect();
    fireGoldenConfetti({
      x: (r.left + r.width / 2) / window.innerWidth,
      y: (r.top + r.height / 2) / window.innerHeight
    }, 1);
    showToast('Monday, 25 January 2027 · We look forward to celebrating with you');
  }

  function spawnFlake(x, y) {
    const f = document.createElement('span');
    f.className = 'foil-flake';
    f.style.left = x + 'px';
    f.style.top = y + 'px';
    f.style.setProperty('--fx', ((Math.random() - 0.5) * 50).toFixed(0) + 'px');
    f.style.setProperty('--fr', (Math.random() * 540 - 270).toFixed(0) + 'deg');
    scratchShell.appendChild(f);
    setTimeout(() => f.remove(), 950);
  }

  function checkScratchProgress() {
    const data = sCtx.getImageData(0, 0, scratchCanvas.width, scratchCanvas.height).data;
    let cleared = 0;
    const step = 32;
    for (let i = 3; i < data.length; i += 4 * step) {
      if (data[i] === 0) cleared++;
    }
    const ratio = cleared / (data.length / (4 * step));
    if (ratio > 0.42) completeScratch();
  }

  function scratchAt(clientX, clientY) {
    if (scratchRevealed) return;
    const rect = scratchCanvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * scratchW;
    const y = ((clientY - rect.top) / rect.height) * scratchH;
    sCtx.globalCompositeOperation = 'destination-out';
    if (lastPt) {
      sCtx.lineCap = 'round';
      sCtx.lineJoin = 'round';
      sCtx.lineWidth = BRUSH * 2;
      sCtx.beginPath();
      sCtx.moveTo(lastPt.x, lastPt.y);
      sCtx.lineTo(x, y);
      sCtx.stroke();
    }
    sCtx.beginPath();
    sCtx.arc(x, y, BRUSH, 0, Math.PI * 2);
    sCtx.fill();
    lastPt = { x, y };

    const now = performance.now();
    if (!reduceMotion && now - lastFlake > 45) {
      lastFlake = now;
      spawnFlake(x, y);
    }
    scratchMoves++;
    if (scratchMoves % 6 === 0) checkScratchProgress();
  }

  scratchCanvas.addEventListener('pointerdown', (e) => {
    if (scratchRevealed) return;
    isScratching = true;
    lastPt = null;
    scratchShell.classList.add('touched');
    try { scratchCanvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    scratchAt(e.clientX, e.clientY);
  });
  scratchCanvas.addEventListener('pointermove', (e) => {
    if (isScratching) scratchAt(e.clientX, e.clientY);
  });
  function endScratch() {
    if (!isScratching) return;
    isScratching = false;
    lastPt = null;
    if (!scratchRevealed) checkScratchProgress();
  }
  scratchCanvas.addEventListener('pointerup', endScratch);
  scratchCanvas.addEventListener('pointercancel', endScratch);
  revealScratchBtn.addEventListener('click', completeScratch);

  initScratchCanvas();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (scratchMoves === 0 && !scratchRevealed) initScratchCanvas();
    });
  }
  window.addEventListener('resize', () => {
    if (!scratchRevealed && scratchMoves === 0 && scratchShell.clientWidth !== scratchW) initScratchCanvas();
  });

  /* ============================================================
     LIVE COUNTDOWN (rolling digits) — 25 JANUARY 2027, 10:00 AM IST
  ============================================================ */
  const targetTs = new Date('2027-01-25T10:00:00+05:30').getTime();
  const cdEls = {
    d: document.getElementById('cdDays'),
    h: document.getElementById('cdHours'),
    m: document.getElementById('cdMins'),
    s: document.getElementById('cdSecs')
  };
  const cdStatus = document.getElementById('cdStatus');

  function setDigit(el, val) {
    if (el.textContent === val) return;
    el.textContent = val;
    if (!reduceMotion) {
      el.classList.remove('tick');
      void el.offsetWidth;
      el.classList.add('tick');
    }
  }

  function updateCountdown() {
    const diff = targetTs - Date.now();
    if (diff <= 0) {
      setDigit(cdEls.d, '00');
      setDigit(cdEls.h, '00');
      setDigit(cdEls.m, '00');
      setDigit(cdEls.s, '00');
      cdStatus.textContent = 'The Golden Jubilee celebrations have begun.';
      return;
    }
    setDigit(cdEls.d, String(Math.floor(diff / 86400000)).padStart(2, '0'));
    setDigit(cdEls.h, String(Math.floor((diff % 86400000) / 3600000)).padStart(2, '0'));
    setDigit(cdEls.m, String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0'));
    setDigit(cdEls.s, String(Math.floor((diff % 60000) / 1000)).padStart(2, '0'));
  }
  updateCountdown();
  setInterval(updateCountdown, 1000);

  /* ============================================================
     THEN & NOW SLIDER (with a gentle sweep when it first appears)
  ============================================================ */
  const compareStage = document.getElementById('compareStage');
  const compareBeforeWrap = document.getElementById('compareBeforeWrap');
  const compareBeforeImg = document.getElementById('compareBeforeImg');
  const compareHandle = document.getElementById('compareHandle');
  const compareRange = document.getElementById('compareRange');
  let userDraggedCompare = false;

  function syncCompareWidth() {
    compareBeforeImg.style.width = compareStage.clientWidth + 'px';
  }
  function updateCompare(val) {
    const pct = Math.max(5, Math.min(95, Number(val)));
    compareBeforeWrap.style.width = pct + '%';
    compareHandle.style.left = pct + '%';
    compareRange.value = String(pct);
  }
  function markCompareUsed() {
    userDraggedCompare = true;
    compareStage.classList.add('used');
  }
  compareRange.addEventListener('input', (e) => {
    markCompareUsed();
    updateCompare(e.target.value);
  });
  compareRange.addEventListener('pointerdown', () => {
    markCompareUsed();
    compareStage.classList.add('dragging');
  });
  window.addEventListener('pointerup', () => compareStage.classList.remove('dragging'));
  window.addEventListener('pointercancel', () => compareStage.classList.remove('dragging'));
  window.addEventListener('resize', syncCompareWidth);
  syncCompareWidth();
  updateCompare(50);

  const compareObs = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting && siteEntered && !userDraggedCompare && !reduceMotion) {
        compareObs.unobserve(entry.target);
        const start = performance.now() + 500;
        const duration = 2600;
        const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
        // 50 -> 22 -> 78 -> 50
        const nudge = (now) => {
          if (userDraggedCompare) return;
          const t = Math.max(0, Math.min(1, (now - start) / duration));
          let v;
          if (t < 0.3) v = 50 - 28 * ease(t / 0.3);
          else if (t < 0.7) v = 22 + 56 * ease((t - 0.3) / 0.4);
          else v = 78 - 28 * ease((t - 0.7) / 0.3);
          updateCompare(v);
          if (t < 1) requestAnimationFrame(nudge);
        };
        requestAnimationFrame(nudge);
      }
    }
  }, { threshold: 0.5 });
  compareObs.observe(compareStage);

  /* ============================================================
     FIVE DECADES IN FRAMES — TIMELINE + SWIPEABLE LIGHTBOX
  ============================================================ */
  const memoryChapters = [
    {
      title: 'Chapter I · Where It All Began',
      items: [
        { src: 'images/vintage_couple.jpg', cap: 'Where a timeless love story began', z: 1.2, f: '44% 45%' },
        { src: 'images/vintage_bridge.jpg', cap: 'Walking hand in hand across every bridge', z: 1.08, f: '50% 45%' }
      ]
    },
    {
      title: 'Chapter II · Growing Together in Grace',
      items: [
        { src: 'images/mid_balustrade.jpg', cap: 'Grace and companionship through the years', z: 1.45, f: '49% 60%' },
        { src: 'images/mid_studio.jpg', cap: 'A quiet, unwavering partnership', z: 1.12, f: '50% 45%' }
      ]
    },
    {
      title: 'Chapter III · Journeys Side by Side',
      items: [
        { src: 'images/trip_bridge_2.jpg', cap: 'Capturing every sunlit memory together', z: 1.08, f: '45% 50%' },
        { src: 'images/trip_bridge_1.jpg', cap: 'Journeys taken side by side', z: 1.08, f: '42% 50%' }
      ]
    },
    {
      title: 'Chapter IV · Seasons of Joy',
      items: [
        { src: 'images/hills_portrait.jpg', cap: 'Standing tall through every season', z: 1.05, f: '45% 50%' },
        { src: 'images/candid_cake.jpg', cap: 'Sweetness and laughter in every celebration', z: 1.08, f: '52% 45%' }
      ]
    },
    {
      title: 'Chapter V · Fifty Golden Years',
      items: [
        { src: 'images/warm_evening.jpg', cap: 'Warm evenings and grateful hearts', z: 1.05, f: '50% 40%' },
        { src: 'images/now_sunglasses_refined.jpg', cap: 'Golden hour, fifty years strong', z: 1.2, f: '54% 55%' }
      ]
    }
  ];
  const galleryItems = memoryChapters.flatMap((c) => c.items);

  const lightboxModal = document.getElementById('lightboxModal');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCap = document.getElementById('lightboxCap');
  const lightboxCount = document.getElementById('lightboxCount');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxPrev = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');
  let lbItems = [];
  let lbIndex = 0;
  let lbReturnFocus = null;

  function renderLightbox(dir) {
    const item = lbItems[lbIndex];
    lightboxImg.classList.remove('from-left', 'from-right', 'lb-pop');
    lightboxImg.style.transform = '';
    lightboxImg.src = item.src;
    lightboxImg.alt = item.cap;
    lightboxCap.textContent = item.cap;
    lightboxCount.textContent = lbItems.length > 1 ? `${lbIndex + 1} / ${lbItems.length}` : '';
    void lightboxImg.offsetWidth;
    lightboxImg.classList.add(dir === 1 ? 'from-right' : dir === -1 ? 'from-left' : 'lb-pop');
    // warm the neighbours so swiping feels instant
    if (lbItems.length > 1) {
      [lbIndex + 1, lbIndex - 1].forEach((i) => {
        const n = lbItems[(i + lbItems.length) % lbItems.length];
        const pre = new Image();
        pre.src = n.src;
      });
    }
  }
  function openLightbox(items, index) {
    lbItems = items;
    lbIndex = index || 0;
    lbReturnFocus = document.activeElement;
    lightboxModal.classList.toggle('single', lbItems.length < 2);
    renderLightbox(0);
    lightboxModal.classList.add('open');
    document.body.classList.add('lb-open');
    lightboxClose.focus({ preventScroll: true });
  }
  function closeLightbox() {
    lightboxModal.classList.remove('open');
    document.body.classList.remove('lb-open');
    if (lbReturnFocus && lbReturnFocus.focus) lbReturnFocus.focus({ preventScroll: true });
  }
  function navLightbox(d) {
    if (lbItems.length < 2) return;
    lbIndex = (lbIndex + d + lbItems.length) % lbItems.length;
    renderLightbox(d);
  }
  lightboxClose.addEventListener('click', closeLightbox);
  lightboxPrev.addEventListener('click', () => navLightbox(-1));
  lightboxNext.addEventListener('click', () => navLightbox(1));

  let swipe = null;
  let justSwiped = false;
  lightboxModal.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || e.target.closest('button')) return;
    swipe = { x: e.clientX, y: e.clientY, id: e.pointerId };
    lightboxImg.style.transition = 'none';
  });
  lightboxModal.addEventListener('pointermove', (e) => {
    if (!swipe || e.pointerId !== swipe.id) return;
    const dx = e.clientX - swipe.x;
    const dy = e.clientY - swipe.y;
    if (Math.abs(dx) > Math.abs(dy)) {
      lightboxImg.style.transform = `translateX(${dx}px) rotate(${(dx / 40).toFixed(2)}deg)`;
    } else if (dy > 0) {
      lightboxImg.style.transform = `translateY(${dy}px) scale(${(1 - Math.min(0.18, dy / 1100)).toFixed(3)})`;
      lightboxModal.style.backgroundColor = `rgba(29, 17, 19, ${Math.max(0.35, 0.88 - dy / 600).toFixed(3)})`;
    }
  });
  function endSwipe(e) {
    if (!swipe) return;
    const dx = e.clientX - swipe.x;
    const dy = e.clientY - swipe.y;
    swipe = null;
    lightboxImg.style.transition = '';
    lightboxModal.style.backgroundColor = '';
    justSwiped = Math.hypot(dx, dy) > 10;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) && lbItems.length > 1) {
      navLightbox(dx < 0 ? 1 : -1);
    } else if (dy > 90 && dy > Math.abs(dx)) {
      lightboxImg.style.transform = '';
      closeLightbox();
    } else {
      lightboxImg.style.transform = '';
    }
  }
  lightboxModal.addEventListener('pointerup', endSwipe);
  lightboxModal.addEventListener('pointercancel', endSwipe);
  lightboxModal.addEventListener('click', (e) => {
    if (justSwiped) { justSwiped = false; return; }
    if (e.target === lightboxModal || e.target.id === 'lightboxStage') closeLightbox();
  });
  document.addEventListener('keydown', (e) => {
    if (!lightboxModal.classList.contains('open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowRight') navLightbox(1);
    if (e.key === 'ArrowLeft') navLightbox(-1);
  });

  /* ============================================================
     STORYBOOK — the chapters as an animated, page-turning book
  ============================================================ */
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  const storybook = document.getElementById('storybook');
  const sbPages = document.getElementById('sbPages');
  const sbPrev = document.getElementById('sbPrev');
  const sbNext = document.getElementById('sbNext');
  const sbLabel = document.getElementById('sbLabel');
  const sbDots = document.getElementById('sbDots');
  const leaves = [];
  const labels = [];
  let sbTurned = 0;

  function el(tag, cls, html) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  function sbPhoto(item, index, cls, delay) {
    const fig = el('figure', 'sb-photo sb-in ' + cls);
    fig.style.setProperty('--d', delay + 's');
    fig.tabIndex = -1;
    fig.dataset.gallery = index;
    fig.setAttribute('role', 'button');
    fig.setAttribute('aria-label', 'View photograph: ' + item.cap);
    const img = document.createElement('img');
    img.src = item.src;
    img.alt = item.cap;
    img.loading = 'lazy';
    img.decoding = 'async';
    const cap = el('figcaption', null);
    cap.textContent = item.cap;
    const frame = el('div', 'sb-frame');
    // absolute address: a relative url() inside a CSS variable would resolve against css/
    frame.style.setProperty('--src', `url('${new URL(item.src, document.baseURI).href}')`);
    if (item.z) img.style.setProperty('--z', item.z);
    if (item.f) img.style.setProperty('--f', item.f);
    frame.appendChild(img);
    fig.appendChild(frame);
    fig.appendChild(cap);
    return fig;
  }

  function addLeaf(front, cls, label) {
    const leaf = el('div', 'sb-leaf ' + (cls || ''));
    const f = el('div', 'sb-face sb-front');
    f.appendChild(front);
    const back = el('div', 'sb-face sb-back', '<span class="sb-watermark">50</span>');
    leaf.appendChild(f);
    leaf.appendChild(back);
    sbPages.appendChild(leaf);
    leaves.push(leaf);
    labels.push(label);
  }

  if (storybook && sbPages) {
    // Cover
    addLeaf(el('div', 'sb-content sb-cover-content',
      '<span class="sb-cover-frame"></span>' +
      '<p class="sb-in sb-cover-eyebrow" style="--d:.15s">A Love Story in Five Chapters</p>' +
      '<div class="sb-in sb-medallion" style="--d:.3s"><img src="images/vintage_couple.jpg" alt="" loading="lazy" decoding="async" /></div>' +
      '<h3 class="sb-in sb-cover-title" style="--d:.45s">Fifty Golden Years</h3>' +
      '<p class="sb-in sb-cover-script" style="--d:.6s">our story, in frames</p>' +
      '<span class="sb-in sb-open-hint" style="--d:.9s">Open the book <span aria-hidden="true">&rarr;</span></span>'
    ), 'sb-cover', 'The Cover');

    // Chapters
    let gi = 0;
    memoryChapters.forEach((chapter, ci) => {
      const parts = chapter.title.split(' · ');
      const page = el('div', 'sb-content');
      page.appendChild(el('p', 'sb-in sb-chapter-num', 'Chapter ' + ROMAN[ci]));
      page.lastChild.style.setProperty('--d', '.1s');
      const h = el('h3', 'sb-in sb-chapter-title');
      h.textContent = parts[1] || parts[0];
      h.style.setProperty('--d', '.22s');
      page.appendChild(h);
      const rule = el('span', 'sb-in sb-rule', '<span></span>');
      rule.style.setProperty('--d', '.34s');
      page.appendChild(rule);
      const photos = el('div', 'sb-photos');
      photos.appendChild(sbPhoto(chapter.items[0], gi++, 'sb-photo-a', 0.45));
      photos.appendChild(sbPhoto(chapter.items[1], gi++, 'sb-photo-b', 0.7));
      page.appendChild(photos);
      page.appendChild(el('span', 'sb-folio', '&middot; ' + (ci + 1) + ' &middot;'));
      addLeaf(page, 'sb-chapter', 'Chapter ' + ROMAN[ci] + ' of ' + ROMAN[memoryChapters.length - 1]);
    });

    // Closing page
    addLeaf(el('div', 'sb-content sb-end-content',
      '<p class="sb-in sb-chapter-num" style="--d:.1s">The Next Chapter</p>' +
      '<h3 class="sb-in sb-end-title" style="--d:.25s">And the story continues&hellip;</h3>' +
      '<p class="sb-in sb-end-script" style="--d:.45s">with you</p>' +
      '<span class="sb-in sb-rule" style="--d:.6s"><span></span></span>' +
      '<p class="sb-in sb-end-text" style="--d:.75s">Join us on 25 January 2027 as we turn the page to the next golden chapter, together.</p>' +
      '<button type="button" class="sb-in sb-restart" style="--d:.95s">Read it again</button>'
    ), 'sb-end', 'The Next Chapter');

    leaves.forEach(() => sbDots.appendChild(el('span', 'sb-dot')));

    function sbRender(dir) {
      leaves.forEach((leaf, i) => {
        const turned = i < sbTurned;
        leaf.classList.toggle('turned', turned);
        leaf.classList.toggle('is-current', i === sbTurned);
        // turned leaves fade out to the left, so they can sit above the unturned stack
        leaf.style.zIndex = turned ? leaves.length * 2 + i : leaves.length * 2 - i;
        leaf.setAttribute('aria-hidden', i === sbTurned ? 'false' : 'true');
        leaf.querySelectorAll('.sb-photo, button').forEach((n) => { n.tabIndex = i === sbTurned ? 0 : -1; });
      });
      if (dir) {
        const moving = leaves[dir > 0 ? sbTurned - 1 : sbTurned];
        if (moving) {
          moving.classList.remove('sb-turning');
          void moving.offsetWidth;
          moving.classList.add('sb-turning');
          clearTimeout(moving._t);
          moving._t = setTimeout(() => moving.classList.remove('sb-turning'), 1200);
        }
      }
      sbLabel.textContent = labels[sbTurned];
      [...sbDots.children].forEach((d, i) => d.classList.toggle('active', i === sbTurned));
      sbPrev.disabled = sbTurned === 0;
      sbNext.disabled = sbTurned === leaves.length - 1;
      storybook.classList.toggle('is-open', sbTurned > 0);
    }

    function sbGo(dir) {
      const next = sbTurned + dir;
      if (next < 0 || next > leaves.length - 1) return;
      sbTurned = next;
      storybook.classList.remove('sb-peek');
      haptic(8);
      sbRender(dir);
    }

    sbPrev.addEventListener('click', () => sbGo(-1));
    sbNext.addEventListener('click', () => sbGo(1));
    storybook.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); sbGo(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); sbGo(-1); }
    });

    let sbSwipe = null;
    let sbSwipedAt = 0;
    storybook.addEventListener('pointerdown', (e) => {
      sbSwipe = { x: e.clientX, y: e.clientY };
    });
    storybook.addEventListener('pointerup', (e) => {
      if (!sbSwipe) return;
      const dx = e.clientX - sbSwipe.x;
      const dy = e.clientY - sbSwipe.y;
      sbSwipe = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        sbSwipedAt = Date.now();
        sbGo(dx < 0 ? 1 : -1);
      }
    });
    storybook.addEventListener('pointercancel', () => { sbSwipe = null; });
    storybook.addEventListener('click', (e) => {
      if (Date.now() - sbSwipedAt < 450) return;
      if (e.target.closest('.sb-restart')) {
        sbTurned = 0;
        haptic(8);
        sbRender(0);
        return;
      }
      const photo = e.target.closest('.sb-photo');
      if (photo && photo.closest('.sb-leaf.is-current')) {
        openLightbox(galleryItems, Number(photo.dataset.gallery));
        return;
      }
      const r = storybook.getBoundingClientRect();
      sbGo(e.clientX - r.left < r.width * 0.35 ? -1 : 1);
    });
    storybook.addEventListener('keydown', (e) => {
      const photo = e.target.closest && e.target.closest('.sb-photo');
      if (photo && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        openLightbox(galleryItems, Number(photo.dataset.gallery));
      }
    });

    // The first time the book scrolls into view, the cover lifts a little to invite a turn
    let sbPeeked = false;
    const sbObs = new IntersectionObserver((entries) => {
      if (!siteEntered || sbPeeked || reduceMotion) return;
      if (entries.some((en) => en.isIntersecting)) {
        sbPeeked = true;
        sbObs.disconnect();
        setTimeout(() => { if (sbTurned === 0) storybook.classList.add('sb-peek'); }, 1300);
        setTimeout(() => storybook.classList.remove('sb-peek'), 3600);
      }
    }, { threshold: 0.6 });
    sbObs.observe(storybook);

    sbRender(0);
  }

  /* ============================================================
     VENUES — sliding tabs + lazily loaded Leaflet map
  ============================================================ */
  const venues = {
    morning: {
      coords: [19.223773, 72.990092],
      eyebrow: ['Morning Celebration', '10:00 AM Onwards'],
      title: ['Residence', 'Piramal Vaikunth (Vijit Tower)'],
      address: '3305, Vijit, Piramal Vaikunth, Balkum, Thane West',
      note: ['Near ISKCON Thane & NaMo Grand Central Park', 'Pooja & Family Blessings, followed by Lunch'],
      query: 'Piramal Vaikunth Vijit Tower, Balkum, Thane West',
      popup: '<strong>Morning Celebration (10:00 AM)</strong><br/>3305, Vijit, Piramal Vaikunth, Balkum, Thane West'
    },
    evening: {
      coords: [19.2075, 72.9636],
      eyebrow: ['Evening Celebration', '6:30 PM Onwards'],
      title: "Vihang's Palm Club",
      address: "Vihang's Palm Club, Pokhran Road No. 1, Thane West",
      note: ['Near ibis Thane & Vihang Garden', 'Bollywood Theme Party · Music, Dance & Filmy Magic'],
      query: "Vihang's Palm Club, Pokhran Road No. 1, Thane West",
      popup: "<strong>Evening Celebration (6:30 PM)</strong><br/>Vihang's Palm Club, Pokhran Road No. 1, Thane West"
    }
  };

  let activeVenue = 'morning';
  let venueMapInstance = null;
  let morningMarker = null;
  let eveningMarker = null;

  const mapFrame = document.querySelector('.map-frame');
  const mapEl = document.getElementById('venueMap');
  const mapLoading = document.getElementById('mapLoading');
  const mapHint = document.getElementById('mapHint');

  function loadAsset(tag, attrs) {
    return new Promise((resolve, reject) => {
      const el = document.createElement(tag);
      Object.assign(el, attrs);
      el.onload = resolve;
      el.onerror = reject;
      document.head.appendChild(el);
    });
  }
  let leafletPromise = null;
  function loadLeaflet() {
    if (window.L) return Promise.resolve();
    if (!leafletPromise) {
      leafletPromise = Promise.all([
        loadAsset('link', { rel: 'stylesheet', href: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css' }),
        loadAsset('script', { src: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js', async: true })
      ]);
    }
    return leafletPromise;
  }

  function moveMapTo(key, animate) {
    if (!venueMapInstance) return;
    const opts = animate ? { duration: 1.1 } : { animate: false };
    if (key === 'both') {
      venueMapInstance.closePopup();
      venueMapInstance.flyToBounds([venues.morning.coords, venues.evening.coords], Object.assign({ padding: [46, 46] }, opts));
      return;
    }
    venueMapInstance.flyTo(venues[key].coords, 16, opts);
    setTimeout(() => {
      if (activeVenue !== key) return;
      if (key === 'morning' && morningMarker) morningMarker.openPopup();
      if (key === 'evening' && eveningMarker) eveningMarker.openPopup();
    }, animate ? 1150 : 50);
  }

  function initVenueMap() {
    if (typeof window.L === 'undefined' || venueMapInstance) return;
    const L = window.L;
    const touch = L.Browser.mobile || window.matchMedia('(hover: none)').matches;
    venueMapInstance = L.map('venueMap', {
      center: venues.morning.coords,
      zoom: 16,
      scrollWheelZoom: false,
      dragging: !touch, // one finger scrolls the page; two fingers pan/zoom the map
      attributionControl: false
    });
    L.control.attribution({ position: 'bottomleft', prefix: false }).addTo(venueMapInstance);

    const tiles = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19,
      attribution: 'Tiles &copy; Esri'
    }).addTo(venueMapInstance);
    const markReady = () => mapFrame.classList.add('map-ready');
    tiles.once('load', markReady);
    setTimeout(markReady, 3000);

    const makePin = (symbol) => L.divIcon({
      className: '',
      html: `<div class="jubilee-pin"><span class="jubilee-pin-pulse"></span><span class="jubilee-pin-core">${symbol}</span></div>`,
      iconSize: [38, 38],
      iconAnchor: [19, 19],
      popupAnchor: [0, -20]
    });

    morningMarker = L.marker(venues.morning.coords, { icon: makePin('&#9728;') })
      .addTo(venueMapInstance)
      .bindPopup(venues.morning.popup, { maxWidth: 220, autoPanPadding: [16, 16] });
    eveningMarker = L.marker(venues.evening.coords, { icon: makePin('&#9835;') })
      .addTo(venueMapInstance)
      .bindPopup(venues.evening.popup, { maxWidth: 220, autoPanPadding: [16, 16] });

    L.polyline([venues.morning.coords, venues.evening.coords], {
      color: '#977125',
      weight: 3,
      opacity: 0.8,
      dashArray: '8, 10',
      className: 'jubilee-route-line'
    }).addTo(venueMapInstance);

    if (activeVenue === 'morning') morningMarker.openPopup();
    else moveMapTo(activeVenue, false);

    if (touch) {
      let hintTimer = null;
      mapEl.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) return;
        mapHint.classList.add('show');
        clearTimeout(hintTimer);
        hintTimer = setTimeout(() => mapHint.classList.remove('show'), 1400);
      }, { passive: true });
      mapEl.addEventListener('touchmove', (e) => {
        if (e.touches.length > 1) mapHint.classList.remove('show');
      }, { passive: true });
    }
  }

  const mapObs = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    mapObs.disconnect();
    loadLeaflet().then(initVenueMap).catch(() => {
      mapLoading.lastElementChild.textContent = 'Map unavailable — use the buttons below';
    });
  }, { rootMargin: '700px 0px' });
  mapObs.observe(mapFrame);

  const venueTabsWrap = document.querySelector('.venue-tabs');
  const venueIndicator = document.getElementById('venueIndicator');
  const venueTabMorning = document.getElementById('venueTabMorning');
  const venueTabEvening = document.getElementById('venueTabEvening');
  const venueTabBoth = document.getElementById('venueTabBoth');
  const venueText = document.getElementById('venueText');
  // Writes each part as its own line (<span class="vt-line">), so labels, times
  // and the two stops never run together in one cramped paragraph.
  function fillLines(el, parts) {
    el.textContent = '';
    parts.forEach((part) => {
      const line = document.createElement('span');
      line.className = 'vt-line';
      line.textContent = part;
      el.appendChild(line);
    });
  }
  const venueEyebrow = document.getElementById('venueEyebrow');
  const venueTitle = document.getElementById('venueTitle');
  const venueAddress = document.getElementById('venueAddress');
  const venueNote = document.getElementById('venueNote');
  const venueMapsLink = document.getElementById('venueMapsLink');
  const venueDirLink = document.getElementById('venueDirLink');
  const mapOverlayLink = document.getElementById('mapOverlayLink');

  function moveIndicator() {
    const active = venueTabsWrap.querySelector('.venue-tab.active');
    if (!active || !active.offsetWidth) return;
    venueIndicator.style.width = active.offsetWidth + 'px';
    venueIndicator.style.transform = `translateX(${active.offsetLeft}px)`;
  }
  moveIndicator();
  requestAnimationFrame(() => venueTabsWrap.classList.add('ready'));
  window.addEventListener('resize', moveIndicator);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveIndicator);

  function selectVenue(key) {
    if (key === activeVenue) return;
    activeVenue = key;
    [['morning', venueTabMorning], ['evening', venueTabEvening], ['both', venueTabBoth]].forEach(([k, tab]) => {
      tab.classList.toggle('active', k === key);
      tab.setAttribute('aria-selected', String(k === key));
    });
    moveIndicator();

    venueText.classList.remove('swap');
    void venueText.offsetWidth;
    venueText.classList.add('swap');

    if (key === 'both') {
      fillLines(venueEyebrow, ['Full Day Celebration', 'Thane West']);
      fillLines(venueTitle, ['Piramal Vaikunth', "→ Vihang's Palm Club"]);
      venueAddress.textContent = '';
      [
        ['Morning · 10:00 AM', '3305, Vijit, Piramal Vaikunth, Balkum'],
        ['Evening · 6:30 PM', "Vihang's Palm Club, Pokhran Road No. 1"]
      ].forEach(([label, place]) => {
        const stop = document.createElement('span');
        stop.className = 'venue-stop';
        fillLines(stop, [label, place]);
        venueAddress.appendChild(stop);
      });
      fillLines(venueNote, ['Both venues are in Thane West,', 'joined by the golden dashed route above.']);
      const q = encodeURIComponent("Vihang's Palm Club, Pokhran Road No. 1, Thane West");
      const origin = encodeURIComponent('Piramal Vaikunth Vijit Tower, Balkum, Thane West');
      const routeUrl = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${q}`;
      venueMapsLink.href = routeUrl;
      venueDirLink.href = routeUrl;
      mapOverlayLink.href = routeUrl;
    } else {
      const v = venues[key];
      fillLines(venueEyebrow, v.eyebrow);
      if (Array.isArray(v.title)) fillLines(venueTitle, v.title); else venueTitle.textContent = v.title;
      venueAddress.textContent = v.address;
      fillLines(venueNote, v.note);
      const q = encodeURIComponent(v.query);
      const searchUrl = `https://www.google.com/maps/search/?api=1&query=${q}`;
      venueMapsLink.href = searchUrl;
      venueDirLink.href = `https://www.google.com/maps/dir/?api=1&destination=${q}`;
      mapOverlayLink.href = searchUrl;
    }
    moveMapTo(key, true);
  }

  venueTabMorning.addEventListener('click', () => selectVenue('morning'));
  venueTabEvening.addEventListener('click', () => selectVenue('evening'));
  venueTabBoth.addEventListener('click', () => selectVenue('both'));

  /* ============================================================
     COPY / SHARE / BLESSINGS
  ============================================================ */
  function fallbackCopy(text, msg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(msg);
    } catch (e) {
      showToast('Copy unavailable');
    }
    document.body.removeChild(ta);
  }
  function copyText(text, msg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(msg)).catch(() => fallbackCopy(text, msg));
    } else {
      fallbackCopy(text, msg);
    }
  }

  document.getElementById('copyAddrBtn').addEventListener('click', () => {
    const text = activeVenue === 'both'
      ? `${venues.morning.address} | ${venues.evening.address}`
      : venues[activeVenue].address;
    copyText(text, 'Address copied');
  });

  document.getElementById('shareBtn').addEventListener('click', () => {
    const url = location.href.split('#')[0];
    const data = {
      title: 'Golden Jubilee Celebration — 50 Golden Years',
      text: 'You are warmly invited to a Golden Jubilee Celebration · 50 Years of Love, Laughter & Togetherness · Monday, 25 January 2027 · Thane West',
      url
    };
    if (navigator.share) {
      navigator.share(data).catch(() => { /* guest cancelled */ });
    } else {
      copyText(url, 'Invitation link copied');
    }
  });

  document.getElementById('blessingsBtn').addEventListener('click', () => {
    haptic([10, 40, 10, 40, 18]);
    fireGoldShower();
    showToast('Your blessings have been received ✦');
  });

  // A one-time celebratory burst when the guest reaches the closing medallion
  const closingObs = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting && siteEntered) {
      closingObs.disconnect();
      setTimeout(fireGoldShower, 500);
    }
  }, { threshold: 0.45 });
  closingObs.observe(document.getElementById('closing'));

  /* ============================================================
     BACKGROUND MUSIC — the song begins with the seal opening
     · nothing is downloaded until the guest taps the seal (preload="none")
     · it fades in gently to a softer level, and fades out on pause
     · the fade runs through Web Audio, because iPhones ignore audio.volume
  ============================================================ */
  const bgMusic = document.getElementById('bgMusic');
  const musicToggleBtn = document.getElementById('musicToggleBtn');
  const MUSIC_LEVEL = 0.55;
  const FADE_IN_S = 3;
  const FADE_OUT_S = 0.6;
  let userPausedMusic = false;
  let pausedByVisibility = false;
  let musicStarted = false;
  let audioCtx = null;
  let musicGain = null;
  let fadeRaf = 0;
  let pauseTimer = 0;
  let gestureListenersActive = false;

  function syncMusicUi(playing) {
    musicToggleBtn.classList.toggle('playing', playing);
    musicToggleBtn.setAttribute('aria-pressed', String(playing));
  }

  // Route the song through a gain node once, inside a tap, so fades work everywhere.
  function ensureMusicGraph() {
    if (musicGain || audioCtx === false) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { audioCtx = false; return; }
    try {
      audioCtx = new AC();
      musicGain = audioCtx.createGain();
      musicGain.gain.value = 0;
      audioCtx.createMediaElementSource(bgMusic).connect(musicGain);
      musicGain.connect(audioCtx.destination);
    } catch (e) {
      audioCtx = false;
      musicGain = null;
    }
  }

  function rampMusic(target, seconds) {
    if (musicGain) {
      const now = audioCtx.currentTime;
      const g = musicGain.gain;
      g.cancelScheduledValues(now);
      g.setValueAtTime(g.value, now);
      g.linearRampToValueAtTime(target, now + seconds);
      return;
    }
    // fallback: step the element volume (works on Android and desktop)
    cancelAnimationFrame(fadeRaf);
    const from = bgMusic.volume;
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / (seconds * 1000));
      bgMusic.volume = from + (target - from) * k;
      if (k < 1) fadeRaf = requestAnimationFrame(step);
    };
    fadeRaf = requestAnimationFrame(step);
  }

  function setMusicLevel(v) {
    if (musicGain) {
      musicGain.gain.cancelScheduledValues(audioCtx.currentTime);
      musicGain.gain.setValueAtTime(v, audioCtx.currentTime);
    } else {
      cancelAnimationFrame(fadeRaf);
      bgMusic.volume = v;
    }
  }

  // Must be called from inside a tap/click so browsers allow sound.
  function playMusicWithFade() {
    clearTimeout(pauseTimer);
    pauseTimer = 0;
    ensureMusicGraph();
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    if (bgMusic.preload !== 'auto') bgMusic.preload = 'auto';
    setMusicLevel(0);
    const p = bgMusic.play();
    rampMusic(MUSIC_LEVEL, FADE_IN_S);
    return p && typeof p.then === 'function' ? p : Promise.resolve();
  }

  function pauseMusicWithFade() {
    rampMusic(0, FADE_OUT_S);
    clearTimeout(pauseTimer);
    pauseTimer = setTimeout(() => { pauseTimer = 0; bgMusic.pause(); }, FADE_OUT_S * 1000);
    syncMusicUi(false);
  }

  // Called by the seal, "Enter" and "Skip Intro" taps.
  function startJubileeMusic() {
    if (!bgMusic || musicStarted || userPausedMusic) return;
    musicStarted = true;
    playMusicWithFade().catch(() => {
      musicStarted = false;
      attachGestureUnlock();
    });
  }

  // If a browser refuses to resume (e.g. after the phone was locked), the next tap restarts it.
  function onFirstGesture(e) {
    if (userPausedMusic || musicToggleBtn.contains(e.target)) return;
    removeGestureUnlock();
    playMusicWithFade().then(() => { musicStarted = true; }).catch(() => attachGestureUnlock());
  }
  function attachGestureUnlock() {
    if (gestureListenersActive || userPausedMusic) return;
    gestureListenersActive = true;
    document.addEventListener('click', onFirstGesture, true);
    document.addEventListener('touchend', onFirstGesture, true);
  }
  function removeGestureUnlock() {
    if (!gestureListenersActive) return;
    gestureListenersActive = false;
    document.removeEventListener('click', onFirstGesture, true);
    document.removeEventListener('touchend', onFirstGesture, true);
  }

  if (bgMusic) {
    bgMusic.addEventListener('play', () => {
      pausedByVisibility = false;
      syncMusicUi(true);
      removeGestureUnlock();
    });
    bgMusic.addEventListener('pause', () => syncMusicUi(false));
  }

  musicToggleBtn.addEventListener('click', () => {
    musicToggleBtn.classList.add('used');
    if (!bgMusic) {
      showToast('Audio playback is not supported in this browser.');
      return;
    }
    pausedByVisibility = false;
    removeGestureUnlock();
    if (!bgMusic.paused && !pauseTimer) {
      userPausedMusic = true;
      pauseMusicWithFade();
      showToast('Music paused');
      return;
    }
    userPausedMusic = false;
    musicStarted = true;
    playMusicWithFade()
      .then(() => showToast('Music playing'))
      .catch((err) => {
        if (err && err.name !== 'AbortError') showToast('Unable to play music right now.');
      });
  });

  // Pause the particle field and music when the phone locks or the tab is hidden
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(starRaf);
      starRaf = 0;
      if (bgMusic && !bgMusic.paused) {
        pausedByVisibility = true;
        clearTimeout(pauseTimer);
        pauseTimer = 0;
        bgMusic.pause();
      }
    } else {
      if (!starRaf && !reduceMotion) {
        lastScrollY = window.scrollY;
        starRaf = requestAnimationFrame(starLoop);
      }
      if (bgMusic && pausedByVisibility && !userPausedMusic) {
        pausedByVisibility = false;
        playMusicWithFade()
          .then(() => {
            // iPhones can keep the audio mixer suspended until the next tap:
            // don't let the song "play" silently, wait for a tap instead
            setTimeout(() => {
              if (audioCtx && audioCtx.state !== 'running') {
                bgMusic.pause();
                attachGestureUnlock();
              }
            }, 400);
          })
          .catch(() => attachGestureUnlock());
      }
    }
  });
})();
