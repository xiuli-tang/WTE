(() => {
  'use strict';

  const bgCanvas = document.getElementById('ambientBgCanvas');
  const fxCanvas = document.getElementById('weatherCanvas');
  if (!fxCanvas) return;
  const fxCtx = fxCanvas.getContext('2d');
  const bgCtx = bgCanvas ? bgCanvas.getContext('2d') : null;
  if (!fxCtx) return;

  // 五种东方古风意境天象
  const MODES = [
    { id: 'snow', icon: '❄️', label: '瑞雪烹茶' },
    { id: 'blizzard', icon: '🌨️', label: '琼花漫天' },
    { id: 'rain', icon: '🌦️', label: '烟雨江南' },
    { id: 'sun', icon: '🌅', label: '金乌破晓' },
    { id: 'off', icon: '🌙', label: '月朗星稀' }
  ];

  // 千里江山·青绿水墨天穹色谱
  const SKY_PALETTES = {
    snow: ['#09131c', '#122636', '#1e3c4d', '#2b505c'],
    blizzard: ['#0c1722', '#192e40', '#2b495e', '#406578'],
    rain: ['#081417', '#11292e', '#1d3f42', '#2d5756'],
    sun: ['#1b1624', '#3d2735', '#7d443c', '#c98552'],
    off: ['#080f18', '#101f30', '#183044', '#214054']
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

  // 背景古风意象：星宿、流云、祈福孔明灯、远山灯火
  let stars = [];
  let clouds = [];
  let kongmingLanterns = [];
  let villageLights = [];

  // 前景瑞雪/烟雨与点击迸发微粒
  let ambientParticles = [];
  const burstParticles = [];
  let perchedSnow = [];
  let trackedButtons = [];
  let lastRectRefresh = 0;

  const iconEl = document.getElementById('weatherFxIcon');
  const labelEl = document.getElementById('weatherFxLabel');

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function buildGuofengEntities() {
    const starCount = width < 720 ? 45 : 78;
    stars = [];
    for (let i = 0; i < starCount; i += 1) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * (height * 0.6),
        r: rand(0.6, 1.7),
        baseAlpha: rand(0.22, 0.8),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.012, 0.038)
      });
    }

    // 缓慢飘拂的水墨流云
    clouds = [];
    const cloudCount = 5;
    for (let i = 0; i < cloudCount; i += 1) {
      clouds.push({
        x: (width / cloudCount) * i + rand(-60, 60),
        y: rand(height * 0.12, height * 0.36),
        w: rand(220, 380),
        h: rand(28, 52),
        speed: rand(0.12, 0.28),
        alpha: rand(0.045, 0.095)
      });
    }

    // 冉冉升空的祈福孔明灯
    kongmingLanterns = [];
    const kmCount = reducedMotionQuery.matches ? 4 : (width < 720 ? 7 : 12);
    for (let i = 0; i < kmCount; i += 1) {
      kongmingLanterns.push(createKongmingLantern(true));
    }

    // 远山书院灯火
    villageLights = [];
    const lightCount = width < 720 ? 10 : 18;
    for (let i = 0; i < lightCount; i += 1) {
      villageLights.push({
        nx: rand(0.08, 0.82),
        nyOffset: rand(8, 38),
        r: rand(1.4, 2.5),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.014, 0.032)
      });
    }
  }

  function createKongmingLantern(randomY = false) {
    const scale = rand(0.55, 1.15);
    return {
      x: rand(width * 0.07, width * 0.93),
      y: randomY ? rand(height * 0.16, height * 0.88) : rand(height * 0.86, height + 24),
      vx: rand(-0.12, 0.16),
      vy: -rand(0.18, 0.42) * scale,
      scale,
      phase: rand(0, Math.PI * 2),
      swaySpeed: rand(0.012, 0.025),
      alpha: rand(0.55, 0.92)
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

    buildGuofengEntities();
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
    let base = 54;
    if (currentMode === 'snow') base = isMobile ? 34 : 56;
    else if (currentMode === 'blizzard') base = isMobile ? 64 : 108;
    else if (currentMode === 'rain') base = isMobile ? 45 : 78;
    else if (currentMode === 'sun') base = isMobile ? 20 : 34;
    return Math.max(0, Math.round(base * reduceFactor));
  }

  function createAmbientParticle(randomY = false) {
    if (currentMode === 'rain') {
      const speed = rand(9, 13.5);
      return {
        type: 'rain',
        x: rand(-40, width + 80),
        y: randomY ? rand(-height, height) : rand(-90, -10),
        vx: rand(-1.4, -0.6),
        vy: speed,
        len: rand(13, 23),
        alpha: rand(0.22, 0.44)
      };
    }

    if (currentMode === 'sun') {
      return {
        type: 'sun',
        x: rand(0, width),
        y: randomY ? rand(0, height * 0.85) : rand(-20, height * 0.65),
        vx: rand(-0.2, 0.28),
        vy: rand(-0.25, 0.14),
        r: rand(2.2, 5.0),
        alpha: rand(0.24, 0.5),
        phase: rand(0, Math.PI * 2),
        phaseSpeed: rand(0.012, 0.028)
      };
    }

    const isBlizzard = currentMode === 'blizzard';
    const depth = Math.random();
    const isCrystal = Math.random() < 0.28;
    const r = isCrystal
      ? rand(2.8, 4.7)
      : rand(1.5, 3.5) * (0.68 + depth * 0.55);

    return {
      type: 'snow',
      isCrystal,
      x: rand(-30, width + 30),
      y: randomY ? rand(-height * 0.2, height) : rand(-45, -6),
      vx: isBlizzard ? rand(0.5, 1.45) : rand(-0.25, 0.4),
      vy: (isBlizzard ? rand(1.35, 2.7) : rand(0.58, 1.4)) * (0.7 + depth * 0.55),
      pushVx: 0,
      pushVy: 0,
      r,
      alpha: rand(0.5, 0.88),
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
  // 底层东方古风全景画卷绘制：
  // 宣夜青绿天穹 + 皓月玉盘 + 水墨流云 + 十二时辰天圆地方罗盘 + 孔明灯 + 青绿层峦与飞檐古亭
  // =====================================================
  function drawGuofengPanorama(dt) {
    if (!bgCtx) return;
    const ctx = bgCtx;
    const palette = SKY_PALETTES[currentMode] || SKY_PALETTES.snow;

    // 1. 东方石青/黛墨渐变夜空
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    skyGrad.addColorStop(0, palette[0]);
    skyGrad.addColorStop(0.38, palette[1]);
    skyGrad.addColorStop(0.76, palette[2]);
    skyGrad.addColorStop(1, palette[3]);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. 疏星点点
    for (let i = 0; i < stars.length; i += 1) {
      const st = stars[i];
      st.phase += st.speed * dt;
      const twinkle = 0.45 + 0.55 * Math.sin(st.phase);
      const a = st.baseAlpha * twinkle * (currentMode === 'sun' ? 0.45 : 0.9);
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(248, 242, 226, ${a.toFixed(3)})`;
      ctx.fill();
    }

    // 3. 皓月玉盘 / 破晓金乌
    const moonX = width > 900 ? width * 0.72 : width * 0.78;
    const moonY = height * 0.19;
    const moonR = Math.min(width, height) * 0.055;
    const moonGlow = ctx.createRadialGradient(moonX, moonY, moonR * 0.2, moonX, moonY, moonR * 4.2);
    if (currentMode === 'sun') {
      moonGlow.addColorStop(0, 'rgba(255, 224, 162, 0.45)');
      moonGlow.addColorStop(0.4, 'rgba(235, 162, 98, 0.16)');
      moonGlow.addColorStop(1, 'rgba(235, 162, 98, 0)');
    } else {
      moonGlow.addColorStop(0, 'rgba(252, 245, 224, 0.34)');
      moonGlow.addColorStop(0.45, 'rgba(196, 218, 226, 0.11)');
      moonGlow.addColorStop(1, 'rgba(196, 218, 226, 0)');
    }
    ctx.fillStyle = moonGlow;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR * 4.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(moonX, moonY, Math.max(22, moonR), 0, Math.PI * 2);
    ctx.fillStyle = currentMode === 'sun' ? 'rgba(255, 232, 182, 0.88)' : 'rgba(252, 247, 232, 0.88)';
    ctx.fill();

    // 4. 飘渺水墨祥云带
    for (let i = 0; i < clouds.length; i += 1) {
      const cl = clouds[i];
      cl.x += cl.speed * dt;
      if (cl.x - cl.w > width) {
        cl.x = -cl.w;
      }
      const cGrad = ctx.createRadialGradient(cl.x, cl.y, 4, cl.x, cl.y, cl.w * 0.55);
      cGrad.addColorStop(0, `rgba(236, 232, 218, ${cl.alpha.toFixed(3)})`);
      cGrad.addColorStop(1, 'rgba(236, 232, 218, 0)');
      ctx.save();
      ctx.translate(cl.x, cl.y);
      ctx.scale(1, cl.h / (cl.w * 0.5));
      ctx.beginPath();
      ctx.arc(0, 0, cl.w * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = cGrad;
      ctx.fill();
      ctx.restore();
    }

    // 5. 正中央「天圆地方 · 十二时辰泥金星晷罗盘」
    drawShichenSundial(ctx, width * 0.5, height * 0.47);

    // 6. 冉冉升空的祈福孔明灯（Kongming Sky Lanterns）
    for (let i = 0; i < kongmingLanterns.length; i += 1) {
      const km = kongmingLanterns[i];
      km.phase += km.swaySpeed * dt;
      km.x += (km.vx + Math.sin(km.phase) * 0.16) * dt;
      km.y += km.vy * dt;
      if (km.y < -30) {
        Object.assign(km, createKongmingLantern(false));
      }
      drawSingleKongming(ctx, km.x, km.y, km.scale, km.alpha * (0.82 + 0.18 * Math.sin(km.phase * 2)));
    }

    // 7. 千里江山·青绿与水墨三叠远山 + 山间云雾留白
    drawMountainLayer(ctx, height * 0.77, 44, 0.0028, 0.8, 'rgba(24, 52, 62, 0.65)');
    drawValleyMist(ctx, height * 0.81, 55, 'rgba(224, 232, 228, 0.08)');
    drawMountainLayer(ctx, height * 0.84, 30, 0.0042, 2.3, 'rgba(14, 32, 42, 0.86)');

    // 远山书院万家烛火
    for (let i = 0; i < villageLights.length; i += 1) {
      const l = villageLights[i];
      l.phase += l.speed * dt;
      const lx = l.nx * width;
      const ridgeY =
        height * 0.84 +
        Math.sin(lx * 0.0042 + 2.3) * 19 +
        Math.cos(lx * 0.0088 + 3.2) * 9 +
        l.nyOffset;
      if (ridgeY < height - 8) {
        const glowA = (0.36 + 0.3 * Math.sin(l.phase)).toFixed(3);
        const g = ctx.createRadialGradient(lx, ridgeY, 0, lx, ridgeY, l.r * 4.2);
        g.addColorStop(0, `rgba(250, 198, 112, ${glowA})`);
        g.addColorStop(1, 'rgba(250, 180, 82, 0)');
        ctx.beginPath();
        ctx.arc(lx, ridgeY, l.r * 4.2, 0, Math.PI * 2);
        ctx.fillStyle = g;
        ctx.fill();
      }
    }

    // 近景苍松墨山与右侧飞檐翘角古亭剪影
    drawMountainLayer(ctx, height * 0.92, 20, 0.0056, 4.1, '#071018');
    drawClassicalPavilion(ctx, width * 0.83, height * 0.9);
  }

  function drawShichenSundial(ctx, cx, cy) {
    const baseR = Math.min(width, height) * 0.275;
    if (baseR < 75) return;

    ctx.save();
    // 泥金宣纸柔光晕
    const aura = ctx.createRadialGradient(cx, cy, 8, cx, cy, baseR * 1.4);
    aura.addColorStop(0, 'rgba(218, 182, 118, 0.11)');
    aura.addColorStop(0.55, 'rgba(64, 128, 134, 0.06)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, baseR * 1.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(cx, cy);

    // 外圈双细线罗盘（顺时针缓转）
    ctx.save();
    ctx.rotate(clock * 0.035);
    ctx.strokeStyle = 'rgba(218, 184, 122, 0.22)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, 0, baseR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([3, 7]);
    ctx.strokeStyle = 'rgba(218, 184, 122, 0.16)';
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 0.9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 十二时辰古篆/宋体刻度字
    ctx.font = '11px "Songti SC", "STSong", "Noto Serif SC", serif';
    ctx.fillStyle = 'rgba(232, 204, 148, 0.34)';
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

    // 内圈「天圆地方」反向旋转方胜纹
    ctx.save();
    ctx.rotate(-clock * 0.025);
    const innerR = baseR * 0.68;
    ctx.strokeStyle = 'rgba(154, 198, 194, 0.15)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, innerR, 0, Math.PI * 2);
    ctx.stroke();

    const sq = innerR * 0.7;
    ctx.strokeStyle = 'rgba(218, 184, 122, 0.13)';
    ctx.strokeRect(-sq, -sq, sq * 2, sq * 2);
    ctx.restore();

    ctx.restore();
  }

  function drawSingleKongming(ctx, x, y, scale, alpha) {
    const w = 11 * scale;
    const h = 15 * scale;
    ctx.save();
    ctx.translate(x, y);

    // 外围暖橙光晕
    const glow = ctx.createRadialGradient(0, 2 * scale, 0, 0, 2 * scale, h * 2.2);
    glow.addColorStop(0, `rgba(255, 196, 102, ${(alpha * 0.45).toFixed(3)})`);
    glow.addColorStop(1, 'rgba(255, 152, 64, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 2 * scale, h * 2.2, 0, Math.PI * 2);
    ctx.fill();

    // 孔明灯纸罩梯形轮廓
    const bodyGrad = ctx.createLinearGradient(0, -h * 0.5, 0, h * 0.5);
    bodyGrad.addColorStop(0, `rgba(226, 118, 58, ${(alpha * 0.88).toFixed(3)})`);
    bodyGrad.addColorStop(1, `rgba(255, 226, 148, ${(alpha * 0.96).toFixed(3)})`);
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-w * 0.48, -h * 0.5);
    ctx.quadraticCurveTo(0, -h * 0.64, w * 0.48, -h * 0.5);
    ctx.lineTo(w * 0.34, h * 0.5);
    ctx.lineTo(-w * 0.34, h * 0.5);
    ctx.closePath();
    ctx.fill();

    // 灯底火芯亮斑
    ctx.beginPath();
    ctx.arc(0, h * 0.45, Math.max(1.1, 1.8 * scale), 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 250, 224, ${alpha.toFixed(3)})`;
    ctx.fill();

    ctx.restore();
  }

  function drawValleyMist(ctx, yCenter, bandH, colorStr) {
    const g = ctx.createLinearGradient(0, yCenter - bandH, 0, yCenter + bandH);
    g.addColorStop(0, 'rgba(0, 0, 0, 0)');
    g.addColorStop(0.5, colorStr);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, yCenter - bandH, width, bandH * 2);
  }

  function drawClassicalPavilion(ctx, px, py) {
    if (width < 680) return;
    ctx.save();
    ctx.translate(px, py);
    ctx.fillStyle = '#060e16';

    // 基座与立柱
    ctx.fillRect(-28, 0, 56, 8);
    ctx.fillRect(-18, -26, 3.2, 26);
    ctx.fillRect(14.8, -26, 3.2, 26);

    // 飞檐翘角古亭顶
    ctx.beginPath();
    ctx.moveTo(0, -48);
    ctx.quadraticCurveTo(18, -34, 38, -28);
    ctx.quadraticCurveTo(26, -23, -38, -28);
    ctx.quadraticCurveTo(-18, -34, 0, -48);
    ctx.closePath();
    ctx.fill();

    // 宝顶攒尖
    ctx.beginPath();
    ctx.arc(0, -49, 2.4, 0, Math.PI * 2);
    ctx.fill();

    // 檐下暖红小灯笼
    const lanternX = 25;
    const lanternY = -23;
    const lg = ctx.createRadialGradient(lanternX, lanternY, 0, lanternX, lanternY, 12);
    lg.addColorStop(0, 'rgba(255, 176, 92, 0.85)');
    lg.addColorStop(1, 'rgba(255, 130, 60, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lanternX, lanternY, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e86f4b';
    ctx.beginPath();
    ctx.arc(lanternX, lanternY, 2.6, 0, Math.PI * 2);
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
  // 前景瑞雪与点击按钮迸发泥金冰晶特效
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
    fxCtx.arc(x, y, r + 0.7, 0, Math.PI * 2);
    fxCtx.fillStyle = `rgba(162, 186, 198, ${(alpha * 0.42).toFixed(3)})`;
    fxCtx.fill();

    fxCtx.beginPath();
    fxCtx.arc(x - r * 0.12, y - r * 0.12, Math.max(0.9, r * 0.8), 0, Math.PI * 2);
    fxCtx.fillStyle = `rgba(250, 248, 240, ${(alpha * 0.94).toFixed(3)})`;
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
      const speed = rand(1.4, isCoreBtn ? 4.3 : 3.5);
      let kind = i % 3 === 0 ? 'goldspark' : (i % 2 === 0 ? 'crystal' : 'powder');
      if (currentMode === 'rain') kind = 'raindrop';
      else if (currentMode === 'sun') kind = 'goldspark';

      burstParticles.push({
        kind,
        x: spawnX,
        y: spawnY,
        vx: Math.cos(angle) * speed + rand(-0.5, 0.5),
        vy: Math.sin(angle) * speed - rand(0.4, 1.1),
        gravity: kind === 'goldspark' ? 0.045 : 0.078,
        drag: 0.972,
        r: kind === 'crystal' ? rand(3.1, 5.1) : rand(1.8, 3.2),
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
      const inset = Math.min(18, b.width * 0.12);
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

    drawGuofengPanorama(dt);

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
            `rgba(224, 232, 236, ${(p.alpha * 0.82).toFixed(3)})`,
            1.05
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
        fxCtx.strokeStyle = `rgba(182, 212, 214, ${p.alpha.toFixed(3)})`;
        fxCtx.lineWidth = 1.05;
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
        grad.addColorStop(0, `rgba(246, 204, 128, ${a.toFixed(3)})`);
        grad.addColorStop(1, 'rgba(246, 204, 128, 0)');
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
      fxCtx.fillStyle = `rgba(250, 248, 242, ${(0.92 * fade).toFixed(3)})`;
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
          `rgba(214, 232, 238, ${alpha.toFixed(3)})`,
          1.15
        );
      } else if (b.kind === 'powder') {
        drawSoftSnowDot(b.x, b.y, b.r * (1 - progress * 0.25), alpha);
      } else if (b.kind === 'goldspark') {
        fxCtx.beginPath();
        fxCtx.arc(b.x, b.y, b.r * 0.9, 0, Math.PI * 2);
        fxCtx.fillStyle = `rgba(238, 196, 118, ${alpha.toFixed(3)})`;
        fxCtx.fill();
      } else if (b.kind === 'raindrop') {
        fxCtx.beginPath();
        fxCtx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        fxCtx.fillStyle = `rgba(182, 214, 218, ${alpha.toFixed(3)})`;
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
