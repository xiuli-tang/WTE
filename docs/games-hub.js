(() => {
  'use strict';

  const SAFE_DISH_RE = /^[a-z]{2,3}-\d{1,3}$/;
  const FOOD_EMOJIS = ['🍜', '🥟', '🍙', '🍓', '🍡', '🍤', '🥮', '🍊'];

  let activeGame = 'memory'; // 'memory' | 'g2048' | 'snake'

  const els = {
    gameBackToStudyBtn: document.getElementById('gameBackToStudyBtn'),
    gameGoEatBtn: document.getElementById('gameGoEatBtn'),
    gameTabs: Array.from(document.querySelectorAll('#module-games [data-game]')),
    panes: {
      memory: document.getElementById('game-pane-memory'),
      g2048: document.getElementById('game-pane-g2048'),
      snake: document.getElementById('game-pane-snake')
    },

    // Memory
    memMovesText: document.getElementById('memMovesText'),
    memPairsText: document.getElementById('memPairsText'),
    memBestText: document.getElementById('memBestText'),
    memRestartBtn: document.getElementById('memRestartBtn'),
    memoryBoardGrid: document.getElementById('memoryBoardGrid'),

    // 2048
    g2048ScoreText: document.getElementById('g2048ScoreText'),
    g2048BestText: document.getElementById('g2048BestText'),
    g2048UndoBtn: document.getElementById('g2048UndoBtn'),
    g2048RestartBtn: document.getElementById('g2048RestartBtn'),
    g2048Board: document.getElementById('g2048Board'),
    dpad2048Btns: Array.from(document.querySelectorAll('[data-dir2048]')),

    // Snake
    snakeScoreText: document.getElementById('snakeScoreText'),
    snakeBestText: document.getElementById('snakeBestText'),
    snakeStatusText: document.getElementById('snakeStatusText'),
    snakeStartPauseBtn: document.getElementById('snakeStartPauseBtn'),
    snakeResetBtn: document.getElementById('snakeResetBtn'),
    snakeCanvas: document.getElementById('snakeCanvas'),
    dpadSnakeBtns: Array.from(document.querySelectorAll('[data-dirsnake]'))
  };

  function toast(msg) {
    if (window.EatModule && window.EatModule.showToast) {
      window.EatModule.showToast(msg);
    }
  }

  function syncBestLabels() {
    if (!window.StudyHub) return;
    const rec = window.StudyHub.getGameRecords();
    els.memBestText.textContent = rec.memoryBestMoves ? `${rec.memoryBestMoves} 步` : '—';
    els.g2048BestText.textContent = String(rec.best2048 || 0);
    els.snakeBestText.textContent = String(rec.bestSnake || 0);
  }

  function switchGameTab(gameId) {
    if (!els.panes[gameId]) return;
    if (activeGame === 'snake' && gameId !== 'snake') {
      pauseSnake();
    }
    activeGame = gameId;

    els.gameTabs.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.game === gameId);
    });

    Object.entries(els.panes).forEach(([id, pane]) => {
      if (id === gameId) {
        pane.hidden = false;
        pane.classList.add('active');
      } else {
        pane.classList.remove('active');
        pane.hidden = true;
      }
    });

    if (gameId === 'snake') {
      drawSnakeBoard();
    }
    if (window.WeatherFX && window.WeatherFX.notifyLayoutShift) {
      window.WeatherFX.notifyLayoutShift();
    }
  }

  // =====================================================
  // GAME 1: 美食记忆翻牌（调用 237 道真实手绘美食插画）
  // =====================================================
  const memState = {
    cards: [],
    flippedIndices: [],
    moves: 0,
    matchedPairs: 0,
    locked: false
  };

  function collectAllValidDishes() {
    const data = window.WHAT_TO_EAT_DATA;
    const pool = [];
    if (data && Array.isArray(data.categories)) {
      data.categories.forEach((cat) => {
        (cat.dishes || []).forEach((d) => {
          if (SAFE_DISH_RE.test(d.id)) {
            pool.push({
              id: d.id,
              label: d.shortName || d.name
            });
          }
        });
      });
    }
    return pool;
  }

  function shuffleArray(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function initMemoryGame() {
    const allDishes = shuffleArray(collectAllValidDishes());
    const chosen = allDishes.slice(0, 8);
    const deck = shuffleArray(
      chosen.concat(chosen).map((item, idx) => ({
        uid: idx,
        dishId: item.id,
        label: item.label,
        revealed: false,
        matched: false
      }))
    );

    memState.cards = deck;
    memState.flippedIndices = [];
    memState.moves = 0;
    memState.matchedPairs = 0;
    memState.locked = false;

    renderMemoryBoard();
  }

  function renderMemoryBoard() {
    els.memMovesText.textContent = String(memState.moves);
    els.memPairsText.textContent = `${memState.matchedPairs} / 8`;
    syncBestLabels();

    els.memoryBoardGrid.innerHTML = '';
    memState.cards.forEach((card, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mem-card${card.revealed ? ' revealed' : ''}${card.matched ? ' matched' : ''}`;
      btn.setAttribute('aria-label', card.revealed || card.matched ? card.label : '未翻开美食牌');

      if (card.revealed || card.matched) {
        const img = document.createElement('img');
        img.src = `assets/dishes/${card.dishId}.jpg`;
        img.alt = '';
        img.className = 'mem-card-img';
        const span = document.createElement('span');
        span.className = 'mem-card-label';
        span.textContent = card.label;
        btn.appendChild(img);
        btn.appendChild(span);
      } else {
        const back = document.createElement('span');
        back.className = 'mem-card-back';
        back.textContent = '?';
        btn.appendChild(back);
      }

      btn.addEventListener('click', () => handleMemoryCardClick(idx));
      els.memoryBoardGrid.appendChild(btn);
    });
  }

  function handleMemoryCardClick(idx) {
    if (memState.locked) return;
    const card = memState.cards[idx];
    if (!card || card.revealed || card.matched) return;

    card.revealed = true;
    memState.flippedIndices.push(idx);
    renderMemoryBoard();

    if (memState.flippedIndices.length === 2) {
      memState.moves += 1;
      const [i1, i2] = memState.flippedIndices;
      const c1 = memState.cards[i1];
      const c2 = memState.cards[i2];

      if (c1.dishId === c2.dishId) {
        c1.matched = true;
        c2.matched = true;
        memState.flippedIndices = [];
        memState.matchedPairs += 1;
        renderMemoryBoard();

        if (memState.matchedPairs === 8) {
          if (window.StudyHub) {
            window.StudyHub.updateGameRecord('memoryBestMoves', memState.moves);
          }
          syncBestLabels();
          toast(`全部配对成功！共用了 ${memState.moves} 步`);
        }
      } else {
        memState.locked = true;
        setTimeout(() => {
          c1.revealed = false;
          c2.revealed = false;
          memState.flippedIndices = [];
          memState.locked = false;
          renderMemoryBoard();
        }, 560);
      }
    }
  }

  // =====================================================
  // GAME 2: 2048 数字合成
  // =====================================================
  const g2048 = {
    grid: [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0]
    ],
    score: 0,
    prevSnapshot: null
  };

  function cloneGrid(g) {
    return g.map((row) => row.slice());
  }

  function spawnRandom2048Tile(grid) {
    const empties = [];
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 4; c += 1) {
        if (grid[r][c] === 0) empties.push([r, c]);
      }
    }
    if (empties.length === 0) return;
    const [r, c] = empties[Math.floor(Math.random() * empties.length)];
    grid[r][c] = Math.random() < 0.9 ? 2 : 4;
  }

  function init2048() {
    g2048.grid = [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0]
    ];
    g2048.score = 0;
    g2048.prevSnapshot = null;
    spawnRandom2048Tile(g2048.grid);
    spawnRandom2048Tile(g2048.grid);
    render2048();
  }

  function slideAndMergeLine(line) {
    const nonZero = line.filter((v) => v !== 0);
    const merged = [];
    let gained = 0;
    for (let i = 0; i < nonZero.length; i += 1) {
      if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
        const val = nonZero[i] * 2;
        merged.push(val);
        gained += val;
        i += 1;
      } else {
        merged.push(nonZero[i]);
      }
    }
    while (merged.length < 4) merged.push(0);
    return { line: merged, gained };
  }

  function move2048(dir) {
    const before = cloneGrid(g2048.grid);
    const next = cloneGrid(g2048.grid);
    let totalGained = 0;

    if (dir === 'left' || dir === 'right') {
      for (let r = 0; r < 4; r += 1) {
        const row = dir === 'right' ? next[r].slice().reverse() : next[r].slice();
        const res = slideAndMergeLine(row);
        totalGained += res.gained;
        next[r] = dir === 'right' ? res.line.reverse() : res.line;
      }
    } else {
      for (let c = 0; c < 4; c += 1) {
        const col = [next[0][c], next[1][c], next[2][c], next[3][c]];
        if (dir === 'down') col.reverse();
        const res = slideAndMergeLine(col);
        totalGained += res.gained;
        const finalCol = dir === 'down' ? res.line.reverse() : res.line;
        for (let r = 0; r < 4; r += 1) {
          next[r][c] = finalCol[r];
        }
      }
    }

    let changed = false;
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 4; c += 1) {
        if (before[r][c] !== next[r][c]) changed = true;
      }
    }
    if (!changed) return;

    g2048.prevSnapshot = { grid: before, score: g2048.score };
    g2048.grid = next;
    g2048.score += totalGained;
    spawnRandom2048Tile(g2048.grid);

    if (window.StudyHub) {
      window.StudyHub.updateGameRecord('best2048', g2048.score);
    }
    render2048();

    if (is2048GameOver(g2048.grid)) {
      toast(`棋盘已满！本局得分 ${g2048.score}`);
    }
  }

  function is2048GameOver(grid) {
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 4; c += 1) {
        if (grid[r][c] === 0) return false;
        if (c < 3 && grid[r][c] === grid[r][c + 1]) return false;
        if (r < 3 && grid[r][c] === grid[r + 1][c]) return false;
      }
    }
    return true;
  }

  function undo2048() {
    if (!g2048.prevSnapshot) {
      toast('当前没有可撤回的步骤');
      return;
    }
    g2048.grid = g2048.prevSnapshot.grid;
    g2048.score = g2048.prevSnapshot.score;
    g2048.prevSnapshot = null;
    render2048();
  }

  function render2048() {
    els.g2048ScoreText.textContent = String(g2048.score);
    syncBestLabels();

    els.g2048Board.innerHTML = '';
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 4; c += 1) {
        const val = g2048.grid[r][c];
        const cell = document.createElement('div');
        cell.className = 'tile-2048';
        if (val > 0) {
          cell.dataset.v = String(val);
          cell.textContent = String(val);
        }
        els.g2048Board.appendChild(cell);
      }
    }
  }

  // =====================================================
  // GAME 3: 贪吃觅食蛇
  // =====================================================
  const GRID_N = 17;
  const snake = {
    segments: [],
    dir: { x: 1, y: 0 },
    nextDir: { x: 1, y: 0 },
    food: { x: 11, y: 8, emoji: '🍜' },
    score: 0,
    running: false,
    gameOver: false,
    timerId: null
  };

  function initSnake() {
    pauseSnake();
    snake.segments = [
      { x: 6, y: 8 },
      { x: 5, y: 8 },
      { x: 4, y: 8 }
    ];
    snake.dir = { x: 1, y: 0 };
    snake.nextDir = { x: 1, y: 0 };
    snake.score = 0;
    snake.gameOver = false;
    spawnSnakeFood();
    els.snakeScoreText.textContent = '0';
    els.snakeStatusText.textContent = '按开始或方向键出发';
    els.snakeStartPauseBtn.textContent = '开始觅食';
    syncBestLabels();
    drawSnakeBoard();
  }

  function spawnSnakeFood() {
    const occupied = new Set(snake.segments.map((s) => `${s.x},${s.y}`));
    const free = [];
    for (let x = 0; x < GRID_N; x += 1) {
      for (let y = 0; y < GRID_N; y += 1) {
        if (!occupied.has(`${x},${y}`)) free.push({ x, y });
      }
    }
    if (free.length === 0) return;
    const pick = free[Math.floor(Math.random() * free.length)];
    snake.food = {
      x: pick.x,
      y: pick.y,
      emoji: FOOD_EMOJIS[Math.floor(Math.random() * FOOD_EMOJIS.length)]
    };
  }

  function startSnake() {
    if (snake.gameOver) initSnake();
    if (snake.running) return;
    snake.running = true;
    els.snakeStartPauseBtn.textContent = '暂停';
    els.snakeStatusText.textContent = '觅食进行中…';
    snake.timerId = window.setInterval(stepSnake, 145);
  }

  function pauseSnake() {
    snake.running = false;
    if (snake.timerId) {
      clearInterval(snake.timerId);
      snake.timerId = null;
    }
    if (!snake.gameOver && els.snakeStartPauseBtn) {
      els.snakeStartPauseBtn.textContent = snake.score > 0 ? '继续觅食' : '开始觅食';
    }
  }

  function setSnakeDirection(dirName) {
    const map = {
      up: { x: 0, y: -1 },
      down: { x: 0, y: 1 },
      left: { x: -1, y: 0 },
      right: { x: 1, y: 0 }
    };
    const d = map[dirName];
    if (!d) return;
    if (d.x + snake.dir.x === 0 && d.y + snake.dir.y === 0) return;
    snake.nextDir = d;
    if (!snake.running && !snake.gameOver) {
      startSnake();
    }
  }

  function stepSnake() {
    snake.dir = snake.nextDir;
    const head = snake.segments[0];
    const nx = head.x + snake.dir.x;
    const ny = head.y + snake.dir.y;

    const hitWall = nx < 0 || nx >= GRID_N || ny < 0 || ny >= GRID_N;
    const hitSelf = snake.segments.some((s, idx) => idx < snake.segments.length - 1 && s.x === nx && s.y === ny);

    if (hitWall || hitSelf) {
      snake.gameOver = true;
      pauseSnake();
      els.snakeStatusText.textContent = '撞到啦，点击重开再来一局';
      els.snakeStartPauseBtn.textContent = '再来一局';
      toast(`觅食结束！本局得分 ${snake.score}`);
      drawSnakeBoard();
      return;
    }

    snake.segments.unshift({ x: nx, y: ny });
    if (nx === snake.food.x && ny === snake.food.y) {
      snake.score += 10;
      els.snakeScoreText.textContent = String(snake.score);
      if (window.StudyHub) {
        window.StudyHub.updateGameRecord('bestSnake', snake.score);
      }
      syncBestLabels();
      spawnSnakeFood();
    } else {
      snake.segments.pop();
    }

    drawSnakeBoard();
  }

  function drawSnakeBoard() {
    const canvas = els.snakeCanvas;
    if (!canvas) return;
    const size = 340;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cell = size / GRID_N;
    ctx.fillStyle = '#0b1820';
    ctx.fillRect(0, 0, size, size);

    // 淡泥金点阵网格
    ctx.fillStyle = 'rgba(212, 176, 114, 0.22)';
    for (let x = 1; x < GRID_N; x += 1) {
      for (let y = 1; y < GRID_N; y += 1) {
        ctx.fillRect(x * cell - 0.7, y * cell - 0.7, 1.4, 1.4);
      }
    }

    // 食物图标
    ctx.font = '15px -apple-system, BlinkMacSystemFont, "Apple Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      snake.food.emoji,
      snake.food.x * cell + cell / 2,
      snake.food.y * cell + cell / 2 + 1
    );

    // 蛇身（泥金蛇首 + 青玉蛇身）
    snake.segments.forEach((seg, idx) => {
      const pad = idx === 0 ? 1.5 : 2.3;
      const sx = seg.x * cell + pad;
      const sy = seg.y * cell + pad;
      const sw = cell - pad * 2;
      ctx.fillStyle = idx === 0 ? '#e6c78b' : '#4fa8a0';
      ctx.beginPath();
      ctx.roundRect(sx, sy, sw, sw, idx === 0 ? 6 : 4);
      ctx.fill();
    });
  }

  // =====================================================
  // 事件绑定
  // =====================================================
  function bindGameEvents() {
    els.gameTabs.forEach((btn) => {
      btn.addEventListener('click', () => switchGameTab(btn.dataset.game));
    });

    els.gameBackToStudyBtn.addEventListener('click', () => {
      pauseSnake();
      if (window.StudyHub) window.StudyHub.switchModule('study');
    });

    els.gameGoEatBtn.addEventListener('click', () => {
      pauseSnake();
      if (window.EatModule && window.EatModule.applyStudyBreakPreset) {
        window.EatModule.applyStudyBreakPreset();
      }
      if (window.StudyHub) window.StudyHub.switchModule('eat');
    });

    els.memRestartBtn.addEventListener('click', initMemoryGame);
    els.g2048RestartBtn.addEventListener('click', init2048);
    els.g2048UndoBtn.addEventListener('click', undo2048);

    els.dpad2048Btns.forEach((btn) => {
      btn.addEventListener('click', () => move2048(btn.dataset.dir2048));
    });

    // 2048 触屏滑动支持
    let touchStartX = 0;
    let touchStartY = 0;
    els.g2048Board.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length > 0) {
          touchStartX = e.touches[0].clientX;
          touchStartY = e.touches[0].clientY;
        }
      },
      { passive: true }
    );
    els.g2048Board.addEventListener(
      'touchend',
      (e) => {
        if (e.changedTouches.length === 0) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
        if (Math.abs(dx) > Math.abs(dy)) {
          move2048(dx > 0 ? 'right' : 'left');
        } else {
          move2048(dy > 0 ? 'down' : 'up');
        }
      },
      { passive: true }
    );

    els.snakeStartPauseBtn.addEventListener('click', () => {
      if (snake.running) pauseSnake();
      else startSnake();
    });
    els.snakeResetBtn.addEventListener('click', initSnake);

    els.dpadSnakeBtns.forEach((btn) => {
      btn.addEventListener('click', () => setSnakeDirection(btn.dataset.dirsnake));
    });

    // 键盘方向键与 WASD 支持（仅在放松游戏板块激活且未聚焦输入框时生效）
    document.addEventListener('keydown', (e) => {
      if (!window.StudyHub || window.StudyHub.getActiveModule() !== 'games') return;
      const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      const keyMap = {
        ArrowUp: 'up',
        KeyW: 'up',
        ArrowDown: 'down',
        KeyS: 'down',
        ArrowLeft: 'left',
        KeyA: 'left',
        ArrowRight: 'right',
        KeyD: 'right'
      };
      const dir = keyMap[e.code];
      if (!dir) return;

      if (activeGame === 'g2048') {
        e.preventDefault();
        move2048(dir);
      } else if (activeGame === 'snake') {
        e.preventDefault();
        setSnakeDirection(dir);
      }
    });
  }

  function initAllGames() {
    bindGameEvents();
    initMemoryGame();
    init2048();
    initSnake();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAllGames);
  } else {
    initAllGames();
  }
})();
