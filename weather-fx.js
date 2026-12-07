(() => {
  'use strict';

  const canvas = document.getElementById('weatherCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const MODES = [
    { id: 'snow', icon: '❄️', label: '微雪' },
    { id: 'blizzard', icon: '🌨️', label: '大雪' },
    { id: 'rain', icon: '🌦️', label: '细雨' },
    { id: 'sun', icon: '🌤️', label: '冬阳' },
    { id: 'off', icon: '○', label: '静谧' }
  ];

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
  let windTime = 0;

  // 环境粒子（雪花 / 雨丝 / 冬阳微尘）
  let ambientParticles = [];
  // 点击按钮迸发的互动粒子（六角冰晶 / 雪粉 / 水花）
  const burstParticles = [];
  // 停留在深色主按钮（.btn-ink）上沿的薄薄积雪点
  let perchedSnow = [];
  // 缓存可见主按钮位置，避免每帧读取布局触发回流
  let trackedButtons = [];
  let lastRectRefresh = 0;

  const btnEl = document.getElementById('cycleWeatherFxBtn');
  const iconEl = document.getElementById('weatherFxIcon');
  const labelEl = document.getElementById('weatherFxLabel');

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    refreshTrackedButtons(true);
  }

  function refreshTrackedButtons(clearIfMoved = false) {
    lastRectRefresh = performance.now();
    const nodes = document.querySelectorAll('.btn-ink');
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
      if (match) {
        remaining.push(p);
      } else {
        spawnLooseFlakeFromPerched(p, rand(-1.2, 1.2), rand(-1.8, -0.5));
      }
    }
    perchedSnow = remaining;
  }

  function shakeOffButtonSnow(targetButton) {
    if (perchedSnow.length === 0) return;
    const remaining = [];
    for (let i = 0; i < perchedSnow.length; i += 1) {
      const p = perchedSnow[i];
      if (!targetButton || p.el === targetButton) {
        spawnLooseFlakeFromPerched(p, rand(-2.2, 2.2), rand(-3.0, -1.2));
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
      r: p.r * 0.95,
      alpha: 0.88,
      life: 0,
      maxLife: rand(34, 52),
      rot: rand(0, Math.PI * 2),
      vRot: rand(-0.06, 0.06)
    });
  }

  function getTargetAmbientCount() {
    if (currentMode === 'off') return 0;
    const isMobile = width < 720;
    const reduceFactor = reducedMotionQuery.matches ? 0.4 : 1;
    let base = 52;
    if (currentMode === 'snow') base = isMobile ? 34 : 56;
    else if (currentMode === 'blizzard') base = isMobile ? 64 : 108;
    else if (currentMode === 'rain') base = isMobile ? 42 : 74;
    else if (currentMode === 'sun') base = isMobile ? 18 : 30;
    return Math.max(0, Math.round(base * reduceFactor));
  }

  function createAmbientParticle(randomY = false) {
    if (currentMode === 'rain') {
      const speed = rand(8.5, 13.5);
      return {
        type: 'rain',
        x: rand(-40, width + 80),
        y: randomY ? rand(-height, height) : rand(-90, -10),
        vx: rand(-1.4, -0.7),
        vy: speed,
        len: rand(11, 20),
        alpha: rand(0.22, 0.42)
      };
    }

    if (currentMode === 'sun') {
      return {
        type: 'sun',
        x: rand(0, width),
        y: randomY ? rand(0, height * 0.75) : rand(-20, height * 0.55),
        vx: rand(-0.18, 0.24),
        vy: rand(-0.12, 0.22),
        r: rand(2.2, 5.5),
        alpha: rand(0.18, 0.4),
        phase: rand(0, Math.PI * 2),
        phaseSpeed: rand(0.012, 0.028)
      };
    }

    const isBlizzard = currentMode === 'blizzard';
    const depth = Math.random();
    const isCrystal = Math.random() < 0.27;
    const r = isCrystal
      ? rand(2.8, 4.7)
      : rand(1.6, 3.8) * (0.65 + depth * 0.55);

    return {
      type: 'snow',
      isCrystal,
      x: rand(-30, width + 30),
      y: randomY ? rand(-height * 0.2, height) : rand(-45, -6),
      vx: isBlizzard ? rand(0.45, 1.45) : rand(-0.28, 0.42),
      vy: (isBlizzard ? rand(1.35, 2.75) : rand(0.62, 1.48)) * (0.7 + depth * 0.55),
      pushVx: 0,
      pushVy: 0,
      r,
      alpha: rand(0.48, 0.86),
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
    if (btnEl) {
      btnEl.classList.toggle('is-muted', currentMode === 'off');
    }
  }

  function setMode(nextMode, isManual = false) {
    if (!MODES.some((m) => m.id === nextMode)) return;
    if (isManual) manualOverride = true;
    if (currentMode === nextMode) {
      applyBodyWeatherAttr();
      return;
    }
    currentMode = nextMode;
    applyBodyWeatherAttr();
    rebuildAmbientParticles();
  }

  function cycleMode() {
    const idx = MODES.findIndex((m) => m.id === currentMode);
    const next = MODES[(idx + 1) % MODES.length];
    setMode(next.id, true);
  }

  // 与右侧「此刻线索 -> 天气」多选胶囊自动联动
  function syncFromVibes(weatherIds) {
    if (!Array.isArray(weatherIds)) return;
    if (weatherIds.length === 0) {
      if (!manualOverride) {
        setMode('snow', false);
      }
      return;
    }
    // 用户主动在右侧勾选了天气选项时，优先响应用户的天气选择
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

  // 绘制精巧的六角微冰晶
  function drawSnowCrystal(x, y, r, rot, strokeStyle, lineWidth) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 3; i += 1) {
      const angle = (i * Math.PI) / 3;
      const dx = Math.cos(angle) * r;
      const dy = Math.sin(angle) * r;
      ctx.moveTo(-dx, -dy);
      ctx.lineTo(dx, dy);

      if (r >= 3.1) {
        const bx1 = Math.cos(angle) * (r * 0.55);
        const by1 = Math.sin(angle) * (r * 0.55);
        const sideA = angle + Math.PI / 4;
        const sideB = angle - Math.PI / 4;
        const bl = r * 0.34;
        ctx.moveTo(bx1, by1);
        ctx.lineTo(bx1 + Math.cos(sideA) * bl, by1 + Math.sin(sideA) * bl);
        ctx.moveTo(bx1, by1);
        ctx.lineTo(bx1 + Math.cos(sideB) * bl, by1 + Math.sin(sideB) * bl);

        ctx.moveTo(-bx1, -by1);
        ctx.lineTo(-bx1 - Math.cos(sideA) * bl, -by1 - Math.sin(sideA) * bl);
        ctx.moveTo(-bx1, -by1);
        ctx.lineTo(-bx1 - Math.cos(sideB) * bl, -by1 - Math.sin(sideB) * bl);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  // 在纯白底色与深色按钮上都清晰温润的双层雪粒
  function drawSoftSnowDot(x, y, r, alpha) {
    ctx.beginPath();
    ctx.arc(x, y, r + 0.7, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(146, 174, 206, ${(alpha * 0.42).toFixed(3)})`;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x - r * 0.12, y - r * 0.12, Math.max(0.9, r * 0.78), 0, Math.PI * 2);
    ctx.fillStyle = `rgba(244, 249, 255, ${(alpha * 0.94).toFixed(3)})`;
    ctx.fill();
  }

  // 点击任意按钮时触发与雪/天气互动的小小特效
  function triggerButtonInteraction(buttonEl, clientX, clientY) {
    if (currentMode === 'off') return;

    const rect = buttonEl.getBoundingClientRect();
    const originX =
      clientX > 0 ? clientX : rect.left + rect.width * 0.5;
    const originY =
      clientY > 0 ? clientY : rect.top + rect.height * 0.45;

    // 1. 抖落这枚按钮上沿停留的小积雪
    shakeOffButtonSnow(buttonEl);

    // 2. 向周围吹出一圈轻柔气流，把按钮附近的飘雪轻轻拂开
    const puffRadius = 155;
    for (let i = 0; i < ambientParticles.length; i += 1) {
      const p = ambientParticles[i];
      if (p.type !== 'snow') continue;
      const dx = p.x - originX;
      const dy = p.y - originY;
      const dist = Math.hypot(dx, dy);
      if (dist > 0 && dist < puffRadius) {
        const force = (1 - dist / puffRadius) * 2.6;
        p.pushVx += (dx / dist) * force;
        p.pushVy += (dy / dist) * force - 0.65;
      }
    }

    // 3. 根据当前天气迸发细腻的小微粒（雪天为六角冰晶+雪粉；雨天为小水珠；晴天为暖金微光）
    if (burstParticles.length > 140) return;

    if (currentMode === 'rain') {
      const dropCount = 9;
      for (let i = 0; i < dropCount; i += 1) {
        const angle = rand(-Math.PI * 0.92, -Math.PI * 0.08);
        const speed = rand(1.4, 3.6);
        burstParticles.push({
          kind: 'raindrop',
          x: originX + rand(-10, 10),
          y: Math.min(originY, rect.top + 8),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.6,
          gravity: 0.16,
          drag: 0.97,
          r: rand(1.3, 2.4),
          alpha: rand(0.45, 0.75),
          life: 0,
          maxLife: rand(18, 28),
          rot: 0,
          vRot: 0
        });
      }
      ensureLoopRunning();
      return;
    }

    if (currentMode === 'sun') {
      const moteCount = 8;
      for (let i = 0; i < moteCount; i += 1) {
        const angle = rand(0, Math.PI * 2);
        const speed = rand(0.8, 2.4);
        burstParticles.push({
          kind: 'sunmote',
          x: originX + rand(-8, 8),
          y: originY + rand(-6, 6),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.8,
          gravity: -0.02,
          drag: 0.96,
          r: rand(1.8, 3.4),
          alpha: rand(0.45, 0.78),
          life: 0,
          maxLife: rand(24, 38),
          rot: 0,
          vRot: 0
        });
      }
      ensureLoopRunning();
      return;
    }

    // 雪天主互动：从点击处与按钮上沿跃出六角小雪晶与轻盈雪粉
    const count = reducedMotionQuery.matches ? 7 : 14;
    for (let i = 0; i < count; i += 1) {
      const fromRim = i % 3 === 0 && rect.width > 40;
      const spawnX = fromRim
        ? rand(rect.left + 12, rect.right - 12)
        : originX + rand(-10, 10);
      const spawnY = fromRim
        ? rect.top + rand(-2, 4)
        : originY + rand(-6, 6);

      const angle = rand(-Math.PI * 0.94, -Math.PI * 0.06);
      const speed = rand(1.3, 3.8);
      const isCrystal = i % 2 === 0;

      burstParticles.push({
        kind: isCrystal ? 'crystal' : 'powder',
        x: spawnX,
        y: spawnY,
        vx: Math.cos(angle) * speed + rand(-0.6, 0.6),
        vy: Math.sin(angle) * speed - rand(0.4, 1.1),
        gravity: isCrystal ? 0.072 : 0.085,
        drag: 0.972,
        r: isCrystal ? rand(3.0, 5.1) : rand(1.7, 3.1),
        alpha: rand(0.72, 0.96),
        life: 0,
        maxLife: rand(28, 46),
        rot: rand(0, Math.PI * 2),
        vRot: rand(-0.09, 0.09)
      });
    }

    ensureLoopRunning();
  }

  function tryPerchSnowflake(flake) {
    if (perchedSnow.length >= 28 || trackedButtons.length === 0) return false;
    for (let i = 0; i < trackedButtons.length; i += 1) {
      const b = trackedButtons[i];
      const inset = Math.min(20, b.width * 0.18);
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
            r: rand(1.7, 2.9),
            age: 0,
            maxAge: rand(360, 620)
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
    windTime += 0.014 * dt;

    if (now - lastRectRefresh > 480) {
      refreshTrackedButtons(true);
    }

    ctx.clearRect(0, 0, width, height);

    // 1. 绘制并更新环境天气粒子
    const globalBreeze = Math.sin(windTime) * (currentMode === 'blizzard' ? 0.55 : 0.22);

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
            `rgba(132, 162, 196, ${(p.alpha * 0.78).toFixed(3)})`,
            1.05
          );
        } else {
          drawSoftSnowDot(p.x, p.y, p.r, p.alpha);
        }
      } else if (p.type === 'rain') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // 雨丝落在主按钮上沿时溅起一粒小水珠
        let splashed = false;
        for (let bIdx = 0; bIdx < trackedButtons.length; bIdx += 1) {
          const b = trackedButtons[bIdx];
          if (p.x >= b.left + 12 && p.x <= b.right - 12 && p.y >= b.top && p.y <= b.top + p.vy * dt + 2) {
            if (burstParticles.length < 120 && Math.random() < 0.35) {
              burstParticles.push({
                kind: 'raindrop',
                x: p.x,
                y: b.top,
                vx: rand(-1.2, 1.2),
                vy: rand(-2.0, -0.8),
                gravity: 0.16,
                drag: 0.97,
                r: rand(1.0, 1.7),
                alpha: 0.45,
                life: 0,
                maxLife: 16,
                rot: 0,
                vRot: 0
              });
            }
            splashed = true;
            break;
          }
        }

        if (splashed || p.y > height + 24 || p.x < -60) {
          Object.assign(p, createAmbientParticle(false));
          continue;
        }

        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 1.4, p.y - p.len);
        ctx.strokeStyle = `rgba(138, 162, 190, ${p.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.1;
        ctx.lineCap = 'round';
        ctx.stroke();
      } else if (p.type === 'sun') {
        p.phase += p.phaseSpeed * dt;
        p.x += (p.vx + Math.sin(p.phase) * 0.15) * dt;
        p.y += p.vy * dt;

        if (p.x < -20) p.x = width + 20;
        if (p.x > width + 20) p.x = -20;
        if (p.y < -20) p.y = height * 0.7;
        if (p.y > height * 0.8) p.y = -10;

        const pulse = 0.65 + 0.35 * Math.sin(p.phase);
        const a = p.alpha * pulse;
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.1);
        grad.addColorStop(0, `rgba(244, 194, 108, ${a.toFixed(3)})`);
        grad.addColorStop(1, 'rgba(244, 194, 108, 0)');
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 2.1, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
      }
    }

    // 2. 绘制停留在主按钮上沿的薄积雪点
    for (let i = perchedSnow.length - 1; i >= 0; i -= 1) {
      const s = perchedSnow[i];
      s.age += dt;
      if (s.age >= s.maxAge) {
        perchedSnow.splice(i, 1);
        continue;
      }
      const fade = s.age > s.maxAge * 0.75 ? 1 - (s.age - s.maxAge * 0.75) / (s.maxAge * 0.25) : 1;
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, s.r * 1.25, s.r * 0.78, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(246, 250, 255, ${(0.92 * fade).toFixed(3)})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(155, 180, 208, ${(0.45 * fade).toFixed(3)})`;
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }

    // 3. 绘制按钮点击迸发的互动微粒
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
          `rgba(116, 152, 192, ${alpha.toFixed(3)})`,
          1.15
        );
      } else if (b.kind === 'powder') {
        drawSoftSnowDot(b.x, b.y, b.r * (1 - progress * 0.25), alpha);
      } else if (b.kind === 'raindrop') {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(130, 158, 190, ${alpha.toFixed(3)})`;
        ctx.fill();
      } else if (b.kind === 'sunmote') {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(238, 184, 92, ${alpha.toFixed(3)})`;
        ctx.fill();
      }
    }

    if (ambientParticles.length > 0 || burstParticles.length > 0 || perchedSnow.length > 0) {
      rafId = window.requestAnimationFrame(updateAndDraw);
    }
  }

  function ensureLoopRunning() {
    if (rafId === null && !document.hidden) {
      lastFrameTime = 0;
      rafId = window.requestAnimationFrame(updateAndDraw);
    }
  }

  // 全局监听所有按钮点击，给每一次点击赋予轻巧克制的雪花互动反馈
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

  window.addEventListener('resize', resizeCanvas, { passive: true });
  window.addEventListener(
    'scroll',
    () => {
      refreshTrackedButtons(true);
    },
    { passive: true }
  );

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      ensureLoopRunning();
    }
  });

  // 初始化默认初雪氛围
  resizeCanvas();
  applyBodyWeatherAttr();
  rebuildAmbientParticles();

  window.WeatherFX = Object.freeze({
    syncFromVibes,
    notifyLayoutShift: () => refreshTrackedButtons(true),
    getMode: () => currentMode
  });
})();
