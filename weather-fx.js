(() => {
  'use strict';

  const bgCanvas = document.getElementById('ambientBgCanvas');
  const fxCanvas = document.getElementById('weatherCanvas');
  if (!fxCanvas) return;
  const fxCtx = fxCanvas.getContext('2d');
  const bgCtx = bgCanvas ? bgCanvas.getContext('2d') : null;
  if (!fxCtx) return;

  // 五种莫兰迪日间淡彩天象
  const MODES = [
    { id: 'snow', icon: '❄️', label: '瑞雪' },
    { id: 'blizzard', icon: '🌨️', label: '大雪' },
    { id: 'rain', icon: '🌦️', label: '细雨' },
    { id: 'sun', icon: '🌤️', label: '暖晴' },
    { id: 'off', icon: '🍵', label: '静谧' }
  ];

  // 莫兰迪宋韵淡彩色谱（奶杏燕麦 / 汝窑雾青 / 烟雨豆绿 / 柔杏藕粉）—— 明亮柔和不刺眼
  const SKY_PALETTES = {
    snow: ['#F7F4EE', '#EFECE4', '#E5ECE9', '#DAE4E1'],
    blizzard: ['#F2F5F6', '#E8EEF0', '#DCE5E8', '#CFDCE0'],
    rain: ['#F0F3EF', '#E6ECE6', '#DAE4DC', '#CDDACE'],
    sun: ['#FAF5EE', '#F5ECE0', '#EFE0CF', '#E8D4BE'],
    off: ['#F7F4EE', '#F0ECE4', '#E9E4DA', '#E2DDD2']
  };

  const SHICHEN_GLYPHS = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  let currentMode = 'snow';
  let manualOverride = false;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = null;
  let lastFrameTime = 0;
  let clock = 0;

  // 背景淡彩元素：流云、暖色浮光花瓣/微尘
  let clouds = [];
  let floatingPetals = [];

  // 前景瑞雪/细雨与点击按钮互动微粒
  let ambientParticles = [];
  const burstParticles = [];
  let perchedSnow = [];
  let trackedButtons = [];
  let compassAnchor = null;
  let lastRectRefresh = 0;

  const iconEl = document.getElementById('weatherFxIcon');
  const labelEl = document.getElementById('weatherFxLabel');

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function buildMorandiEntities() {
    clouds = [];
    const cloudCount = 5;
    for (let i = 0; i < cloudCount; i += 1) {
      clouds.push({
        x: (width / cloudCount) * i + rand(-60, 60),
        y: rand(height * 0.1, height * 0.36),
        w: rand(240, 420),
        h: rand(34, 60),
        speed: rand(0.12, 0.26),
        alpha: rand(0.38, 0.62)
      });
    }

    floatingPetals = [];
    const pCount = reducedMotionQuery.matches ? 5 : (width < 720 ? 9 : 16);
    for (let i = 0; i < pCount; i += 1) {
      floatingPetals.push(createFloatingMote(true));
    }
  }

  function createFloatingMote(randomY = false) {
    const warm = Math.random() < 0.58;
    return {
      x: rand(width * 0.06, width * 0.94),
      y: randomY ? rand(height * 0.2, height * 0.9) : rand(height * 0.85, height + 20),
      vx: rand(-0.15, 0.18),
      vy: -rand(0.15, 0.36),
      r: rand(2.0, 4.2),
      phase: rand(0, Math.PI * 2),
      alpha: rand(0.22, 0.48),
      warm
    };
  }

  function resizeCanvases() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;

    fxCanvas.width = Math.floor(width * dpr);
    fxCanvas.height = Math.floor(height * dpr);
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (bgCanvas && bgCtx) {
      bgCanvas.width = Math.floor(width * dpr);
      bgCanvas.height = Math.floor(height * dpr);
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    buildMorandiEntities();
    refreshTrackedButtons(true);
  }

  function refreshTrackedButtons(clearIfMoved = false) {
    lastRectRefresh = performance.now();
    const nodes = document.querySelectorAll('.core-battle-btn, .hok-primary-btn');
    const nextRects = [];
    for (let i = 0; i < nodes.length; i += 1) {
      const el = nodes[i];
      if (el.offsetParent === null) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 30 || r.height < 20) continue;
      if (r.bottom < 0 || r.top > height) continue;
      nextRects.push({
        el,
        left: r.left,
        right: r.right,
        top: r.top,
        bottom: r.bottom,
        width: r.width,
        height: r.height
      });
    }

    if (clearIfMoved && perchedSnow.length > 0) {
      shakeLooseOrphanedSnow(nextRects);
    }
    trackedButtons = nextRects;

    const stackEl = document.getElementById('previewStackStage');
    if (stackEl && stackEl.offsetParent !== null) {
      const sr = stackEl.getBoundingClientRect();
      if (sr.width > 80 && sr.height > 80) {
        compassAnchor = {
          cx: sr.left + sr.width * 0.5,
          cy: sr.top + sr.height * 0.5,
          r: Math.min(222, Math.max(sr.width, sr.height) * 0.62)
        };
      } else {
        compassAnchor = null;
      }
    } else {
      compassAnchor = null;
    }
  }

  function shakeLooseOrphanedSnow(validRects) {
    const remaining = [];
    for (let i = 0; i < perchedSnow.length; i += 1) {
      const p = perchedSnow[i];
      const match = validRects.find(
        (r) => r.el === p.el && Math.abs(r.top - p.anchorTop) < 6 && Math.abs(r.left - p.anchorLeft) < 12
      );
      if (match) remaining.push(p);
      else spawnLooseFlakeFromPerched(p, rand(-1.3, 1.3), rand(-1.9, -0.6));
    }
    perchedSnow = remaining;
  }

  function shakeOffButtonSnow(targetButton) {
    if (perchedSnow.length === 0) return;
    const remaining = [];
    for (let i = 0; i < perchedSnow.length; i += 1) {
      const p = perchedSnow[i];
      if (!targetButton || p.el === targetButton) {
        spawnLooseFlakeFromPerched(p, rand(-2.3, 2.3), rand(-3.1, -1.2));
      } else {
        remaining.push(p);
      }
    }
    perchedSnow = remaining;
  }

  function spawnLooseFlakeFromPerched(p, vx, vy) {
    if (burstParticles.length >= 160) return;
    burstParticles.push({
      kind: 'powder',
      x: p.x,
      y: p.y,
      vx,
      vy,
      gravity: 0.075,
      drag: 0.98,
      r: p.r,
      alpha: 0.9,
      life: 0,
      maxLife: rand(34, 52),
      rot: rand(0, Math.PI * 2),
      vRot: rand(-0.06, 0.06)
    });
  }

  function getTargetAmbientCount() {
    if (currentMode === 'off') return 0;
    const isMobile = width < 720;
    const reduceFactor = reducedMotionQuery.matches ? 0.45 : 1;
    let base = 52;
    if (currentMode === 'snow') base = isMobile ? 32 : 52;
    else if (currentMode === 'blizzard') base = isMobile ? 60 : 98;
    else if (currentMode === 'rain') base = isMobile ? 42 : 72;
    else if (currentMode === 'sun') base = isMobile ? 18 : 30;
    return Math.max(0, Math.round(base * reduceFactor));
  }

  function createAmbientParticle(randomY = false) {
    if (currentMode === 'rain') {
      const speed = rand(8.5, 13);
      return {
        type: 'rain',
        x: rand(-40, width + 80),
        y: randomY ? rand(-height, height) : rand(-90, -10),
        vx: rand(-1.3, -0.6),
        vy: speed,
        len: rand(12, 21),
        alpha: rand(0.24, 0.45)
      };
    }

    if (currentMode === 'sun') {
      return {
        type: 'sun',
        x: rand(0, width),
        y: randomY ? rand(0, height * 0.85) : rand(-20, height * 0.65),
        vx: rand(-0.18, 0.24),
        vy: rand(-0.22, 0.14),
        r: rand(2.4, 5.2),
        alpha: rand(0.22, 0.46),
        phase: rand(0, Math.PI * 2),
        phaseSpeed: rand(0.012, 0.026)
      };
    }

    const isBlizzard = currentMode === 'blizzard';
    const depth = Math.random();
    const isCrystal = Math.random() < 0.28;
    const r = isCrystal
      ? rand(2.9, 4.8)
      : rand(1.7, 3.6) * (0.68 + depth * 0.55);

    return {
      type: 'snow',
      isCrystal,
      x: rand(-30, width + 30),
      y: randomY ? rand(-height * 0.2, height) : rand(-45, -6),
      vx: isBlizzard ? rand(0.48, 1.4) : rand(-0.24, 0.38),
      vy: (isBlizzard ? rand(1.3, 2.55) : rand(0.55, 1.35)) * (0.7 + depth * 0.55),
      pushVx: 0,
      pushVy: 0,
      r,
      alpha: rand(0.54, 0.9),
      phase: rand(0, Math.PI * 2),
      swayAmp: rand(0.25, 0.7),
      swaySpeed: rand(0.012, 0.026),
      rot: rand(0, Math.PI * 2),
      vRot: rand(-0.018, 0.018)
    };
  }

  function rebuildAmbientParticles() {
    const count = getTargetAmbientCount();
    ambientParticles = [];
    for (let i = 0; i < count; i += 1) {
      ambientParticles.push(createAmbientParticle(true));
    }
    if (currentMode !== 'snow' && currentMode !== 'blizzard') {
      shakeOffButtonSnow(null);
    }
    ensureLoopRunning();
  }

  function applyBodyWeatherAttr() {
    if (currentMode === 'off') {
      delete document.body.dataset.weather;
    } else {
      document.body.dataset.weather = currentMode;
    }
    const found = MODES.find((m) => m.id === currentMode) || MODES[0];
    if (iconEl) iconEl.textContent = found.icon;
    if (labelEl) labelEl.textContent = found.label;
  }

  function setMode(nextMode, isManual = false) {
    if (!MODES.some((m) => m.id === nextMode)) return;
    if (isManual) manualOverride = true;
    currentMode = nextMode;
    applyBodyWeatherAttr();
    rebuildAmbientParticles();
  }

  function cycleMode() {
    const idx = MODES.findIndex((m) => m.id === currentMode);
    const next = MODES[(idx + 1) % MODES.length];
    setMode(next.id, true);
  }

  function syncFromVibes(weatherIds) {
    if (!Array.isArray(weatherIds)) return;
    if (weatherIds.length === 0) {
      if (!manualOverride) setMode('snow', false);
      return;
    }
    manualOverride = false;
    if (weatherIds.includes('snowy')) {
      if (weatherIds.includes('freezing') || weatherIds.includes('breezy')) {
        setMode('blizzard', false);
      } else {
        setMode('snow', false);
      }
    } else if (weatherIds.includes('freezing')) {
      setMode('snow', false);
    } else if (weatherIds.includes('downpour') || weatherIds.includes('drizzle')) {
      setMode('rain', false);
    } else if (weatherIds.includes('sunny')) {
      setMode('sun', false);
    }
  }

  // =====================================================
  // 莫兰迪日间宋韵淡彩山水长卷：
  // 奶杏雾青宣纸底 + 柔杏暖日/玉轮 + 羊脂流云 + 亚麻棕灰十二时辰星晷 + 汝窑雾青三叠远山与飞檐古亭
  // =====================================================
  function drawMorandiPanorama(dt) {
    if (!bgCtx) return;
    const ctx = bgCtx;
    const palette = SKY_PALETTES[currentMode] || SKY_PALETTES.snow;

    // 1. 奶杏宣纸至汝窑雾青柔和渐变
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    skyGrad.addColorStop(0, palette[0]);
    skyGrad.addColorStop(0.42, palette[1]);
    skyGrad.addColorStop(0.78, palette[2]);
    skyGrad.addColorStop(1, palette[3]);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. 柔杏暖日 / 温润玉盘
    const sunX = width > 900 ? width * 0.73 : width * 0.78;
    const sunY = height * 0.19;
    const sunR = Math.min(width, height) * 0.058;
    const sunGlow = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, sunR * 3.8);
    sunGlow.addColorStop(0, 'rgba(235, 194, 162, 0.38)');
    sunGlow.addColorStop(0.5, 'rgba(235, 194, 162, 0.12)');
    sunGlow.addColorStop(1, 'rgba(235, 194, 162, 0)');
    ctx.fillStyle = sunGlow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR * 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(sunX, sunY, Math.max(22, sunR), 0, Math.PI * 2);
    ctx.fillStyle = currentMode === 'sun' ? 'rgba(234, 178, 138, 0.55)' : 'rgba(255, 250, 242, 0.82)';
    ctx.fill();

    // 3. 羊脂白轻柔流云
    for (let i = 0; i < clouds.length; i += 1) {
      const cl = clouds[i];
      cl.x += cl.speed * dt;
      if (cl.x - cl.w > width) cl.x = -cl.w;
      const cGrad = ctx.createRadialGradient(cl.x, cl.y, 4, cl.x, cl.y, cl.w * 0.55);
      cGrad.addColorStop(0, `rgba(255, 254, 250, ${cl.alpha.toFixed(3)})`);
      cGrad.addColorStop(1, 'rgba(255, 254, 250, 0)');
      ctx.save();
      ctx.translate(cl.x, cl.y);
      ctx.scale(1, cl.h / (cl.w * 0.5));
      ctx.beginPath();
      ctx.arc(0, 0, cl.w * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = cGrad;
      ctx.fill();
      ctx.restore();
    }

    // 4. 莫兰迪暖棕灰十二时辰几何罗盘（在首页时精准托住中央美食卡片叠层）
    if (compassAnchor) {
      drawMorandiSundial(ctx, compassAnchor.cx, compassAnchor.cy, compassAnchor.r);
    } else {
      drawMorandiSundial(ctx, width * 0.5, height * 0.47, Math.min(width, height) * 0.24);
    }

    // 5. 飘浮的莫兰迪烟粉/豆青微光花瓣点
    for (let i = 0; i < floatingPetals.length; i += 1) {
      const fp = floatingPetals[i];
      fp.phase += 0.02 * dt;
      fp.x += (fp.vx + Math.sin(fp.phase) * 0.16) * dt;
      fp.y += fp.vy * dt;
      if (fp.y < height * 0.12) {
        Object.assign(fp, createFloatingMote(false));
      }
      ctx.beginPath();
      ctx.arc(fp.x, fp.y, fp.r, 0, Math.PI * 2);
      ctx.fillStyle = fp.warm
        ? `rgba(206, 138, 120, ${fp.alpha.toFixed(3)})`
        : `rgba(122, 158, 150, ${fp.alpha.toFixed(3)})`;
      ctx.fill();
    }

    // 6. 莫兰迪汝窑豆青/雾灰蓝三叠淡彩远山 + 乳白山岚云雾
    drawMountainLayer(ctx, height * 0.77, 42, 0.0028, 0.8, 'rgba(196, 211, 207, 0.58)');
    drawValleyMist(ctx, height * 0.81, 52, 'rgba(252, 250, 245, 0.52)');
    drawMountainLayer(ctx, height * 0.85, 28, 0.0042, 2.3, 'rgba(175, 194, 189, 0.72)');
    drawMountainLayer(ctx, height * 0.92, 18, 0.0056, 4.1, 'rgba(154, 175, 170, 0.82)');

    // 右侧莫兰迪灰青飞檐古亭淡影与暖柿红小灯笼
    drawMorandiPavilion(ctx, width * 0.83, height * 0.905);
  }

  function drawMorandiSundial(ctx, cx, cy, customR) {
    const baseR = customR || Math.min(width, height) * 0.24;
    if (baseR < 75) return;

    ctx.save();
    const aura = ctx.createRadialGradient(cx, cy, 8, cx, cy, baseR * 1.32);
    aura.addColorStop(0, 'rgba(255, 252, 246, 0.52)');
    aura.addColorStop(0.6, 'rgba(218, 200, 180, 0.14)');
    aura.addColorStop(1, 'rgba(255, 252, 246, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, baseR * 1.32, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(cx, cy);

    ctx.save();
    ctx.rotate(clock * 0.024);
    ctx.strokeStyle = 'rgba(166, 150, 132, 0.19)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, baseR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([3, 8]);
    ctx.strokeStyle = 'rgba(166, 150, 132, 0.15)';
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 0.9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = '10.5px "Songti SC", "STSong", "Noto Serif SC", serif';
    ctx.fillStyle = 'rgba(148, 134, 118, 0.32)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 12; i += 1) {
      const ang = (i * Math.PI) / 6;
      const tx = Math.cos(ang) * (baseR * 0.95);
      const ty = Math.sin(ang) * (baseR * 0.95);
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(ang + Math.PI / 2);
      ctx.fillText(SHICHEN_GLYPHS[i], 0, 0);
      ctx.restore();
    }
    ctx.restore();

    ctx.save();
    ctx.rotate(-clock * 0.022);
    const innerR = baseR * 0.68;
    ctx.strokeStyle = 'rgba(120, 152, 145, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, innerR, 0, Math.PI * 2);
    ctx.stroke();

    const sq = innerR * 0.7;
    ctx.strokeStyle = 'rgba(162, 148, 132, 0.17)';
    ctx.strokeRect(-sq, -sq, sq * 2, sq * 2);
    ctx.restore();

    ctx.restore();
  }

  function drawValleyMist(ctx, yCenter, bandH, colorStr) {
    const g = ctx.createLinearGradient(0, yCenter - bandH, 0, yCenter + bandH);
    g.addColorStop(0, 'rgba(255, 255, 255, 0)');
    g.addColorStop(0.5, colorStr);
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, yCenter - bandH, width, bandH * 2);
  }

  function drawMorandiPavilion(ctx, px, py) {
    if (width < 680) return;
    ctx.save();
    ctx.translate(px, py);
    ctx.fillStyle = 'rgba(124, 146, 141, 0.85)';

    ctx.fillRect(-28, 0, 56, 8);
    ctx.fillRect(-18, -26, 3.2, 26);
    ctx.fillRect(14.8, -26, 3.2, 26);

    ctx.beginPath();
    ctx.moveTo(0, -48);
    ctx.quadraticCurveTo(18, -34, 38, -28);
    ctx.quadraticCurveTo(26, -23, -38, -28);
    ctx.quadraticCurveTo(-18, -34, 0, -48);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, -49, 2.4, 0, Math.PI * 2);
    ctx.fill();

    // 莫兰迪暖柿红檐下小灯笼
    const lanternX = 25;
    const lanternY = -23;
    const lg = ctx.createRadialGradient(lanternX, lanternY, 0, lanternX, lanternY, 11);
    lg.addColorStop(0, 'rgba(214, 128, 108, 0.72)');
    lg.addColorStop(1, 'rgba(214, 128, 108, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lanternX, lanternY, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#C87866';
    ctx.beginPath();
    ctx.arc(lanternX, lanternY, 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawMountainLayer(ctx, baseY, amp, freq, seed, fillStyle) {
    ctx.beginPath();
    ctx.moveTo(0, height);
    const step = 26;
    for (let x = 0; x <= width + step; x += step) {
      const y =
        baseY +
        Math.sin(x * freq + seed) * amp * 0.65 +
        Math.cos(x * freq * 2.1 + seed * 1.4) * amp * 0.35;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }

  // =====================================================
  // 前景莫兰迪雾蓝雪晶与点击按钮互动微粒（在浅色奶杏背景上清晰温润）
  // =====================================================
  function drawSnowCrystal(x, y, r, rot, strokeStyle, lineWidth) {
    fxCtx.save();
    fxCtx.translate(x, y);
    fxCtx.rotate(rot);
    fxCtx.strokeStyle = strokeStyle;
    fxCtx.lineWidth = lineWidth;
    fxCtx.lineCap = 'round';
    fxCtx.beginPath();
    for (let i = 0; i < 3; i += 1) {
      const angle = (i * Math.PI) / 3;
      const dx = Math.cos(angle) * r;
      const dy = Math.sin(angle) * r;
      fxCtx.moveTo(-dx, -dy);
      fxCtx.lineTo(dx, dy);

      if (r >= 3.1) {
        const bx1 = Math.cos(angle) * (r * 0.55);
        const by1 = Math.sin(angle) * (r * 0.55);
        const sideA = angle + Math.PI / 4;
        const sideB = angle - Math.PI / 4;
        const bl = r * 0.34;
        fxCtx.moveTo(bx1, by1);
        fxCtx.lineTo(bx1 + Math.cos(sideA) * bl, by1 + Math.sin(sideA) * bl);
        fxCtx.moveTo(bx1, by1);
        fxCtx.lineTo(bx1 + Math.cos(sideB) * bl, by1 + Math.sin(sideB) * bl);

        fxCtx.moveTo(-bx1, -by1);
        fxCtx.lineTo(-bx1 - Math.cos(sideA) * bl, -by1 - Math.sin(sideA) * bl);
        fxCtx.moveTo(-bx1, -by1);
        fxCtx.lineTo(-bx1 - Math.cos(sideB) * bl, -by1 - Math.sin(sideB) * bl);
      }
    }
    fxCtx.stroke();
    fxCtx.restore();
  }

  function drawSoftSnowDot(x, y, r, alpha) {
    // 外圈莫兰迪雾霾灰蓝柔影 + 内核亮雪白，在浅色奶杏底上既清透又有立体感
    fxCtx.beginPath();
    fxCtx.arc(x, y, r + 0.85, 0, Math.PI * 2);
    fxCtx.fillStyle = `rgba(134, 158, 172, ${(alpha * 0.44).toFixed(3)})`;
    fxCtx.fill();

    fxCtx.beginPath();
    fxCtx.arc(x - r * 0.12, y - r * 0.12, Math.max(1.0, r * 0.8), 0, Math.PI * 2);
    fxCtx.fillStyle = `rgba(255, 255, 255, ${(alpha * 0.96).toFixed(3)})`;
    fxCtx.fill();
  }

  function triggerButtonInteraction(buttonEl, clientX, clientY) {
    const rect = buttonEl.getBoundingClientRect();
    const originX = clientX > 0 ? clientX : rect.left + rect.width * 0.5;
    const originY = clientY > 0 ? clientY : rect.top + rect.height * 0.45;

    shakeOffButtonSnow(buttonEl);

    const puffRadius = 165;
    for (let i = 0; i < ambientParticles.length; i += 1) {
      const p = ambientParticles[i];
      if (p.type !== 'snow') continue;
      const dx = p.x - originX;
      const dy = p.y - originY;
      const dist = Math.hypot(dx, dy);
      if (dist > 0 && dist < puffRadius) {
        const force = (1 - dist / puffRadius) * 2.8;
        p.pushVx += (dx / dist) * force;
        p.pushVy += (dy / dist) * force - 0.7;
      }
    }

    if (currentMode === 'off' || burstParticles.length > 145) return;

    const isCoreBtn = buttonEl.classList.contains('core-battle-btn');
    const count = reducedMotionQuery.matches ? 7 : (isCoreBtn ? 18 : 13);

    for (let i = 0; i < count; i += 1) {
      const fromRim = i % 3 === 0 && rect.width > 40;
      const spawnX = fromRim
        ? rand(rect.left + 12, rect.right - 12)
        : originX + rand(-10, 10);
      const spawnY = fromRim
        ? rect.top + rand(-2, 4)
        : originY + rand(-6, 6);

      const angle = rand(-Math.PI * 0.94, -Math.PI * 0.06);
      const speed = rand(1.4, isCoreBtn ? 4.2 : 3.4);
      let kind = i % 3 === 0 ? 'coralspark' : (i % 2 === 0 ? 'crystal' : 'powder');
      if (currentMode === 'rain') kind = 'raindrop';
      else if (currentMode === 'sun') kind = 'coralspark';

      burstParticles.push({
        kind,
        x: spawnX,
        y: spawnY,
        vx: Math.cos(angle) * speed + rand(-0.5, 0.5),
        vy: Math.sin(angle) * speed - rand(0.4, 1.1),
        gravity: kind === 'coralspark' ? 0.048 : 0.078,
        drag: 0.972,
        r: kind === 'crystal' ? rand(3.2, 5.2) : rand(1.9, 3.3),
        alpha: rand(0.76, 0.96),
        life: 0,
        maxLife: rand(28, 46),
        rot: rand(0, Math.PI * 2),
        vRot: rand(-0.09, 0.09)
      });
    }

    ensureLoopRunning();
  }

  function tryPerchSnowflake(flake) {
    if (perchedSnow.length >= 30 || trackedButtons.length === 0) return false;
    for (let i = 0; i < trackedButtons.length; i += 1) {
      const b = trackedButtons[i];
      const inset = Math.min(18, b.width * 0.12);
      if (
        flake.x >= b.left + inset &&
        flake.x <= b.right - inset &&
        flake.y >= b.top - 2.5 &&
        flake.y <= b.top + 3.5
      ) {
        if (Math.random() < 0.36) {
          perchedSnow.push({
            el: b.el,
            anchorTop: b.top,
            anchorLeft: b.left,
            x: flake.x,
            y: b.top + rand(-0.6, 0.9),
            r: rand(1.9, 3.1),
            age: 0,
            maxAge: rand(380, 640)
          });
          return true;
        }
      }
    }
    return false;
  }

  function updateAndDraw(now) {
    rafId = null;
    if (document.hidden) return;

    const dt = lastFrameTime ? Math.min((now - lastFrameTime) / 16.667, 2.5) : 1;
    lastFrameTime = now;
    clock += 0.015 * dt;

    if (now - lastRectRefresh > 480) {
      refreshTrackedButtons(true);
    }

    drawMorandiPanorama(dt);

    fxCtx.clearRect(0, 0, width, height);
    const globalBreeze = Math.sin(clock) * (currentMode === 'blizzard' ? 0.52 : 0.2);

    for (let i = 0; i < ambientParticles.length; i += 1) {
      const p = ambientParticles[i];

      if (p.type === 'snow') {
        p.phase += p.swaySpeed * dt;
        p.rot += p.vRot * dt;
        p.pushVx *= Math.pow(0.93, dt);
        p.pushVy *= Math.pow(0.93, dt);

        const sway = Math.sin(p.phase) * p.swayAmp;
        p.x += (p.vx + sway + globalBreeze + p.pushVx) * dt;
        p.y += (p.vy + p.pushVy) * dt;

        if (p.vy + p.pushVy > 0.2 && tryPerchSnowflake(p)) {
          Object.assign(p, createAmbientParticle(false));
          continue;
        }

        if (p.y > height + 16 || p.x < -50 || p.x > width + 50) {
          Object.assign(p, createAmbientParticle(false));
          if (currentMode === 'blizzard' && Math.random() < 0.22) {
            p.x = -12;
            p.y = rand(0, height * 0.7);
          }
        }

        if (p.isCrystal) {
          drawSnowCrystal(
            p.x,
            p.y,
            p.r,
            p.rot,
            `rgba(120, 148, 164, ${(p.alpha * 0.78).toFixed(3)})`,
            1.1
          );
        } else {
          drawSoftSnowDot(p.x, p.y, p.r, p.alpha);
        }
      } else if (p.type === 'rain') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.y > height + 24 || p.x < -60) {
          Object.assign(p, createAmbientParticle(false));
          continue;
        }
        fxCtx.beginPath();
        fxCtx.moveTo(p.x, p.y);
        fxCtx.lineTo(p.x - p.vx * 1.4, p.y - p.len);
        fxCtx.strokeStyle = `rgba(126, 154, 162, ${p.alpha.toFixed(3)})`;
        fxCtx.lineWidth = 1.1;
        fxCtx.lineCap = 'round';
        fxCtx.stroke();
      } else if (p.type === 'sun') {
        p.phase += p.phaseSpeed * dt;
        p.x += (p.vx + Math.sin(p.phase) * 0.16) * dt;
        p.y += p.vy * dt;
        if (p.x < -20) p.x = width + 20;
        if (p.x > width + 20) p.x = -20;
        if (p.y < -20) p.y = height * 0.8;
        if (p.y > height * 0.88) p.y = -10;

        const pulse = 0.65 + 0.35 * Math.sin(p.phase);
        const a = p.alpha * pulse;
        const grad = fxCtx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.2);
        grad.addColorStop(0, `rgba(224, 162, 128, ${a.toFixed(3)})`);
        grad.addColorStop(1, 'rgba(224, 162, 128, 0)');
        fxCtx.beginPath();
        fxCtx.arc(p.x, p.y, p.r * 2.2, 0, Math.PI * 2);
        fxCtx.fillStyle = grad;
        fxCtx.fill();
      }
    }

    for (let i = perchedSnow.length - 1; i >= 0; i -= 1) {
      const s = perchedSnow[i];
      s.age += dt;
      if (s.age >= s.maxAge) {
        perchedSnow.splice(i, 1);
        continue;
      }
      const fade = s.age > s.maxAge * 0.75 ? 1 - (s.age - s.maxAge * 0.75) / (s.maxAge * 0.25) : 1;
      fxCtx.beginPath();
      fxCtx.ellipse(s.x, s.y, s.r * 1.25, s.r * 0.8, 0, 0, Math.PI * 2);
      fxCtx.fillStyle = `rgba(255, 255, 255, ${(0.95 * fade).toFixed(3)})`;
      fxCtx.fill();
      fxCtx.strokeStyle = `rgba(138, 162, 176, ${(0.45 * fade).toFixed(3)})`;
      fxCtx.lineWidth = 0.7;
      fxCtx.stroke();
    }

    for (let i = burstParticles.length - 1; i >= 0; i -= 1) {
      const b = burstParticles[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        burstParticles.splice(i, 1);
        continue;
      }

      b.vx *= Math.pow(b.drag, dt);
      b.vy = b.vy * Math.pow(b.drag, dt) + b.gravity * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += b.vRot * dt;

      const progress = b.life / b.maxLife;
      const alpha = b.alpha * (1 - progress * progress);

      if (b.kind === 'crystal') {
        drawSnowCrystal(
          b.x,
          b.y,
          b.r * (1 - progress * 0.2),
          b.rot,
          `rgba(108, 142, 162, ${alpha.toFixed(3)})`,
          1.2
        );
      } else if (b.kind === 'powder') {
        drawSoftSnowDot(b.x, b.y, b.r * (1 - progress * 0.25), alpha);
      } else if (b.kind === 'coralspark') {
        fxCtx.beginPath();
        fxCtx.arc(b.x, b.y, b.r * 0.9, 0, Math.PI * 2);
        fxCtx.fillStyle = `rgba(204, 130, 112, ${alpha.toFixed(3)})`;
        fxCtx.fill();
      } else if (b.kind === 'raindrop') {
        fxCtx.beginPath();
        fxCtx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        fxCtx.fillStyle = `rgba(122, 152, 164, ${alpha.toFixed(3)})`;
        fxCtx.fill();
      }
    }

    rafId = window.requestAnimationFrame(updateAndDraw);
  }

  function ensureLoopRunning() {
    if (rafId === null && !document.hidden) {
      lastFrameTime = 0;
      rafId = window.requestAnimationFrame(updateAndDraw);
    }
  }

  document.addEventListener(
    'click',
    (e) => {
      const btn = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!btn) return;
      if (btn.id === 'cycleWeatherFxBtn') {
        cycleMode();
      }
      triggerButtonInteraction(btn, e.clientX, e.clientY);
    },
    true
  );

  window.addEventListener('resize', resizeCanvases, { passive: true });
  window.addEventListener('load', () => refreshTrackedButtons(true), { once: true });
  window.addEventListener(
    'scroll',
    () => {
      refreshTrackedButtons(true);
    },
    { passive: true }
  );

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) ensureLoopRunning();
  });

  resizeCanvases();
  applyBodyWeatherAttr();
  rebuildAmbientParticles();
  ensureLoopRunning();

  window.WeatherFX = Object.freeze({
    syncFromVibes,
    cycleMode,
    notifyLayoutShift: () => refreshTrackedButtons(true),
    getMode: () => currentMode
  });
})();
