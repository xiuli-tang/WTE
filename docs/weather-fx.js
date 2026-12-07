(() => {
  'use strict';

  const bgCanvas = document.getElementById('ambientBgCanvas');
  const fxCanvas = document.getElementById('weatherCanvas');
  if (!fxCanvas) return;
  const fxCtx = fxCanvas.getContext('2d');
  const bgCtx = bgCanvas ? bgCanvas.getContext('2d') : null;
  if (!fxCtx) return;

  const MODES = [
    { id: 'snow', icon: '❄️', label: '极光微雪' },
    { id: 'blizzard', icon: '🌨️', label: '凛冬大雪' },
    { id: 'rain', icon: '🌦️', label: '烟雨夜灯' },
    { id: 'sun', icon: '🌅', label: '破晓云海' },
    { id: 'off', icon: '🌙', label: '静谧星穹' }
  ];

  const SKY_PALETTES = {
    snow: ['#060b18', '#0e1d38', '#183258', '#21426d'],
    blizzard: ['#08101f', '#142642', '#233f63', '#355980'],
    rain: ['#060f1a', '#0d2030', '#16344a', '#214960'],
    sun: ['#13142e', '#2f254a', '#703f46', '#c87d4f'],
    off: ['#060a16', '#0c162c', '#132444', '#192e54']
  };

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

  // 背景层元素：繁星、流星、远山暖灯、上升浮光萤火
  let stars = [];
  let lanterns = [];
  let fireflies = [];
  let shootingStar = null;
  let nextMeteorCountdown = 140;

  // 前景天气与点击互动粒子
  let ambientParticles = [];
  const burstParticles = [];
  let perchedSnow = [];
  let trackedButtons = [];
  let lastRectRefresh = 0;

  const btnEl = document.getElementById('cycleWeatherFxBtn');
  const iconEl = document.getElementById('weatherFxIcon');
  const labelEl = document.getElementById('weatherFxLabel');

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function buildBackdropEntities() {
    const starCount = width < 720 ? 55 : 95;
    stars = [];
    for (let i = 0; i < starCount; i += 1) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * (height * 0.68),
        r: rand(0.6, 1.9),
        baseAlpha: rand(0.25, 0.88),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.015, 0.045)
      });
    }

    // 远山山脚下的万家自习暖灯点位
    lanterns = [];
    const lanternCount = width < 720 ? 12 : 22;
    for (let i = 0; i < lanternCount; i += 1) {
      const nx = rand(0.06, 0.94);
      lanterns.push({
        nx,
        nyOffset: rand(8, 44),
        r: rand(1.4, 2.7),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.015, 0.035)
      });
    }

    // 缓慢上升的金色浮光灵粒子
    fireflies = [];
    const fireflyCount = reducedMotionQuery.matches ? 8 : (width < 720 ? 14 : 24);
    for (let i = 0; i < fireflyCount; i += 1) {
      fireflies.push(createFirefly(true));
    }
  }

  function createFirefly(randomY = false) {
    return {
      x: rand(width * 0.08, width * 0.92),
      y: randomY ? rand(height * 0.3, height * 0.96) : rand(height * 0.85, height + 10),
      vx: rand(-0.22, 0.22),
      vy: rand(-0.48, -0.18),
      r: rand(1.4, 3.0),
      alpha: rand(0.28, 0.72),
      phase: rand(0, Math.PI * 2),
      warm: Math.random() < 0.68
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

    buildBackdropEntities();
    refreshTrackedButtons(true);
  }

  function refreshTrackedButtons(clearIfMoved = false) {
    lastRectRefresh = performance.now();
    const nodes = document.querySelectorAll('.core-battle-btn, .btn-ink');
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
    let base = 56;
    if (currentMode === 'snow') base = isMobile ? 36 : 58;
    else if (currentMode === 'blizzard') base = isMobile ? 66 : 112;
    else if (currentMode === 'rain') base = isMobile ? 45 : 78;
    else if (currentMode === 'sun') base = isMobile ? 22 : 36;
    return Math.max(0, Math.round(base * reduceFactor));
  }

  function createAmbientParticle(randomY = false) {
    if (currentMode === 'rain') {
      const speed = rand(9, 14);
      return {
        type: 'rain',
        x: rand(-40, width + 80),
        y: randomY ? rand(-height, height) : rand(-90, -10),
        vx: rand(-1.5, -0.7),
        vy: speed,
        len: rand(12, 22),
        alpha: rand(0.24, 0.48)
      };
    }

    if (currentMode === 'sun') {
      return {
        type: 'sun',
        x: rand(0, width),
        y: randomY ? rand(0, height * 0.85) : rand(-20, height * 0.65),
        vx: rand(-0.2, 0.28),
        vy: rand(-0.25, 0.15),
        r: rand(2.2, 5.4),
        alpha: rand(0.24, 0.52),
        phase: rand(0, Math.PI * 2),
        phaseSpeed: rand(0.012, 0.028)
      };
    }

    const isBlizzard = currentMode === 'blizzard';
    const depth = Math.random();
    const isCrystal = Math.random() < 0.28;
    const r = isCrystal
      ? rand(2.8, 4.8)
      : rand(1.5, 3.6) * (0.68 + depth * 0.55);

    return {
      type: 'snow',
      isCrystal,
      x: rand(-30, width + 30),
      y: randomY ? rand(-height * 0.2, height) : rand(-45, -6),
      vx: isBlizzard ? rand(0.55, 1.55) : rand(-0.26, 0.42),
      vy: (isBlizzard ? rand(1.4, 2.8) : rand(0.6, 1.45)) * (0.7 + depth * 0.55),
      pushVx: 0,
      pushVy: 0,
      r,
      alpha: rand(0.52, 0.9),
      phase: rand(0, Math.PI * 2),
      swayAmp: rand(0.25, 0.72),
      swaySpeed: rand(0.012, 0.028),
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
  // 底层沉浸式全景动画绘制（星夜极光 + 中央旋转星盘 + 流星 + 远山万家暖灯 + 上升浮光）
  // =====================================================
  function drawImmersiveBackground(dt) {
    if (!bgCtx) return;
    const ctx = bgCtx;
    const palette = SKY_PALETTES[currentMode] || SKY_PALETTES.snow;

    // 1. 渐变天穹
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    skyGrad.addColorStop(0, palette[0]);
    skyGrad.addColorStop(0.38, palette[1]);
    skyGrad.addColorStop(0.75, palette[2]);
    skyGrad.addColorStop(1, palette[3]);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. 呼吸流动的极光云带（Aurora Borealis）
    drawAuroraRibbon(
      ctx,
      height * 0.24,
      currentMode === 'sun' ? 'rgba(244, 172, 108, 0.16)' : 'rgba(72, 209, 196, 0.15)',
      0.0024,
      clock * 0.7,
      height * 0.17
    );
    drawAuroraRibbon(
      ctx,
      height * 0.33,
      currentMode === 'sun' ? 'rgba(232, 199, 139, 0.15)' : 'rgba(104, 158, 248, 0.14)',
      0.0019,
      -clock * 0.5 + 1.8,
      height * 0.15
    );

    // 3. 闪烁星穹
    for (let i = 0; i < stars.length; i += 1) {
      const st = stars[i];
      st.phase += st.speed * dt;
      const twinkle = 0.45 + 0.55 * Math.sin(st.phase);
      const a = st.baseAlpha * twinkle * (currentMode === 'sun' ? 0.55 : 1);
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(244, 248, 255, ${a.toFixed(3)})`;
      ctx.fill();
    }

    // 4. 偶发划过天际的流星
    if (!reducedMotionQuery.matches) {
      nextMeteorCountdown -= dt;
      if (nextMeteorCountdown <= 0 && !shootingStar) {
        shootingStar = {
          x: rand(width * 0.2, width * 0.85),
          y: rand(height * 0.06, height * 0.28),
          vx: -rand(8.5, 12.5),
          vy: rand(3.6, 5.8),
          life: 0,
          maxLife: rand(32, 48)
        };
        nextMeteorCountdown = rand(210, 420);
      }
      if (shootingStar) {
        const m = shootingStar;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.life += dt;
        const p = m.life / m.maxLife;
        const alpha = Math.sin(p * Math.PI) * 0.85;
        const tailX = m.x - m.vx * 6.5;
        const tailY = m.y - m.vy * 6.5;
        const mGrad = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
        mGrad.addColorStop(0, `rgba(255, 248, 225, ${alpha.toFixed(3)})`);
        mGrad.addColorStop(1, 'rgba(230, 199, 139, 0)');
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tailX, tailY);
        ctx.strokeStyle = mGrad;
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.stroke();

        if (m.life >= m.maxLife) shootingStar = null;
      }
    }

    // 5. 正中央王者荣耀风神圣星盘几何光环（缓慢反向双环旋转）
    drawCentralAstrolabe(ctx, width * 0.5, height * 0.47);

    // 6. 远近三层绵延山峦剪影与山脚自习万家暖灯
    drawMountainLayer(ctx, height * 0.8, 38, 0.0032, 0.6, 'rgba(13, 25, 48, 0.72)');
    drawMountainLayer(ctx, height * 0.86, 28, 0.0045, 2.1, 'rgba(8, 16, 33, 0.88)');

    // 远山暖灯微光
    for (let i = 0; i < lanterns.length; i += 1) {
      const l = lanterns[i];
      l.phase += l.speed * dt;
      const lx = l.nx * width;
      const ridgeY =
        height * 0.86 +
        Math.sin(lx * 0.0045 + 2.1) * 20 +
        Math.cos(lx * 0.009 + 1.1) * 8 +
        l.nyOffset;
      if (ridgeY < height - 6) {
        const glowA = (0.38 + 0.32 * Math.sin(l.phase)).toFixed(3);
        const g = ctx.createRadialGradient(lx, ridgeY, 0, lx, ridgeY, l.r * 4.5);
        g.addColorStop(0, `rgba(252, 206, 124, ${glowA})`);
        g.addColorStop(1, 'rgba(252, 186, 92, 0)');
        ctx.beginPath();
        ctx.arc(lx, ridgeY, l.r * 4.5, 0, Math.PI * 2);
        ctx.fillStyle = g;
        ctx.fill();
      }
    }

    drawMountainLayer(ctx, height * 0.93, 18, 0.006, 4.0, '#050a16');

    // 7. 冉冉升起的金色与冰蓝浮光粒子
    for (let i = 0; i < fireflies.length; i += 1) {
      const f = fireflies[i];
      f.phase += 0.025 * dt;
      f.x += (f.vx + Math.sin(f.phase) * 0.18) * dt;
      f.y += f.vy * dt;
      if (f.y < height * 0.18) {
        Object.assign(f, createFirefly(false));
      }
      const fa = f.alpha * (0.55 + 0.45 * Math.sin(f.phase));
      const colorCore = f.warm
        ? `rgba(246, 208, 134, ${fa.toFixed(3)})`
        : `rgba(135, 214, 252, ${fa.toFixed(3)})`;
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 3.2);
      g.addColorStop(0, colorCore);
      g.addColorStop(1, 'rgba(246, 208, 134, 0)');
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * 3.2, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
    }
  }

  function drawAuroraRibbon(ctx, baseY, colorStr, freq, phaseShift, bandHeight) {
    ctx.save();
    const grad = ctx.createLinearGradient(0, baseY - bandHeight, 0, baseY + bandHeight);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(0.5, colorStr);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, baseY + bandHeight);
    const step = 36;
    for (let x = 0; x <= width + step; x += step) {
      const wave =
        Math.sin(x * freq + phaseShift) * 28 +
        Math.cos(x * freq * 1.7 - phaseShift * 0.6) * 16;
      ctx.lineTo(x, baseY + wave - bandHeight * 0.5);
    }
    ctx.lineTo(width, baseY + bandHeight);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawCentralAstrolabe(ctx, cx, cy) {
    const baseR = Math.min(width, height) * 0.27;
    if (baseR < 70) return;

    ctx.save();
    // 中心柔和辉光
    const aura = ctx.createRadialGradient(cx, cy, 10, cx, cy, baseR * 1.45);
    aura.addColorStop(0, 'rgba(230, 199, 139, 0.09)');
    aura.addColorStop(0.55, 'rgba(86, 152, 232, 0.05)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, baseR * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // 外层虚线星轨环
    ctx.translate(cx, cy);
    ctx.save();
    ctx.rotate(clock * 0.06);
    ctx.setLineDash([5, 9]);
    ctx.strokeStyle = 'rgba(230, 199, 139, 0.18)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, 0, baseR, 0, Math.PI * 2);
    ctx.stroke();

    // 四个方位星芒节点
    ctx.setLineDash([]);
    for (let i = 0; i < 4; i += 1) {
      const ang = (i * Math.PI) / 2;
      const nx = Math.cos(ang) * baseR;
      const ny = Math.sin(ang) * baseR;
      ctx.beginPath();
      ctx.arc(nx, ny, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(244, 216, 158, 0.52)';
      ctx.fill();
    }
    ctx.restore();

    // 内层反向细线几何星环
    ctx.save();
    ctx.rotate(-clock * 0.045);
    ctx.strokeStyle = 'rgba(138, 196, 248, 0.15)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 0.74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  function drawMountainLayer(ctx, baseY, amp, freq, seed, fillStyle) {
    ctx.beginPath();
    ctx.moveTo(0, height);
    const step = 28;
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
  // 前景飘雪与点击按钮冰晶/星屑迸发绘制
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
    fxCtx.beginPath();
    fxCtx.arc(x, y, r + 0.75, 0, Math.PI * 2);
    fxCtx.fillStyle = `rgba(146, 178, 216, ${(alpha * 0.45).toFixed(3)})`;
    fxCtx.fill();

    fxCtx.beginPath();
    fxCtx.arc(x - r * 0.12, y - r * 0.12, Math.max(0.9, r * 0.8), 0, Math.PI * 2);
    fxCtx.fillStyle = `rgba(246, 250, 255, ${(alpha * 0.95).toFixed(3)})`;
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
      const speed = rand(1.4, isCoreBtn ? 4.4 : 3.6);
      let kind = i % 2 === 0 ? 'crystal' : 'powder';
      if (currentMode === 'rain') kind = 'raindrop';
      else if (currentMode === 'sun' || (isCoreBtn && i % 4 === 1)) kind = 'goldspark';

      burstParticles.push({
        kind,
        x: spawnX,
        y: spawnY,
        vx: Math.cos(angle) * speed + rand(-0.5, 0.5),
        vy: Math.sin(angle) * speed - rand(0.4, 1.1),
        gravity: kind === 'goldspark' ? 0.04 : 0.078,
        drag: 0.972,
        r: kind === 'crystal' ? rand(3.1, 5.2) : rand(1.8, 3.2),
        alpha: rand(0.76, 0.98),
        life: 0,
        maxLife: rand(28, 46),
        rot: rand(0, Math.PI * 2),
        vRot: rand(-0.09, 0.09)
      });
    }

    ensureLoopRunning();
  }

  function tryPerchSnowflake(flake) {
    if (perchedSnow.length >= 32 || trackedButtons.length === 0) return false;
    for (let i = 0; i < trackedButtons.length; i += 1) {
      const b = trackedButtons[i];
      const inset = Math.min(20, b.width * 0.14);
      if (
        flake.x >= b.left + inset &&
        flake.x <= b.right - inset &&
        flake.y >= b.top - 2.5 &&
        flake.y <= b.top + 3.5
      ) {
        if (Math.random() < 0.38) {
          perchedSnow.push({
            el: b.el,
            anchorTop: b.top,
            anchorLeft: b.left,
            x: flake.x,
            y: b.top + rand(-0.6, 0.9),
            r: rand(1.8, 3.0),
            age: 0,
            maxAge: rand(380, 650)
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

    // 渲染沉浸式动态星夜极光背景
    drawImmersiveBackground(dt);

    // 渲染前景天气与按钮互动微粒
    fxCtx.clearRect(0, 0, width, height);
    const globalBreeze = Math.sin(clock) * (currentMode === 'blizzard' ? 0.55 : 0.22);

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
            `rgba(182, 212, 246, ${(p.alpha * 0.85).toFixed(3)})`,
            1.08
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
        fxCtx.strokeStyle = `rgba(168, 198, 232, ${p.alpha.toFixed(3)})`;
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
        grad.addColorStop(0, `rgba(250, 206, 126, ${a.toFixed(3)})`);
        grad.addColorStop(1, 'rgba(250, 206, 126, 0)');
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
      fxCtx.ellipse(s.x, s.y, s.r * 1.25, s.r * 0.78, 0, 0, Math.PI * 2);
      fxCtx.fillStyle = `rgba(248, 252, 255, ${(0.94 * fade).toFixed(3)})`;
      fxCtx.fill();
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
          `rgba(164, 208, 252, ${alpha.toFixed(3)})`,
          1.2
        );
      } else if (b.kind === 'powder') {
        drawSoftSnowDot(b.x, b.y, b.r * (1 - progress * 0.25), alpha);
      } else if (b.kind === 'goldspark') {
        fxCtx.beginPath();
        fxCtx.arc(b.x, b.y, b.r * 0.9, 0, Math.PI * 2);
        fxCtx.fillStyle = `rgba(246, 208, 132, ${alpha.toFixed(3)})`;
        fxCtx.fill();
      } else if (b.kind === 'raindrop') {
        fxCtx.beginPath();
        fxCtx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        fxCtx.fillStyle = `rgba(165, 200, 236, ${alpha.toFixed(3)})`;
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
