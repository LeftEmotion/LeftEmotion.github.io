(() => {
  'use strict';
  const STORAGE_KEY = 'mythra:season';
  const ORDER = ['spring', 'summer', 'autumn', 'winter'];
  const META = {
    spring: {
      name: '春',
      detail: '樱吹雪',
      svg: '<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3.2c1.9 0 3.3 1.9 3.1 4.2 2.2-.2 4.1 1.2 4.1 3.1 0 1.7-1.6 3-3.6 3.1.8 1.9-.2 3.7-2 4.1-1.1.2-2.1-.3-2.6-1.2-.5.9-1.5 1.4-2.6 1.2-1.8-.4-2.8-2.2-2-4.1-2-.1-3.6-1.4-3.6-3.1 0-1.9 1.9-3.3 4.1-3.1-.2-2.3 1.2-4.2 3.1-4.2Z"/><circle cx="10" cy="10.4" r="1.2" fill="currentColor" stroke="none"/></svg>'
    },
    summer: {
      name: '夏',
      detailLight: '晴光浮影',
      detailDark: '夏夜流萤',
      svg: '<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="10" r="3.3"/><path d="M10 2.3v2.1M10 15.6v2.1M2.3 10h2.1M15.6 10h2.1M4.6 4.6l1.5 1.5M13.9 13.9l1.5 1.5M15.4 4.6l-1.5 1.5M6.1 13.9l-1.5 1.5"/></svg>'
    },
    autumn: {
      name: '秋',
      detail: '银杏红枫',
      svg: '<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M10 17.5v-4.3M10 13.2c-4.4 0-7-2.8-6.6-6.9 2.2.2 3.8 1.2 4.7 2.5.4-2.1 1.1-3.9 1.9-5.3.8 1.4 1.5 3.2 1.9 5.3.9-1.3 2.5-2.3 4.7-2.5.4 4.1-2.2 6.9-6.6 6.9Z"/></svg>'
    },
    winter: {
      name: '冬',
      detail: '静谧粉雪',
      svg: '<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2.3v15.4M3.3 6.1l13.4 7.8M16.7 6.1 3.3 13.9M10 4.6 8.3 3M10 4.6 11.7 3M10 15.4 8.3 17M10 15.4 11.7 17"/></svg>'
    },
    off: {
      name: '关',
      detail: '已关闭',
      svg: '<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="10" r="6.6" stroke-dasharray="2.4 2.4"/><path d="M5.2 14.8 14.8 5.2"/></svg>'
    }
  };

  const root = document.documentElement;
  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

  const stage = document.getElementById('harbor-season');
  const banner = document.getElementById('banner');
  const selector = document.getElementById('harbor-weather');
  let sky = null;
  function seasonForMonth(month) {
    return ORDER[Math.floor((month + 9) % 12 / 3)];
  }
  function detectTokyoSeason() {
    const month = sky ? Number(sky.date.slice(0, 2)) : new Date(Date.now() + 9 * 3600000).getUTCMonth() + 1;
    return seasonForMonth(month);
  }
  function summerNight() {
    return sky ? !sky.sun : isDarkTheme();
  }

  function isDarkTheme() {
    const attr = root.getAttribute('data-user-color-scheme');
    if (attr === 'dark') return true;
    if (attr === 'light') return false;
    return darkQuery.matches;
  }

  function getSavedPref() {
    try {
      const v = localStorage.getItem(STORAGE_KEY);
      if (v === 'off' || ORDER.includes(v)) return v;
    } catch {}
    return 'auto';
  }

  function setSavedPref(v) {
    try {
      if (v === 'auto') localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, v);
    } catch {}
  }

  let autoSeason = detectTokyoSeason();
  let pref = getSavedPref();
  const activeSeason = () => (pref === 'auto' ? autoSeason : pref);

  const canvas = document.createElement('canvas');
  canvas.id = 'mythra-season';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const margins = canvas.getContext('2d');
  const weather = stage && document.createElement('canvas');
  if (stage) stage.append(weather);
  const harbor = weather && weather.getContext('2d');
  if (!margins || (stage && !harbor)) return;
  let ctx = margins;
  let stageHeight = 0;
  const onStage = () => !!(harbor && sky);
  const bannerLimit = () => onStage() ? stageHeight : bannerBottom;

  let width = 0, height = 0, dpr = 1;
  let bannerBottom = 0, boardLeft = 0, boardRight = 0, sideWidth = 0;
  let particles = [];
  let rafId = 0, lastTime = 0, toastTimer = 0;

  function measureLayout() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.6, Math.sqrt(2000000 / Math.max(1, width * height)));
    stageHeight = banner?.clientHeight || 0;
    if (weather) {
      weather.width = Math.round(width * dpr);
      weather.height = Math.round(stageHeight * dpr);
    }
    const targetW = Math.max(1, Math.round(width * dpr));
    const targetH = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    updateBounds();
  }

  function updateBounds() {
    const banner = document.getElementById('banner');
    const board = document.getElementById('board');
    if (banner) {
      const r = banner.getBoundingClientRect();
      bannerBottom = Math.max(0, Math.min(height, r.bottom));
    } else {
      bannerBottom = 0;
    }
    if (board) {
      const r = board.getBoundingClientRect();
      boardLeft = Math.max(0, r.left);
      boardRight = Math.min(width, r.right);
      sideWidth = Math.min(boardLeft, width - boardRight);
    } else {
      boardLeft = 0;
      boardRight = width;
      sideWidth = 0;
    }
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function pickSideX(pad = 8) {
    const leftSpan = Math.max(0, boardLeft - pad * 1.5);
    const rightSpan = Math.max(0, width - boardRight - pad * 1.5);
    if (leftSpan < 10 && rightSpan < 10) return rand(0, width);
    if (Math.random() < leftSpan / (leftSpan + rightSpan)) {
      return rand(pad * 0.5, Math.max(pad, boardLeft - pad));
    }
    return rand(Math.min(width - pad, boardRight + pad), width - pad * 0.5);
  }

  function createParticle(season, lane, initial = false) {
    const inSide = lane === 'side';
    const x = inSide ? pickSideX(7) : rand(0, width);
    const maxStageY = inSide ? height : Math.max(36, bannerLimit() + 18);
    const y = initial ? rand(-24, maxStageY) : (season === 'summer' ? rand(0, maxStageY) : rand(-32, -6));
    const depth = rand(0.45, 1);

    if (season === 'spring') {
      return {
        lane, x, y, depth,
        size: rand(5.5, 9.6) * (inSide ? 0.9 : 1),
        vx: inSide ? rand(-9, 11) : rand(14, 34) * (Math.random() < 0.18 ? -0.5 : 1),
        vy: rand(26, 48) * (0.7 + depth * 0.45),
        angle: rand(0, Math.PI * 2),
        spin: rand(-1.3, 1.3),
        flip: rand(0, Math.PI * 2),
        flipSpeed: rand(1.4, 2.8),
        sway: rand(0, Math.PI * 2),
        swaySpeed: rand(1.1, 2.1),
        tint: Math.floor(rand(0, 3))
      };
    }
    if (season === 'summer') {
      return {
        lane, x, y, depth,
        size: rand(2.2, 4.6),
        vx: inSide ? rand(-8, 8) : rand(-14, 14),
        vy: rand(-18, -5),
        wander: rand(0, Math.PI * 2),
        wanderSpeed: rand(0.7, 1.6),
        pulse: rand(0, Math.PI * 2),
        pulseSpeed: rand(1.2, 2.5),
        hue: Math.random() < 0.72 ? 0 : 1
      };
    }
    if (season === 'autumn') {
      const kind = Math.random() < 0.56 ? 'ginkgo' : 'maple';
      return {
        lane, x, y, depth, kind,
        size: (kind === 'ginkgo' ? rand(7.2, 11.2) : rand(7.5, 11.6)) * (inSide ? 0.9 : 1),
        vx: inSide ? rand(-10, 12) : rand(16, 38),
        vy: rand(28, 54) * (0.72 + depth * 0.4),
        angle: rand(0, Math.PI * 2),
        spin: rand(-1.1, 1.1),
        flip: rand(0, Math.PI * 2),
        flipSpeed: rand(1.1, 2.2),
        sway: rand(0, Math.PI * 2),
        swaySpeed: rand(1.0, 1.9),
        tint: Math.floor(rand(0, 3))
      };
    }
    // winter
    const crystal = ( !inSide || sideWidth >= 48 ) && depth > 0.8 && Math.random() < 0.3;
    return {
      lane, x, y, depth, crystal,
      size: crystal ? rand(4.6, 6.6) : rand(1.7, 4.1) * (0.65 + depth * 0.55),
      vx: inSide ? rand(-7, 8) : rand(-11, 15),
      vy: rand(22, 50) * (0.55 + depth * 0.6),
      angle: rand(0, Math.PI * 2),
      spin: rand(-0.7, 0.7),
      sway: rand(0, Math.PI * 2),
      swaySpeed: rand(0.8, 1.7)
    };
  }

  function rebuildParticles() {
    particles = [];
    const s = activeSeason();
    if (s === 'off' || reducedQuery.matches || !width) return;
    const mobile = width < 768;
    const count = s === 'summer' ? (mobile ? 14 : 22) : (mobile ? 16 : 26);
    const busy = sky && sky.holiday !== 'none';
    const bannerCount = Math.round(count * (busy ? 0.55 : 1));
    const sideCount = sideWidth >= 24 ? (s === 'summer' ? 10 : 12) : 0;
    for (let i = 0; i < bannerCount; i++) particles.push(createParticle(s, 'banner', true));
    for (let i = 0; i < sideCount; i++) particles.push(createParticle(s, 'side', true));
  }

  function surfaceFactor(y) {
    if (ctx === harbor) return 0;
    // 0 = over dark banner, 1 = over page body side margin
    if (bannerBottom <= 0) return 1;
    if (y <= bannerBottom - 16) return 0;
    if (y >= bannerBottom + 16) return 1;
    return (y - (bannerBottom - 16)) / 32;
  }

  function drawSakura(p, dark) {
    const onBody = !dark ? surfaceFactor(p.y) : 0;
    const darkColors = ['#ffd9e6', '#ffc0d5', '#f9a8c4'];
    const lightBodyColors = ['#ef8aa8', '#e67396', '#f39cb6'];
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.scale(1, 0.3 + 0.7 * Math.abs(Math.cos(p.flip)));
    const s = p.size;
    ctx.beginPath();
    ctx.moveTo(0, s);
    ctx.bezierCurveTo(-s * 0.92, s * 0.42, -s * 0.95, -s * 0.68, -s * 0.24, -s);
    ctx.lineTo(0, -s * 0.66);
    ctx.lineTo(s * 0.24, -s);
    ctx.bezierCurveTo(s * 0.95, -s * 0.68, s * 0.92, s * 0.42, 0, s);
    ctx.closePath();
    ctx.globalAlpha *= (0.56 + p.depth * 0.34) * (onBody > 0 ? 0.92 : 1);
    ctx.fillStyle = onBody > 0.5 ? lightBodyColors[p.tint] : darkColors[p.tint];
    if (dark) {
      ctx.shadowColor = 'rgba(255, 196, 218, 0.35)';
      ctx.shadowBlur = 6;
    }
    ctx.fill();
    ctx.restore();
  }

  function drawSunbeams(time) {
    if (bannerLimit() <= 6) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, bannerLimit());
    ctx.clip();

    const originX = sky ? sky.sun.x * width : width * 0.82;
    const originY = sky ? sky.sun.y * stageHeight : -30;
    // The harbor paints its own sun. Other headers keep a soft fill light.
    if (!sky) {
      const glow = ctx.createRadialGradient(originX, 12, 0, originX, 12, Math.min(width * 0.55, 420));
      glow.addColorStop(0, 'rgba(255, 243, 196, 0.24)');
      glow.addColorStop(1, 'rgba(255, 210, 120, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, bannerBottom);
    } else {
      ctx.globalAlpha *= sky.sun.strength * sky.light * 0.83;
    }
    const rays = [
      { spread: 0.16, offset: -0.42, alpha: 0.11, phase: 0 },
      { spread: 0.12, offset: -0.22, alpha: 0.14, phase: 1.7 },
      { spread: 0.18, offset: 0.02, alpha: 0.09, phase: 3.1 },
      { spread: 0.11, offset: -0.62, alpha: 0.08, phase: 4.6 }
    ];
    const len = sky ? stageHeight * 0.8 : Math.hypot(width, bannerBottom) * 0.95;
    for (const ray of rays) {
      const breathe = 0.72 + 0.28 * Math.sin(time * 0.0008 + ray.phase);
      const baseAngle = (sky ? Math.atan2(stageHeight * 0.8, width / 2 - originX) : Math.PI * 0.68) + ray.offset + Math.sin(time * 0.00035 + ray.phase) * 0.025;
      const a1 = baseAngle - ray.spread * 0.5;
      const a2 = baseAngle + ray.spread * 0.5;
      const grad = ctx.createLinearGradient(originX, originY, originX + Math.cos(baseAngle) * len * 0.75, originY + Math.sin(baseAngle) * len * 0.75);
      grad.addColorStop(0, `rgba(255, 246, 208, ${(ray.alpha * breathe).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(255, 224, 152, ${(ray.alpha * 0.45 * breathe).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255, 220, 140, 0)');
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.lineTo(originX + Math.cos(a1) * len, originY + Math.sin(a1) * len);
      ctx.lineTo(originX + Math.cos(a2) * len, originY + Math.sin(a2) * len);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSummerParticle(p, dark) {
    const glowWave = Math.pow(0.5 + 0.5 * Math.sin(p.pulse), 2);
    if (dark) {
      // Night firefly
      const r = p.size * (2.5 + glowWave * 1.6);
      const g = ctx.createRadialGradient(p.x, p.y, 0.4, p.x, p.y, r);
      const alpha = (0.2 + 0.75 * glowWave) * (0.65 + p.depth * 0.35);
      g.addColorStop(0, `rgba(248, 255, 184, ${alpha.toFixed(3)})`);
      g.addColorStop(0.35, `rgba(178, 246, 118, ${(alpha * 0.62).toFixed(3)})`);
      g.addColorStop(1, 'rgba(102, 216, 134, 0)');
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
      return;
    }
    // Day sun-dapple / sea-glint sparkle
    const onBody = surfaceFactor(p.y);
    const alpha = (0.28 + 0.52 * glowWave) * (onBody > 0.5 ? 0.85 : 0.95);
    const r = p.size * (1.5 + glowWave * 0.8);
    ctx.save();
    ctx.translate(p.x, p.y);
    const color = onBody > 0.5
      ? (p.hue ? `rgba(68, 154, 216, ${alpha.toFixed(3)})` : `rgba(228, 162, 44, ${alpha.toFixed(3)})`)
      : (p.hue ? `rgba(170, 232, 255, ${alpha.toFixed(3)})` : `rgba(255, 235, 166, ${alpha.toFixed(3)})`);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.35);
    ctx.quadraticCurveTo(0, 0, r * 1.35, 0);
    ctx.quadraticCurveTo(0, 0, 0, r * 1.35);
    ctx.quadraticCurveTo(0, 0, -r * 1.35, 0);
    ctx.quadraticCurveTo(0, 0, 0, -r * 1.35);
    ctx.fill();
    ctx.restore();
  }

  function drawAutumnLeaf(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle + Math.sin(p.sway) * 0.35);
    ctx.scale(1, 0.42 + 0.58 * Math.abs(Math.cos(p.flip)));
    const s = p.size;
    ctx.globalAlpha *= 0.72 + p.depth * 0.25;

    if (p.kind === 'ginkgo') {
      const golds = ['#f3be36', '#e3a21e', '#f5cb52'];
      ctx.fillStyle = golds[p.tint];
      ctx.strokeStyle = golds[p.tint];
      ctx.beginPath();
      ctx.moveTo(0, s * 0.72);
      ctx.quadraticCurveTo(-s * 0.85, s * 0.1, -s * 0.96, -s * 0.46);
      ctx.quadraticCurveTo(-s * 0.52, -s * 0.92, -s * 0.1, -s * 0.58);
      ctx.lineTo(0, -s * 0.32);
      ctx.lineTo(s * 0.1, -s * 0.58);
      ctx.quadraticCurveTo(s * 0.52, -s * 0.92, s * 0.96, -s * 0.46);
      ctx.quadraticCurveTo(s * 0.85, s * 0.1, 0, s * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.7);
      ctx.quadraticCurveTo(s * 0.08, s * 0.98, s * 0.2, s * 1.15);
      ctx.stroke();
    } else {
      const reds = ['#de5239', '#ea7338', '#c93e34'];
      ctx.fillStyle = reds[p.tint];
      ctx.strokeStyle = reds[p.tint];
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.22, -s * 0.38);
      ctx.lineTo(s * 0.88, -s * 0.52);
      ctx.lineTo(s * 0.42, -s * 0.04);
      ctx.lineTo(s * 0.82, s * 0.42);
      ctx.lineTo(s * 0.2, s * 0.34);
      ctx.lineTo(0, s * 0.62);
      ctx.lineTo(-s * 0.2, s * 0.34);
      ctx.lineTo(-s * 0.82, s * 0.42);
      ctx.lineTo(-s * 0.42, -s * 0.04);
      ctx.lineTo(-s * 0.88, -s * 0.52);
      ctx.lineTo(-s * 0.22, -s * 0.38);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.56);
      ctx.lineTo(0, s * 1.05);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSnowflake(p, dark) {
    const onBody = !dark ? surfaceFactor(p.y) : 0;
    const rCol = Math.round(244 - onBody * 134);
    const gCol = Math.round(250 - onBody * 92);
    const bCol = Math.round(255 - onBody * 47);
    const alpha = (0.45 + p.depth * 0.48) * (onBody > 0 ? 0.86 : 1);

    if (p.crystal) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.strokeStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.15;
      ctx.lineCap = 'round';
      const s = p.size;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(0, s);
        ctx.moveTo(-s * 0.34, -s * 0.56);
        ctx.lineTo(0, -s * 0.34);
        ctx.lineTo(s * 0.34, -s * 0.56);
        ctx.moveTo(-s * 0.34, s * 0.56);
        ctx.lineTo(0, s * 0.34);
        ctx.lineTo(s * 0.34, s * 0.56);
        ctx.stroke();
        ctx.rotate(Math.PI / 3);
      }
      ctx.restore();
      return;
    }

    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
    g.addColorStop(0, `rgba(${rCol}, ${gCol}, ${bCol}, ${alpha.toFixed(3)})`);
    g.addColorStop(0.6, `rgba(${rCol}, ${gCol}, ${bCol}, ${(alpha * 0.58).toFixed(3)})`);
    g.addColorStop(1, `rgba(${rCol}, ${gCol}, ${bCol}, 0)`);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
  }

  function shouldAnimate() {
    if (activeSeason() === 'off' || reducedQuery.matches || sky?.paused || document.hidden) return false;
    if (bannerBottom > 2 || sideWidth >= 24) return true;
    return false;
  }

  function tick(now) {
    rafId = 0;
    if (!shouldAnimate()) {
      margins.clearRect(0, 0, canvas.width, canvas.height);
      if (harbor) harbor.clearRect(0, 0, weather.width, weather.height);
      return;
    }
    if (lastTime && now - lastTime < (width < 620 ? 49 : 32)) {
      rafId = window.requestAnimationFrame(tick);
      return;
    }
    const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
    lastTime = now;

    const s = activeSeason();
    const dark = isDarkTheme();
    const inHarbor = onStage();
    const bannerVisible = bannerBottom > 2 && (!sky || sky.motion === 'running');
    const sidesVisible = sideWidth >= 24 && bannerBottom < height;
    const night = summerNight();
    // One animation loop, separate surfaces to keep the season behind the UI.
    const target = inHarbor ? harbor : margins;
    const hideMargins = inHarbor && !sidesVisible;
    if (canvas.hidden !== hideMargins) canvas.hidden = hideMargins;
    if (!canvas.hidden) {
      margins.setTransform(dpr, 0, 0, dpr, 0, 0);
      margins.clearRect(0, 0, width, height);
    }
    if (inHarbor && bannerVisible) {
      harbor.setTransform(dpr, 0, 0, dpr, 0, 0);
      harbor.clearRect(0, 0, width, stageHeight);
    }
    if (s === 'summer' && !night && bannerVisible) {
      ctx = target;
      drawSunbeams(now);
    }
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const main = p.lane === 'banner';
      if (main ? !bannerVisible : !sidesVisible) continue;
      ctx = main ? target : margins;

      if (s === 'summer') {
        p.wander += p.wanderSpeed * dt;
        p.pulse += p.pulseSpeed * dt;
        p.x += (p.vx + Math.cos(p.wander) * 16) * dt;
        p.y += (p.vy + Math.sin(p.wander * 0.8) * 10) * dt;
      } else {
        p.sway += p.swaySpeed * dt;
        p.angle += p.spin * dt;
        if (p.flipSpeed) p.flip += p.flipSpeed * dt;
        const breeze = Math.sin(p.sway) * (s === 'winter' ? 14 : 22);
        p.x += (p.vx + breeze) * dt;
        p.y += p.vy * dt;
      }

      const maxY = p.lane === 'banner' ? bannerLimit() + 24 : height + 24;
      if (p.lane === 'side') {
        // Respawn once hidden well behind #board (z-index: 3 covers #mythra-season z-index: 2)
        if (p.y > bannerBottom + 24 && p.x > boardLeft + 26 && p.x < boardRight - 26) {
          p.x = pickSideX(8);
          p.y = s === 'summer' ? height + rand(4, 18) : Math.max(-18, bannerBottom - 12);
        }
        if (p.y > maxY || p.y < -36 || p.x < -24 || p.x > width + 24) {
          particles[i] = createParticle(s, 'side', false);
          if (bannerBottom > 0) particles[i].y = s === 'summer' ? rand(bannerBottom, height) : rand(-24, Math.min(height * 0.35, bannerBottom + 20));
          else if (s === 'summer') particles[i].y = height + rand(4, 22);
          continue;
        }
      } else {
        if (p.y > maxY || p.y < -40 || p.x < -40 || p.x > width + 40) {
          particles[i] = createParticle(s, 'banner', false);
          if (s === 'summer') particles[i].y = rand(8, Math.max(24, bannerLimit()));
          continue;
        }
      }

      if (!main && p.y < bannerBottom) continue;
      if (main && inHarbor) {
        const dx = Math.abs(p.x - width / 2);
        const dy = Math.abs(p.y / stageHeight - 0.7);
        const fade = Math.max(dx / Math.min(235, width * 0.49), dy / 0.105);
        ctx.globalAlpha = Math.min(1, Math.max(0, (fade - 0.60) * 2.5));
        if (sky.holiday !== 'none') ctx.globalAlpha *= 0.78;
        if (s === 'summer' && night && p.y < stageHeight * 0.4)
          ctx.globalAlpha *= Math.max(0.08, p.y / (stageHeight * 0.4));
      } else if (!main) ctx.globalAlpha = 0.65;
      if (s === 'spring') drawSakura(p, main && sky ? night : dark);
      else if (s === 'summer') drawSummerParticle(p, main ? night : dark);
      else if (s === 'autumn') drawAutumnLeaf(p);
      else if (s === 'winter') drawSnowflake(p, dark);
      ctx.globalAlpha = 1;
    }

    rafId = window.requestAnimationFrame(tick);
  }

  function syncLoop() {
    updateBounds();
    if (shouldAnimate()) {
      if (!rafId) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    } else {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      margins.clearRect(0, 0, canvas.width, canvas.height);
      if (harbor) harbor.clearRect(0, 0, weather.width, weather.height);
      canvas.hidden = true;
    }
  }

  // Navbar switcher & subtle toast feedback
  const btn = document.querySelector('#season-toggle-btn .season-btn');
  const iconEl = btn && btn.querySelector('.season-icon');
  const textEl = btn && btn.querySelector('.season-text');
  let toastEl = null;

  function seasonSubtitle(s) {
    if (s === 'summer') return summerNight() ? META.summer.detailDark : META.summer.detailLight;
    return META[s].detail;
  }

  function updateButtonUI() {
    if (!btn) return;
    const s = activeSeason();
    if (stage) stage.dataset.season = s;
    if (selector) selector.value = pref;
    const info = META[s];
    const autoNote = pref === 'auto' ? '（自动）' : '';
    const fullLabel = s === 'off'
      ? '季节特效：已关闭（点击开启）'
      : '季节特效：' + info.name + ' · ' + seasonSubtitle(s) + autoNote + '（点击切换）';
    iconEl.innerHTML = info.svg;
    textEl.textContent = s === 'off' ? '季节 · 关' : '季节 · ' + info.name;
    btn.setAttribute('aria-label', fullLabel);
    btn.setAttribute('title', fullLabel);
    btn.dataset.season = s;
  }

  function showToast() {
    if (!btn) return;
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'season-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.append(toastEl);
    }
    const s = activeSeason();
    const autoNote = pref === 'auto' ? ' · 跟随季节' : '';
    toastEl.textContent = s === 'off'
      ? '季节特效已关闭'
      : META[s].name + ' · ' + seasonSubtitle(s) + autoNote;
    toastEl.classList.add('is-open');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-open'), 1550);
  }

  function cycleSeason() {
    const startIdx = ORDER.indexOf(autoSeason);
    const cycle = [
      ORDER[(startIdx + 1) % 4],
      ORDER[(startIdx + 2) % 4],
      ORDER[(startIdx + 3) % 4],
      'off',
      'auto'
    ];
    const curIdx = pref === 'auto' ? -1 : cycle.indexOf(pref);
    selectSeason(cycle[(curIdx + 1) % cycle.length]);
    showToast();
  }

  function selectSeason(value) {
    pref = value;
    setSavedPref(pref);
    updateButtonUI();
    rebuildParticles();
    syncLoop();
  }

  if (btn) btn.addEventListener('click', cycleSeason);
  selector?.addEventListener('change', () => selectSeason(selector.value));
  document.getElementById('harbor-reset')?.addEventListener('click', () => {
    if (pref !== 'off') selectSeason('auto');
  });

  function syncSeason(nextSky) {
    const previous = sky;
    const oldSeason = activeSeason();
    sky = nextSky;
    autoSeason = detectTokyoSeason();
    updateButtonUI();
    if (oldSeason !== activeSeason() || previous?.holiday !== sky?.holiday) rebuildParticles();
    syncLoop();
  }
  if (stage) {
    window.addEventListener('yutsing:sky', e => syncSeason(e.detail));
  } else {
    // On long-lived article tabs recheck the month at Tokyo midnight.
    function checkTomorrow() {
      setTimeout(() => {
        syncSeason(null);
        checkTomorrow();
      }, 86400000 - ((Date.now() + 32400000) % 86400000) + 100);
    }
    checkTomorrow();
  }

  window.addEventListener('resize', () => {
    measureLayout();
    rebuildParticles();
    syncLoop();
  }, { passive: true });

  window.addEventListener('scroll', syncLoop, { passive: true });
  document.addEventListener('visibilitychange', syncLoop);
  reducedQuery.addEventListener('change', () => {
    rebuildParticles();
    syncLoop();
  });
  darkQuery.addEventListener('change', () => {
    updateButtonUI();
    syncLoop();
  });
  new MutationObserver(() => {
    updateButtonUI();
    syncLoop();
  }).observe(root, { attributes: true, attributeFilter: ['data-user-color-scheme'] });

  measureLayout();
  updateButtonUI();
  rebuildParticles();
  syncLoop();
})();
