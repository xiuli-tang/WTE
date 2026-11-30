(() => {
  const STORAGE_KEY_CONCISE = 'whatToEat.v5.conciseMode';
  const STORAGE_KEY_HISTORY = 'whatToEat.v5.history';

  const data = window.WHAT_TO_EAT_DATA;

  // 默认状态：1人独享 + 放学后，初始隐藏所有大类，右侧可爱天气贴纸栏支持自由收起与展开
  const state = {
    activePage: 'oracle',       // 'oracle' | 'scene' | 'atlas'
    oracleStage: 'idle',        // 'idle' | 'category' | 'dish'
    conciseMode: loadBool(STORAGE_KEY_CONCISE, false),
    diners: 1,
    scenarioId: 'after-school',
    vibes: {
      temperature: null,
      weather: null,
      mood: null
    },
    // 宽屏默认优雅展开在右侧，窄屏分栏默认收起成右上角可爱胶囊以保持画面极致清爽
    vibeDrawerMinimized: window.innerWidth < 860,
    disabledCategoryIds: new Set(),
    selectedCategory: null,
    selectedDish: null,
    resonanceScore: 96,
    activeInsightTab: 'mirror', // 'mirror' | 'persona' | 'ritual'
    history: loadJSON(STORAGE_KEY_HISTORY, []),
    isAnimating: false
  };

  function loadBool(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : raw === 'true';
    } catch {
      return fallback;
    }
  }

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveItem(key, val) {
    try {
      localStorage.setItem(key, typeof val === 'string' ? val : JSON.stringify(val));
    } catch {
      // ignore storage errors
    }
  }

  // 每道菜专属可爱卡通插画路径
  function getDishCartoonSrc(dishId) {
    return `assets/dishes/${dishId}.jpg`;
  }

  // DOM 映射
  const els = {
    copyToast: document.getElementById('copyToast'),
    copyToastText: document.getElementById('copyToastText'),
    brandHomeBtn: document.getElementById('brandHomeBtn'),
    navPills: Array.from(document.querySelectorAll('.nav-pill')),
    pages: {
      oracle: document.getElementById('page-oracle'),
      scene: document.getElementById('page-scene'),
      atlas: document.getElementById('page-atlas')
    },
    verRichBtn: document.getElementById('verRichBtn'),
    verConciseBtn: document.getElementById('verConciseBtn'),

    // 顶部状态与右侧可展开/收起小气象贴纸栏
    quickContextJumpBtn: document.getElementById('quickContextJumpBtn'),
    activeContextSummary: document.getElementById('activeContextSummary'),
    expandVibeDockBtn: document.getElementById('expandVibeDockBtn'),
    dockVibeSummaryText: document.getElementById('dockVibeSummaryText'),
    dockMiniEmojis: document.getElementById('dockMiniEmojis'),
    oracleWorkspace: document.getElementById('oracleWorkspace'),
    sideVibeDrawer: document.getElementById('sideVibeDrawer'),
    vibeCountHint: document.getElementById('vibeCountHint'),
    clearVibesBtn: document.getElementById('clearVibesBtn'),
    minimizeVibeDrawerBtn: document.getElementById('minimizeVibeDrawerBtn'),
    vibeRowsContainer: document.getElementById('vibeRowsContainer'),

    // 三阶段神谕主舞台
    oracleCardShell: document.querySelector('.oracle-card-shell'),
    stageIdleView: document.getElementById('stageIdleView'),
    idleSubPrompt: document.getElementById('idleSubPrompt'),
    drawCategoryBtn: document.getElementById('drawCategoryBtn'),

    stageCategoryView: document.getElementById('stageCategoryView'),
    catStageTribePill: document.getElementById('catStageTribePill'),
    catStageArtImg: document.getElementById('catStageArtImg'),
    catStageCodeBadge: document.getElementById('catStageCodeBadge'),
    catStageIcon: document.getElementById('catStageIcon'),
    catStageTitle: document.getElementById('catStageTitle'),
    catStagePersonaTitle: document.getElementById('catStagePersonaTitle'),
    catStageTagline: document.getElementById('catStageTagline'),
    drawDishBtn: document.getElementById('drawDishBtn'),
    drawDishBtnLabel: document.getElementById('drawDishBtnLabel'),
    redrawCategoryBtn: document.getElementById('redrawCategoryBtn'),

    stageDishView: document.getElementById('stageDishView'),
    dishSparkleLayer: document.getElementById('dishSparkleLayer'),
    dishCatIcon: document.getElementById('dishCatIcon'),
    dishCatName: document.getElementById('dishCatName'),
    dishArchetypeCode: document.getElementById('dishArchetypeCode'),
    dishResonanceScore: document.getElementById('dishResonanceScore'),
    dishCartoonFrame: document.getElementById('dishCartoonFrame'),
    dishStageArtImg: document.getElementById('dishStageArtImg'),
    conciseModeBadge: document.getElementById('conciseModeBadge'),
    dishFinalTitle: document.getElementById('dishFinalTitle'),
    dishFinalSubtitle: document.getElementById('dishFinalSubtitle'),
    dishQuickTags: document.getElementById('dishQuickTags'),
    copyDeliveryNameBtn: document.getElementById('copyDeliveryNameBtn'),
    copyDeliveryBtnText: document.getElementById('copyDeliveryBtnText'),

    expTabs: Array.from(document.querySelectorAll('.exp-tab')),
    explorerContentBox: document.getElementById('explorerContentBox'),
    rerollSubDishBtn: document.getElementById('rerollSubDishBtn'),
    rerollSubDishLabel: document.getElementById('rerollSubDishLabel'),
    restartOracleBtn: document.getElementById('restartOracleBtn'),

    // 场景与人数页
    decreaseDinersBtn: document.getElementById('decreaseDinersBtn'),
    increaseDinersBtn: document.getElementById('increaseDinersBtn'),
    exactDinerDisplay: document.getElementById('exactDinerDisplay'),
    dinerPresetsContainer: document.getElementById('dinerPresetsContainer'),
    sceneDinerNote: document.getElementById('sceneDinerNote'),
    scenarioContainer: document.getElementById('scenarioContainer'),
    scenarioTagline: document.getElementById('scenarioTagline'),
    scenePoolStat: document.getElementById('scenePoolStat'),
    saveSceneGoDrawBtn: document.getElementById('saveSceneGoDrawBtn'),

    // 食格图鉴页
    historyList: document.getElementById('historyList'),
    clearHistoryBtn: document.getElementById('clearHistoryBtn'),
    atlasGrid: document.getElementById('atlasGrid')
  };

  let toastTimer = null;

  function showToast(msg) {
    els.copyToastText.textContent = msg;
    els.copyToast.classList.add('visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.copyToast.classList.remove('visible');
    }, 2300);
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getActiveScenario() {
    return data.scenarios.find((s) => s.id === state.scenarioId) || data.scenarios[0];
  }

  function formatDinersLabel(count) {
    return count === 1 ? '1人独享' : `${count}人同行`;
  }

  function getDisplayDishName(dish) {
    return state.conciseMode ? (dish.shortName || dish.name) : dish.name;
  }

  function getDisplayCategoryName(cat) {
    return state.conciseMode ? (cat.shortName || cat.name) : cat.name;
  }

  function getSelectedVibeItems() {
    const picked = [];
    Object.entries(state.vibes).forEach(([dimKey, optId]) => {
      if (!optId) return;
      const dim = data.vibeDimensions[dimKey];
      if (!dim) return;
      const found = dim.options.find((o) => o.id === optId);
      if (found) picked.push({ dimKey, ...found });
    });
    return picked;
  }

  function getEligibleCategories({ includeDisabled = false } = {}) {
    const result = [];
    for (const cat of data.categories) {
      if (state.diners < cat.minDiners || state.diners > cat.maxDiners) continue;
      if (!cat.scenarios.includes(state.scenarioId)) continue;

      const eligibleDishes = cat.dishes.filter((d) =>
        d.scenarios.includes(state.scenarioId)
      );
      if (eligibleDishes.length === 0) continue;

      const isEnabled = !state.disabledCategoryIds.has(cat.id);
      if (!includeDisabled && !isEnabled) continue;

      result.push({
        ...cat,
        eligibleDishes,
        isEnabled
      });
    }
    return result;
  }

  function ensureValidPool() {
    const active = getEligibleCategories({ includeDisabled: false });
    if (active.length === 0) {
      const all = getEligibleCategories({ includeDisabled: true });
      all.forEach((c) => state.disabledCategoryIds.delete(c.id));
    }
  }

  function pickWeightedCategory(categories, excludeId = null) {
    if (!categories || categories.length === 0) return null;
    if (categories.length === 1) return categories[0];

    const pool =
      excludeId && categories.length > 1
        ? categories.filter((c) => c.id !== excludeId)
        : categories;

    const pickedVibes = getSelectedVibeItems();
    const boostSet = new Set();
    pickedVibes.forEach((v) => (v.boostTags || []).forEach((t) => boostSet.add(t)));

    const weights = pool.map((cat) => {
      let w = 1.0;
      (cat.vibeTags || []).forEach((tag) => {
        if (boostSet.has(tag)) w += 0.85;
      });
      return w;
    });

    const totalWeight = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * totalWeight;
    for (let i = 0; i < pool.length; i += 1) {
      r -= weights[i];
      if (r <= 0) return pool[i];
    }
    return pool[pool.length - 1];
  }

  function pickRandomDish(dishes, excludeId = null) {
    if (!dishes || dishes.length === 0) return null;
    if (dishes.length === 1) return dishes[0];
    const pool = excludeId ? dishes.filter((d) => d.id !== excludeId) : dishes;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function computeResonanceScore() {
    const vibeCount = getSelectedVibeItems().length;
    const base = 92 + vibeCount * 2;
    const jitter = Math.floor(Math.random() * 3);
    return Math.min(99, base + jitter);
  }

  // =====================================================
  // 顶部栏与右侧可收起/展开的可爱小气象贴纸栏渲染
  // =====================================================
  function renderTopAndContext() {
    const sc = getActiveScenario();
    els.activeContextSummary.textContent = `${formatDinersLabel(state.diners)} · ${sc.icon} ${sc.label}`;

    els.verRichBtn.classList.toggle('active', !state.conciseMode);
    els.verConciseBtn.classList.toggle('active', state.conciseMode);

    els.idleSubPrompt.textContent =
      state.diners === 1
        ? `当前守护场：「1人独享 · ${sc.label}」。第一抽先揭晓你的本命食格大类，第二抽再翻出细分单品与手绘卡。`
        : `当前守护场：「${state.diners}人同行 · ${sc.label}」。第一抽先锁定聚餐风格原型，第二抽再揭晓整桌灵感方案。`;

    renderVibeDrawerAndDock();
  }

  function setVibeDrawerMinimized(minimized) {
    state.vibeDrawerMinimized = minimized;
    renderVibeDrawerAndDock();
  }

  function renderVibeDrawerAndDock() {
    const picked = getSelectedVibeItems();
    const count = picked.length;

    // 同步工作区收起/展开状态与右上角糖果胶囊入口
    els.oracleWorkspace.classList.toggle('drawer-minimized', state.vibeDrawerMinimized);
    els.expandVibeDockBtn.classList.toggle('hidden', !state.vibeDrawerMinimized);
    els.expandVibeDockBtn.setAttribute('aria-expanded', String(!state.vibeDrawerMinimized));

    if (count === 0) {
      els.vibeCountHint.textContent = '随心贴选 · 不选也能抽';
      els.dockVibeSummaryText.textContent = '小气象贴纸';
      els.dockMiniEmojis.textContent = '';
      els.clearVibesBtn.classList.add('hidden');
    } else {
      els.vibeCountHint.textContent = `已贴上 ${count} 枚今日心情信号`;
      els.dockVibeSummaryText.textContent = `已贴 ${count} 枚`;
      els.dockMiniEmojis.textContent = picked.map((p) => p.icon || '').join('');
      els.clearVibesBtn.classList.remove('hidden');
    }

    // 渲染右侧可爱糖果色贴纸网格
    els.vibeRowsContainer.innerHTML = '';
    Object.entries(data.vibeDimensions).forEach(([dimKey, dim]) => {
      const group = document.createElement('div');
      group.className = 'vibe-group-block';

      const title = document.createElement('div');
      title.className = 'vibe-group-title';
      title.innerHTML = `<span>${dim.badgeIcon || '✦'}</span><span>${escapeHTML(dim.label)}</span>`;
      group.appendChild(title);

      const grid = document.createElement('div');
      grid.className = 'vibe-stickers-grid';

      dim.options.forEach((opt) => {
        const isSelected = state.vibes[dimKey] === opt.id;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `cute-sticker-btn${isSelected ? ' selected' : ''}`;
        btn.dataset.tone = opt.tone || 'sky';
        btn.setAttribute('aria-pressed', String(isSelected));
        btn.innerHTML = `
          <span class="sticker-bubble" aria-hidden="true">${opt.icon || '✦'}</span>
          <span>${escapeHTML(opt.shortLabel || opt.label)}</span>
        `;
        btn.addEventListener('click', () => {
          state.vibes[dimKey] = isSelected ? null : opt.id;
          renderVibeDrawerAndDock();
          if (state.oracleStage === 'dish') {
            renderExplorerContent();
          }
        });
        grid.appendChild(btn);
      });

      group.appendChild(grid);
      els.vibeRowsContainer.appendChild(group);
    });
  }

  // =====================================================
  // 渐进式三阶段神谕舞台渲染（Stage 0 -> Stage 1 -> Stage 2）
  // =====================================================
  function transitionToOracleStage(nextStage, renderCallback) {
    if (state.isAnimating) return;
    state.isAnimating = true;
    els.oracleCardShell.classList.add('unsealing');

    // 在窄屏浮层模式下，开始抽签时自动帮用户收起悬浮贴纸栏避免遮挡惊喜结果
    if (nextStage !== 'idle' && window.innerWidth < 860) {
      state.vibeDrawerMinimized = true;
    }

    setTimeout(() => {
      state.oracleStage = nextStage;
      if (renderCallback) renderCallback();
      syncStageVisibility();
      els.oracleCardShell.classList.remove('unsealing');
      state.isAnimating = false;
    }, 230);
  }

  function syncStageVisibility() {
    els.stageIdleView.classList.toggle('hidden', state.oracleStage !== 'idle');
    els.stageCategoryView.classList.toggle('hidden', state.oracleStage !== 'category');
    els.stageDishView.classList.toggle('hidden', state.oracleStage !== 'dish');
    renderVibeDrawerAndDock();
  }

  // 第一抽：仅揭晓选中的唯一宽泛大类与食格原型
  function handleFirstDrawCategory() {
    ensureValidPool();
    const cats = getEligibleCategories({ includeDisabled: false });
    if (cats.length === 0) return;

    const prevId = state.selectedCategory ? state.selectedCategory.id : null;
    const chosenCat = pickWeightedCategory(cats, prevId);
    state.selectedCategory = chosenCat;
    state.selectedDish = null;

    transitionToOracleStage('category', () => {
      renderCategoryStage();
    });
  }

  function renderCategoryStage() {
    const cat = state.selectedCategory;
    if (!cat) return;
    const arch = cat.archetype;
    const catDisplayName = getDisplayCategoryName(cat);

    els.catStageTribePill.textContent = `与 ${arch.tribeShare} 同频食客同属「${arch.quadrant}」`;
    els.catStageArtImg.src = cat.art;
    els.catStageArtImg.alt = cat.name;
    els.catStageCodeBadge.textContent = arch.code;
    els.catStageIcon.textContent = cat.icon;
    els.catStageTitle.textContent = catDisplayName;
    els.catStagePersonaTitle.textContent = `「${arch.title}」`;
    els.catStageTagline.textContent = arch.tagline;
    els.drawDishBtnLabel.textContent = `第二抽 · 抽取「${catDisplayName}」细分本命菜`;
  }

  // 第二抽：揭晓具体菜品及其专属可爱手绘卡通插画
  function handleSecondDrawDish() {
    if (!state.selectedCategory) return;
    const cats = getEligibleCategories({ includeDisabled: true });
    const freshCat = cats.find((c) => c.id === state.selectedCategory.id) || state.selectedCategory;
    state.selectedCategory = freshCat;

    const prevDishId = state.selectedDish ? state.selectedDish.id : null;
    const chosenDish = pickRandomDish(freshCat.eligibleDishes, prevDishId);
    if (!chosenDish) return;

    state.selectedDish = chosenDish;
    state.resonanceScore = computeResonanceScore();
    state.activeInsightTab = 'mirror';

    transitionToOracleStage('dish', () => {
      renderDishStage({ animateCartoon: true });
      spawnSparkles();
      recordHistory(freshCat, chosenDish);
    });
  }

  function renderDishStage({ animateCartoon = false } = {}) {
    const cat = state.selectedCategory;
    const dish = state.selectedDish;
    if (!cat || !dish) return;

    const catLabel = getDisplayCategoryName(cat);
    const dishLabel = getDisplayDishName(dish);
    const deliveryKeyword = dish.shortName || dish.name;

    els.dishCatIcon.textContent = cat.icon;
    els.dishCatName.textContent = catLabel;
    els.dishArchetypeCode.textContent = cat.archetype.code;
    els.dishResonanceScore.textContent = `今日磁场契合度 ${state.resonanceScore}%`;

    // 加载该道菜专属的可爱手绘卡通插画，失败时优雅回退至品类插画
    els.dishStageArtImg.onerror = () => {
      els.dishStageArtImg.onerror = null;
      els.dishStageArtImg.src = cat.art;
    };
    els.dishStageArtImg.src = getDishCartoonSrc(dish.id);
    els.dishStageArtImg.alt = dishLabel;

    if (animateCartoon) {
      els.dishCartoonFrame.classList.remove('pop-anim');
      void els.dishCartoonFrame.offsetWidth;
      els.dishCartoonFrame.classList.add('pop-anim');
    }

    els.conciseModeBadge.classList.toggle('hidden', !state.conciseMode);
    els.dishFinalTitle.textContent = dishLabel;

    if (state.conciseMode) {
      els.dishFinalSubtitle.textContent = `${cat.name}精选 · 建议直接在美团/饿了么搜索「${deliveryKeyword}」`;
    } else {
      els.dishFinalSubtitle.textContent = dish.subtitle;
    }

    els.dishQuickTags.innerHTML = '';
    els.dishQuickTags.appendChild(createTag(`⏱ ${dish.prepTime}`, true));
    els.dishQuickTags.appendChild(createTag(`🌶 ${dish.spice}`, false));
    if (!state.conciseMode) {
      (dish.tags || []).forEach((t) => els.dishQuickTags.appendChild(createTag(t, false)));
    }

    els.copyDeliveryBtnText.textContent = `复制外卖词「${deliveryKeyword}」`;
    els.rerollSubDishLabel.textContent = `在「${catLabel}」里换一道`;

    renderExplorerContent();
  }

  function createTag(text, isPrimary) {
    const span = document.createElement('span');
    span.className = `q-tag${isPrimary ? ' primary' : ''}`;
    span.textContent = text;
    return span;
  }

  function renderExplorerContent() {
    const cat = state.selectedCategory;
    const dish = state.selectedDish;
    if (!cat || !dish) return;

    els.expTabs.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.insight === state.activeInsightTab);
    });

    const sc = getActiveScenario();
    const pickedVibes = getSelectedVibeItems();
    const arch = cat.archetype;

    if (state.activeInsightTab === 'mirror') {
      const vibeContextSentences = pickedVibes.map((v) => v.resonancePhrase).join('；');
      const opening = vibeContextSentences
        ? `${vibeContextSentences}。`
        : `在「${formatDinersLabel(state.diners)} · ${sc.label}」的节拍里，${sc.tagline}。`;

      els.explorerContentBox.innerHTML = `
        <p style="margin:0 0 6px;"><strong>✦ 专属状态映射：</strong>${escapeHTML(opening)}</p>
        <p style="margin:0;">${escapeHTML(arch.mirror)}</p>
      `;
    } else if (state.activeInsightTab === 'persona') {
      els.explorerContentBox.innerHTML = `
        <p style="margin:0 0 6px;"><strong>✦ 归属星群：</strong>你今日落入<strong>「${escapeHTML(arch.quadrant)} · ${escapeHTML(arch.title)}」</strong>，约有 <strong>${escapeHTML(arch.tribeShare)}</strong> 的同频食客在相似心境下与你做出同样选择。</p>
        <p style="margin:0;">${escapeHTML(arch.hiddenTrait)}</p>
      `;
    } else {
      const tableTip =
        state.diners === 1
          ? '一人食黄金法则：主食单品配一份小食或冰饮，吃得自在又满足。'
          : `${state.diners}人同桌建议：围绕这道核心风味搭配 ${state.diners} 道左右互补小菜或饮品，桌面氛围最融洽。`;

      els.explorerContentBox.innerHTML = `
        <p style="margin:0 0 6px;"><strong>✦ 灵魂吃法：</strong>${escapeHTML(dish.pairing)}</p>
        <p style="margin:0;"><strong>✦ 点单参考：</strong>${escapeHTML(tableTip)}</p>
      `;
    }
  }

  function spawnSparkles() {
    els.dishSparkleLayer.innerHTML = '';
    const glyphs = ['✦', '✨', '⋆', '✧', '✦'];
    glyphs.forEach((g, idx) => {
      const el = document.createElement('span');
      el.className = 'spark-particle';
      el.textContent = g;
      el.style.left = `${18 + idx * 16}%`;
      el.style.top = `${18 + (idx % 2) * 14}%`;
      el.style.color = idx % 2 === 0 ? '#0071e3' : '#0d9488';
      el.style.animationDelay = `${idx * 50}ms`;
      els.dishSparkleLayer.appendChild(el);
    });
  }

  async function copyDeliveryKeyword() {
    if (!state.selectedDish) return;
    const keyword = state.selectedDish.shortName || state.selectedDish.name;
    try {
      await navigator.clipboard.writeText(keyword);
      showToast(`已复制「${keyword}」，可直接去外卖 App 粘贴搜索`);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = keyword;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } catch {
        // ignore
      }
      document.body.removeChild(ta);
      showToast(`外卖关键词：${keyword}`);
    }
  }

  // =====================================================
  // 页面切换路由
  // =====================================================
  function switchPage(pageId) {
    if (!els.pages[pageId]) return;
    state.activePage = pageId;

    els.navPills.forEach((pill) => {
      const active = pill.dataset.page === pageId;
      pill.classList.toggle('active', active);
      pill.setAttribute('aria-selected', String(active));
    });

    Object.entries(els.pages).forEach(([id, panel]) => {
      if (id === pageId) {
        panel.hidden = false;
        panel.classList.remove('active');
        void panel.offsetWidth;
        panel.classList.add('active');
      } else {
        panel.classList.remove('active');
        panel.hidden = true;
      }
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (pageId === 'scene') renderScenePage();
    if (pageId === 'atlas') renderAtlasPage();
  }

  function toggleConciseMode(nextVal) {
    if (state.conciseMode === nextVal) return;
    state.conciseMode = nextVal;
    saveItem(STORAGE_KEY_CONCISE, String(nextVal));

    renderTopAndContext();
    if (state.oracleStage === 'category') renderCategoryStage();
    if (state.oracleStage === 'dish') renderDishStage();
    if (state.activePage === 'atlas') renderAtlasPage();

    showToast(
      nextVal
        ? '已切换至「🛵 外卖极简版」：菜名精简，搜同款更准'
        : '已切换至「✨ 灵感详尽版」：展示完整风味与解读'
    );
  }

  // =====================================================
  // PAGE 2: 场景与人数定制页渲染
  // =====================================================
  function renderScenePage() {
    ensureValidPool();
    const activeCats = getEligibleCategories({ includeDisabled: false });
    const totalDishes = activeCats.reduce((sum, c) => sum + c.eligibleDishes.length, 0);
    const sc = getActiveScenario();

    els.exactDinerDisplay.textContent = `${state.diners} 人`;
    els.decreaseDinersBtn.disabled = state.diners <= 1;
    els.increaseDinersBtn.disabled = state.diners >= 12;

    els.dinerPresetsContainer.innerHTML = '';
    data.dinerPresets.forEach((p) => {
      const active =
        (p.count === 1 && state.diners === 1) ||
        (p.count === 2 && state.diners === 2) ||
        (p.count === 4 && state.diners >= 3 && state.diners <= 4) ||
        (p.count === 6 && state.diners >= 5);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `preset-tile${active ? ' active' : ''}`;
      btn.innerHTML = `
        <span class="preset-tile-title">${p.label}</span>
        <span class="preset-tile-sub">${p.sublabel}</span>
      `;
      btn.addEventListener('click', () => setDiners(p.count));
      els.dinerPresetsContainer.appendChild(btn);
    });

    els.sceneDinerNote.textContent =
      state.diners === 1
        ? `一人食格模式：已唤醒 ${activeCats.length} 种独享饮食原型，第一抽随机揭晓大类，第二抽锁定细分美食与手绘卡。`
        : `${state.diners}人欢聚模式：已切换至 ${activeCats.length} 种多人共享聚餐原型（火锅、热炒、烤鱼、烧烤等）。`;

    els.scenarioContainer.innerHTML = '';
    data.scenarios.forEach((item) => {
      const active = item.id === state.scenarioId;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `scenario-btn${active ? ' active' : ''}`;
      btn.innerHTML = `<span aria-hidden="true">${item.icon}</span><span>${escapeHTML(item.label)}</span>`;
      btn.addEventListener('click', () => setScenario(item.id));
      els.scenarioContainer.appendChild(btn);
    });

    els.scenarioTagline.textContent = `${sc.icon} ${sc.label}：${sc.tagline}`;
    els.scenePoolStat.textContent = `当前磁场已就绪：共 ${totalDishes} 道手绘美味隐于幕后`;
  }

  function resetToIdlePortal() {
    state.oracleStage = 'idle';
    state.selectedCategory = null;
    state.selectedDish = null;
    syncStageVisibility();
  }

  function setDiners(count) {
    const clamped = Math.max(1, Math.min(12, count));
    if (clamped === state.diners) return;
    state.diners = clamped;
    ensureValidPool();
    resetToIdlePortal();
    renderTopAndContext();
    renderScenePage();
  }

  function setScenario(scenarioId) {
    if (scenarioId === state.scenarioId) return;
    state.scenarioId = scenarioId;
    ensureValidPool();
    resetToIdlePortal();
    renderTopAndContext();
    renderScenePage();
  }

  // =====================================================
  // PAGE 3: 食格图鉴与足迹渲染（展示每道菜的可爱卡通插画）
  // =====================================================
  function recordHistory(cat, dish) {
    const sc = getActiveScenario();
    const item = {
      categoryId: cat.id,
      catIcon: cat.icon,
      dishId: dish.id,
      name: dish.name,
      shortName: dish.shortName || dish.name,
      diners: state.diners,
      scenarioId: sc.id,
      scenarioLabel: sc.label
    };

    if (state.history.length > 0 && state.history[0].dishId === dish.id) return;
    state.history.unshift(item);
    if (state.history.length > 8) state.history.pop();
    saveItem(STORAGE_KEY_HISTORY, state.history);
  }

  function renderAtlasPage() {
    ensureValidPool();
    const allCats = getEligibleCategories({ includeDisabled: true });
    const enabledCount = allCats.filter((c) => c.isEnabled).length;

    // 历史足迹（带小卡通缩略图）
    els.historyList.innerHTML = '';
    if (state.history.length === 0) {
      const empty = document.createElement('span');
      empty.className = 'hist-sub';
      empty.textContent = '尚未开启今日食签，去「食格盲盒」完成两步抽取吧～';
      els.historyList.appendChild(empty);
    } else {
      state.history.forEach((h) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'hist-chip';
        const label = state.conciseMode ? h.shortName : h.name;
        chip.innerHTML = `
          <img src="${getDishCartoonSrc(h.dishId)}" alt="" class="hist-thumb" loading="lazy" />
          <strong>${escapeHTML(label)}</strong>
          <span class="hist-sub">${h.diners}人·${escapeHTML(h.scenarioLabel)}</span>
        `;
        chip.addEventListener('click', () => {
          const foundCat = data.categories.find((c) => c.id === h.categoryId);
          const foundDish = foundCat && foundCat.dishes.find((d) => d.id === h.dishId);
          if (foundCat && foundDish) {
            state.diners = h.diners;
            state.scenarioId = h.scenarioId;
            state.disabledCategoryIds.delete(foundCat.id);
            const refreshed = getEligibleCategories({ includeDisabled: false });
            state.selectedCategory = refreshed.find((c) => c.id === foundCat.id) || foundCat;
            state.selectedDish = foundDish;
            state.resonanceScore = computeResonanceScore();
            state.oracleStage = 'dish';
            renderTopAndContext();
            renderDishStage({ animateCartoon: true });
            syncStageVisibility();
            switchPage('oracle');
          }
        });
        els.historyList.appendChild(chip);
      });
    }

    // Bento 图鉴卡片（每道菜展示专属卡通插画缩略图）
    els.atlasGrid.innerHTML = '';
    allCats.forEach((cat) => {
      const card = document.createElement('div');
      card.className = `atlas-card${cat.isEnabled ? '' : ' disabled-cat'}`;

      const head = document.createElement('div');
      head.className = 'atlas-card-head';
      head.innerHTML = `
        <div class="atlas-thumb-group">
          <img src="${cat.art}" alt="" class="atlas-mini-art" loading="lazy" />
          <div>
            <h3 class="atlas-cat-title">${cat.icon} ${escapeHTML(getDisplayCategoryName(cat))}</h3>
            <span class="atlas-persona-tag">${escapeHTML(cat.archetype.code)} · ${escapeHTML(cat.archetype.title)}</span>
          </div>
        </div>
      `;

      const sw = document.createElement('label');
      sw.className = 'ios-switch';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = cat.isEnabled;
      input.setAttribute('aria-label', `启用${cat.name}`);
      input.addEventListener('change', () => {
        if (!input.checked && enabledCount <= 1) {
          input.checked = true;
          return;
        }
        if (input.checked) state.disabledCategoryIds.delete(cat.id);
        else state.disabledCategoryIds.add(cat.id);
        renderAtlasPage();
      });
      const slider = document.createElement('span');
      slider.className = 'ios-slider';
      sw.appendChild(input);
      sw.appendChild(slider);
      head.appendChild(sw);

      const dishesBox = document.createElement('div');
      dishesBox.className = 'atlas-dishes-wrap';
      cat.eligibleDishes.forEach((dish) => {
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = 'atlas-dish-pill';
        const dName = getDisplayDishName(dish);
        pill.title = dName;
        pill.innerHTML = `
          <img src="${getDishCartoonSrc(dish.id)}" alt="" class="atlas-dish-cartoon" loading="lazy" />
          <span class="atlas-dish-text">${escapeHTML(dName)}</span>
        `;
        pill.addEventListener('click', () => {
          state.disabledCategoryIds.delete(cat.id);
          state.selectedCategory = cat;
          state.selectedDish = dish;
          state.resonanceScore = computeResonanceScore();
          state.oracleStage = 'dish';
          renderTopAndContext();
          renderDishStage({ animateCartoon: true });
          syncStageVisibility();
          switchPage('oracle');
        });
        dishesBox.appendChild(pill);
      });

      card.appendChild(head);
      card.appendChild(dishesBox);
      els.atlasGrid.appendChild(card);
    });
  }

  // =====================================================
  // 事件绑定
  // =====================================================
  function bindEvents() {
    els.navPills.forEach((pill) => {
      pill.addEventListener('click', () => switchPage(pill.dataset.page));
    });

    els.brandHomeBtn.addEventListener('click', () => switchPage('oracle'));
    els.brandHomeBtn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        switchPage('oracle');
      }
    });

    els.verRichBtn.addEventListener('click', () => toggleConciseMode(false));
    els.verConciseBtn.addEventListener('click', () => toggleConciseMode(true));

    els.quickContextJumpBtn.addEventListener('click', () => switchPage('scene'));

    // 右侧小气象贴纸栏：收起 & 展开切换
    els.minimizeVibeDrawerBtn.addEventListener('click', () => {
      setVibeDrawerMinimized(true);
    });

    els.expandVibeDockBtn.addEventListener('click', () => {
      setVibeDrawerMinimized(false);
    });

    els.clearVibesBtn.addEventListener('click', () => {
      state.vibes.temperature = null;
      state.vibes.weather = null;
      state.vibes.mood = null;
      renderVibeDrawerAndDock();
      if (state.oracleStage === 'dish') renderExplorerContent();
    });

    // 渐进式两步抽取
    els.drawCategoryBtn.addEventListener('click', handleFirstDrawCategory);
    els.redrawCategoryBtn.addEventListener('click', handleFirstDrawCategory);
    els.drawDishBtn.addEventListener('click', handleSecondDrawDish);
    els.rerollSubDishBtn.addEventListener('click', handleSecondDrawDish);

    els.restartOracleBtn.addEventListener('click', () => {
      transitionToOracleStage('idle', () => {
        state.selectedCategory = null;
        state.selectedDish = null;
      });
    });

    els.copyDeliveryNameBtn.addEventListener('click', copyDeliveryKeyword);

    els.expTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        state.activeInsightTab = tab.dataset.insight;
        renderExplorerContent();
      });
    });

    els.decreaseDinersBtn.addEventListener('click', () => setDiners(state.diners - 1));
    els.increaseDinersBtn.addEventListener('click', () => setDiners(state.diners + 1));

    els.saveSceneGoDrawBtn.addEventListener('click', () => {
      resetToIdlePortal();
      switchPage('oracle');
    });

    els.clearHistoryBtn.addEventListener('click', () => {
      state.history = [];
      saveItem(STORAGE_KEY_HISTORY, []);
      renderAtlasPage();
    });
  }

  function init() {
    bindEvents();
    renderTopAndContext();
    syncStageVisibility();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
