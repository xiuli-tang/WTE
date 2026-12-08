(() => {
  'use strict';

  const STORAGE_KEY_CONCISE = 'whatToEat.v8.conciseMode';
  const STORAGE_KEY_HISTORY = 'whatToEat.v8.history';
  const SAFE_DISH_ID_RE = /^[a-z]{2,3}-\d{1,3}$/;
  const MAX_STORAGE_BYTES = 8192;

  const data = window.WHAT_TO_EAT_DATA;

  // 预编译全部正则并建立合法菜品 ID 白名单，随后递归冻结全局数据防止运行时篡改
  const validDishIds = new Set();
  const validCategoryIds = new Set();
  const compiledExcludeMap = new Map();
  const compiledFlavorMap = new Map();

  (function prepareAndFreezeSecurityModel() {
    if (!data || !Array.isArray(data.categories)) return;
    data.categories.forEach((cat) => {
      validCategoryIds.add(cat.id);
      (cat.dishes || []).forEach((d) => validDishIds.add(d.id));
    });

    if (data.vibeDimensions) {
      Object.values(data.vibeDimensions).forEach((dim) => {
        (dim.options || []).forEach((opt) => {
          if (opt.excludeRegex) {
            compiledExcludeMap.set(opt.id, new RegExp(opt.excludeRegex));
          }
          if (opt.flavorKeyword) {
            compiledFlavorMap.set(opt.id, new RegExp(opt.flavorKeyword));
          }
        });
      });
    }

    function deepFreeze(obj) {
      if (!obj || typeof obj !== 'object' || Object.isFrozen(obj)) return obj;
      Object.freeze(obj);
      Object.keys(obj).forEach((key) => deepFreeze(obj[key]));
      return obj;
    }
    deepFreeze(data);
  })();

  // 客户端高频脚本/连点限流器（防止恶意脚本狂刷 DOM 与剪贴板）
  const actionTimestamps = new Map();
  let burstWindowStart = 0;
  let burstActionCount = 0;

  function allowAction(actionName, cooldownMs = 240) {
    const now = Date.now();
    if (now - burstWindowStart > 2000) {
      burstWindowStart = now;
      burstActionCount = 0;
    }
    burstActionCount += 1;
    if (burstActionCount > 30) {
      return false;
    }
    const last = actionTimestamps.get(actionName) || 0;
    if (now - last < cooldownMs) {
      return false;
    }
    actionTimestamps.set(actionName, now);
    return true;
  }

  const DIM_TAB_LABELS = {
    weather: '天气',
    mood: '心情',
    bodyState: '状态',
    flavor: '口味',
    allergens: '忌口'
  };

  const state = {
    activePage: 'feed',         // 'feed' | 'oracle' | 'scene' | 'atlas'
    oracleStage: 'idle',        // 'idle' | 'category' | 'dish'
    conciseMode: loadBool(STORAGE_KEY_CONCISE, false),
    diners: 1,
    scenarioId: 'after-school',
    activeDimTab: 'weather',
    // 5 大维度全部支持多选（数组保存选中的 option id）
    vibes: {
      weather: [],
      mood: [],
      bodyState: [],
      flavor: [],
      allergens: []
    },
    vibeDrawerMinimized: window.innerWidth < 820,
    disabledCategoryIds: new Set(),
    selectedCategory: null,
    selectedDish: null,
    currentSurprise: '',
    activeInsightTab: 'mirror', // 'mirror' | 'persona' | 'ritual'
    history: loadSanitizedHistory(STORAGE_KEY_HISTORY),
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

  // 严格校验并清洗 localStorage 历史数据，阻断本地存储投毒与 DOM 注入
  function loadSanitizedHistory(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw || raw.length > MAX_STORAGE_BYTES) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];

      const clean = [];
      for (const item of parsed) {
        if (!item || typeof item !== 'object') continue;
        if (!validCategoryIds.has(item.categoryId)) continue;
        if (!validDishIds.has(item.dishId) || !SAFE_DISH_ID_RE.test(item.dishId)) continue;
        const diners = Number.isInteger(item.diners) ? Math.max(1, Math.min(12, item.diners)) : 1;
        clean.push({
          categoryId: String(item.categoryId),
          dishId: String(item.dishId),
          name: String(item.name || '').slice(0, 48),
          shortName: String(item.shortName || item.name || '').slice(0, 24),
          diners,
          scenarioId: String(item.scenarioId || 'after-school').slice(0, 32),
          scenarioLabel: String(item.scenarioLabel || '').slice(0, 20)
        });
        if (clean.length >= 10) break;
      }
      return clean;
    } catch {
      return [];
    }
  }

  function saveItem(key, val) {
    try {
      const serialized = typeof val === 'string' ? val : JSON.stringify(val);
      if (serialized.length <= MAX_STORAGE_BYTES) {
        localStorage.setItem(key, serialized);
      }
    } catch {
      // ignore
    }
  }

  function getDishCartoonSrc(dishId) {
    if (!SAFE_DISH_ID_RE.test(String(dishId))) {
      return 'assets/hero-portal.jpg';
    }
    return `assets/dishes/${dishId}.jpg`;
  }

  const els = {
    copyToast: document.getElementById('copyToast'),
    copyToastText: document.getElementById('copyToastText'),
    brandHomeBtn: document.getElementById('brandHomeBtn'),
    navLinks: Array.from(document.querySelectorAll('#module-eat .nav-link')),
    pages: {
      feed: document.getElementById('page-feed'),
      oracle: document.getElementById('page-oracle'),
      scene: document.getElementById('page-scene'),
      atlas: document.getElementById('page-atlas')
    },
    verRichBtn: document.getElementById('verRichBtn'),
    verConciseBtn: document.getElementById('verConciseBtn'),

    quickContextJumpBtn: document.getElementById('quickContextJumpBtn'),
    activeContextSummary: document.getElementById('activeContextSummary'),
    expandVibeDockBtn: document.getElementById('expandVibeDockBtn'),
    dockVibeSummaryText: document.getElementById('dockVibeSummaryText'),
    dockMiniEmojis: document.getElementById('dockMiniEmojis'),
    oracleWorkspace: document.getElementById('oracleWorkspace'),
    oracleCardShell: document.getElementById('oracleCardShell'),
    sideVibeDrawer: document.getElementById('sideVibeDrawer'),
    vibeCountHint: document.getElementById('vibeCountHint'),
    clearVibesBtn: document.getElementById('clearVibesBtn'),
    minimizeVibeDrawerBtn: document.getElementById('minimizeVibeDrawerBtn'),
    pickedSummaryStrip: document.getElementById('pickedSummaryStrip'),
    dimTabsBar: document.getElementById('dimTabsBar'),
    vibeRowsContainer: document.getElementById('vibeRowsContainer'),

    stageIdleView: document.getElementById('stageIdleView'),
    idleSubPrompt: document.getElementById('idleSubPrompt'),
    drawCategoryBtn: document.getElementById('drawCategoryBtn'),

    stageCategoryView: document.getElementById('stageCategoryView'),
    catStageTribePill: document.getElementById('catStageTribePill'),
    catStageArtImg: document.getElementById('catStageArtImg'),
    catStageCodeBadge: document.getElementById('catStageCodeBadge'),
    catStageTitle: document.getElementById('catStageTitle'),
    catStagePersonaTitle: document.getElementById('catStagePersonaTitle'),
    catStageTagline: document.getElementById('catStageTagline'),
    drawDishBtn: document.getElementById('drawDishBtn'),
    drawDishBtnLabel: document.getElementById('drawDishBtnLabel'),
    redrawCategoryBtn: document.getElementById('redrawCategoryBtn'),

    stageDishView: document.getElementById('stageDishView'),
    dishCatName: document.getElementById('dishCatName'),
    dishArchetypeCode: document.getElementById('dishArchetypeCode'),
    dishCartoonFrame: document.getElementById('dishCartoonFrame'),
    dishStageArtImg: document.getElementById('dishStageArtImg'),
    conciseModeBadge: document.getElementById('conciseModeBadge'),
    dishFinalTitle: document.getElementById('dishFinalTitle'),
    dishFinalSubtitle: document.getElementById('dishFinalSubtitle'),
    dishQuickTags: document.getElementById('dishQuickTags'),
    activeFactorsEcho: document.getElementById('activeFactorsEcho'),
    copyDeliveryNameBtn: document.getElementById('copyDeliveryNameBtn'),
    copyDeliveryBtnText: document.getElementById('copyDeliveryBtnText'),

    expTabs: Array.from(document.querySelectorAll('.note-tab')),
    explorerContentBox: document.getElementById('explorerContentBox'),
    rerollSubDishBtn: document.getElementById('rerollSubDishBtn'),
    rerollSubDishLabel: document.getElementById('rerollSubDishLabel'),
    restartOracleBtn: document.getElementById('restartOracleBtn'),

    decreaseDinersBtn: document.getElementById('decreaseDinersBtn'),
    increaseDinersBtn: document.getElementById('increaseDinersBtn'),
    exactDinerDisplay: document.getElementById('exactDinerDisplay'),
    dinerPresetsContainer: document.getElementById('dinerPresetsContainer'),
    sceneDinerNote: document.getElementById('sceneDinerNote'),
    scenarioContainer: document.getElementById('scenarioContainer'),
    scenarioTagline: document.getElementById('scenarioTagline'),
    scenePoolStat: document.getElementById('scenePoolStat'),
    saveSceneGoDrawBtn: document.getElementById('saveSceneGoDrawBtn'),

    recentBarWrap: document.getElementById('recentBarWrap'),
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
    }, 2200);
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
    return `${count}人`;
  }

  function getDisplayDishName(dish) {
    return state.conciseMode ? (dish.shortName || dish.name) : dish.name;
  }

  function getDisplayCategoryName(cat) {
    return state.conciseMode ? (cat.shortName || cat.name) : cat.name;
  }

  // 获取所有维度已选中的选项详情列表
  function getSelectedVibeItems(filterDimKey = null) {
    const picked = [];
    Object.entries(state.vibes).forEach(([dimKey, idList]) => {
      if (filterDimKey && dimKey !== filterDimKey) return;
      const dim = data.vibeDimensions[dimKey];
      if (!dim || !Array.isArray(idList)) return;
      idList.forEach((optId) => {
        const found = dim.options.find((o) => o.id === optId);
        if (found) {
          picked.push({
            dimKey,
            isExclusion: Boolean(dim.isExclusion),
            ...found
          });
        }
      });
    });
    return picked;
  }

  // 切换某个可多选选项（自动处理互斥项，如“无辣不欢”与“完全不吃辣”）
  function toggleVibeOption(dimKey, optId) {
    const list = state.vibes[dimKey] || [];
    const idx = list.indexOf(optId);
    if (idx >= 0) {
      list.splice(idx, 1);
    } else {
      // 处理少量天然互斥项，提升体验合理性
      if (dimKey === 'flavor') {
        if (optId === 'spicy_lover') removeIfPresent(list, 'no_spicy');
        if (optId === 'no_spicy') removeIfPresent(list, 'spicy_lover');
      }
      if (dimKey === 'weather') {
        if (optId === 'sunny') {
          removeIfPresent(list, 'snowy');
          removeIfPresent(list, 'drizzle');
          removeIfPresent(list, 'downpour');
        }
        if (optId === 'snowy' || optId === 'drizzle' || optId === 'downpour') {
          removeIfPresent(list, 'sunny');
        }
      }
      list.push(optId);
    }
    state.vibes[dimKey] = list;
  }

  function removeIfPresent(arr, val) {
    const i = arr.indexOf(val);
    if (i >= 0) arr.splice(i, 1);
  }

  // 检查某道菜是否触碰了已勾选的过敏/忌口排除项（使用预编译正则避免重复编译开销）
  function isDishExcludedByAllergens(dish, cat) {
    const activeAllergens = getSelectedVibeItems('allergens');
    if (activeAllergens.length === 0) return false;

    const fullText = `${dish.name} ${dish.shortName || ''} ${dish.subtitle || ''} ${cat ? cat.name : ''}`;
    for (const item of activeAllergens) {
      const re = compiledExcludeMap.get(item.id);
      if (re && re.test(fullText)) {
        return true;
      }
    }
    return false;
  }

  // 根据当前人数、场景与过敏忌口计算有效大类与菜品
  function getEligibleCategories({ includeDisabled = false, ignoreAllergens = false } = {}) {
    const result = [];
    for (const cat of data.categories) {
      if (state.diners < cat.minDiners || state.diners > cat.maxDiners) continue;
      if (!cat.scenarios.includes(state.scenarioId)) continue;

      const eligibleDishes = cat.dishes.filter((d) => {
        if (!d.scenarios.includes(state.scenarioId)) return false;
        if (!ignoreAllergens && isDishExcludedByAllergens(d, cat)) return false;
        return true;
      });

      if (eligibleDishes.length === 0) continue;

      const isEnabled = !state.disabledCategoryIds.has(cat.id);
      if (!includeDisabled && !isEnabled) continue;

      result.push({
        ...cat,
        eligibleDishes,
        isEnabled
      });
    }

    // 极端保护：如果用户把全部忌口都勾上导致 0 道菜，回退为不忽略场景的安全池
    if (result.length === 0 && !ignoreAllergens && !includeDisabled) {
      const relaxed = getEligibleCategories({ includeDisabled: true, ignoreAllergens: false });
      if (relaxed.length > 0) {
        relaxed.forEach((c) => state.disabledCategoryIds.delete(c.id));
        return relaxed;
      }
      return getEligibleCategories({ includeDisabled, ignoreAllergens: true });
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

  // 第一步：结合天气/心情/状态/口味多选标签，加权随机抽取大方向
  function pickWeightedCategory(categories, excludeId = null) {
    if (!categories || categories.length === 0) return null;
    if (categories.length === 1) return categories[0];

    const pool =
      excludeId && categories.length > 1
        ? categories.filter((c) => c.id !== excludeId)
        : categories;

    const pickedVibes = getSelectedVibeItems();
    const tagCounts = {};
    pickedVibes.forEach((v) => {
      (v.boostTags || []).forEach((t) => {
        tagCounts[t] = (tagCounts[t] || 0) + 1;
      });
    });

    const weights = pool.map((cat) => {
      let w = 1.0;
      (cat.vibeTags || []).forEach((tag) => {
        if (tagCounts[tag]) {
          w += 0.9 * tagCounts[tag];
        }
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

  // 第二步：在大类内部，结合用户的口味多选偏好加权随机抽取具体菜品（兼具参与感与随机惊喜）
  function pickWeightedDish(dishes, excludeId = null) {
    if (!dishes || dishes.length === 0) return null;
    if (dishes.length === 1) return dishes[0];

    const pool = excludeId && dishes.length > 1 ? dishes.filter((d) => d.id !== excludeId) : dishes;
    const flavors = getSelectedVibeItems('flavor');
    const states = getSelectedVibeItems('bodyState');

    const weights = pool.map((dish) => {
      let w = 1.0;
      const text = `${dish.name} ${dish.subtitle} ${(dish.tags || []).join(' ')} ${dish.spice}`;

      flavors.forEach((f) => {
        if (f.flavorRule === 'spicy' && /中辣|重辣|麻辣|香辣|酸辣|小米辣|泡椒|红油/.test(text)) {
          w += 2.8;
        }
        if (f.flavorRule === 'non_spicy') {
          if (dish.spice === '不辣') w += 3.5;
          else if (/中辣|重辣/.test(dish.spice)) w *= 0.15;
        }
        const re = compiledFlavorMap.get(f.id);
        if (re && re.test(text)) {
          w += 2.6;
        }
      });

      // 身体状态对具体菜品的微调加权
      states.forEach((st) => {
        if (st.id === 'cold_hands' || st.id === 'dry_throat') {
          if (/汤|煲|砂锅|粥|火锅|煨|炖/.test(text)) w += 1.6;
        }
        if (st.id === 'clean_body' || st.id === 'workout') {
          if (/清爽|高蛋白|不腻|牛|鸡|虾|鱼/.test(text) && dish.spice === '不辣') w += 1.5;
        }
      });

      return Math.max(0.1, w);
    });

    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < pool.length; i += 1) {
      r -= weights[i];
      if (r <= 0) return pool[i];
    }
    return pool[pool.length - 1];
  }

  function pickRandomSurprise() {
    const list = data.surprises || [];
    if (list.length === 0) return '';
    return list[Math.floor(Math.random() * list.length)];
  }

  // 根据菜品特征动态生成它为什么贴合当前天气与心情的自然描述
  function describeDishSensoryFit(dish, cat) {
    const text = `${dish.name} ${dish.subtitle} ${(dish.tags || []).join(' ')}`;
    if (/汤|原汤|金汤|酸汤|清汤|煨|炖|云吞|米线|河粉/.test(text)) {
      return `「${dish.shortName || dish.name}」端上来热汤氤氲、顺滑入味，喝上两口鲜汤再吃主食，胃里和身上一下子就舒展开了`;
    }
    if (/煲|砂锅|石锅|铁锅|干锅|焖/.test(text)) {
      return `「${dish.shortName || dish.name}」用滚烫锅气把香味锁得严严实实，焦香和浓汁混在一起，吃到底还是热乎的`;
    }
    if (/炒|油泼|干拌|燃面|热干面|椒|香锅/.test(text)) {
      return `「${dish.shortName || dish.name}」带着猛火现做的鲜活香气，够味利落、不拖泥带水，几口下去多巴胺立刻就位`;
    }
    if (/脆|酥|生煎|锅贴|猪排|炸|烤|帕尼尼|肉夹馍/.test(text)) {
      return `「${dish.shortName || dish.name}」咬下去外酥里嫩的咔滋口感最能释放压力，咸香扎实又解馋`;
    }
    if (/粥|软|滑蛋|豆腐|蒸/.test(text)) {
      return `「${dish.shortName || dish.name}」口感温润绵密、完全不费牙口，安安静静把肠胃照顾得妥妥帖帖`;
    }
    return `「${dish.shortName || dish.name}」风味干净鲜明、份量恰到好处，吃完满足又没有沉重负担`;
  }

  // =====================================================
  // 顶部栏与右侧 5 维可多选面板渲染
  // =====================================================
  function renderTopAndContext() {
    const sc = getActiveScenario();
    const dText = formatDinersLabel(state.diners);
    els.activeContextSummary.textContent = `${dText} · ${sc.label}`;

    els.verRichBtn.classList.toggle('active', !state.conciseMode);
    els.verConciseBtn.classList.toggle('active', state.conciseMode);

    els.idleSubPrompt.textContent =
      state.diners === 1
        ? `${dText} · ${sc.label} — 可在右侧多选几个天气、心情、口味或忌口，也可以直接盲抽。`
        : `${dText} · ${sc.label} — 先抽个聚餐大方向，再翻具体吃哪套（右侧可多选大家口味与忌口）。`;

    renderVibeDrawerAndDock();
  }

  function setVibeDrawerMinimized(minimized) {
    state.vibeDrawerMinimized = minimized;
    renderVibeDrawerAndDock();
  }

  function renderVibeDrawerAndDock() {
    const allPicked = getSelectedVibeItems();
    const totalPicked = allPicked.length;

    els.oracleWorkspace.classList.toggle('drawer-minimized', state.vibeDrawerMinimized);
    els.expandVibeDockBtn.classList.toggle('hidden', !state.vibeDrawerMinimized);
    els.expandVibeDockBtn.setAttribute('aria-expanded', String(!state.vibeDrawerMinimized));

    if (totalPicked === 0) {
      els.vibeCountHint.textContent = '选填 · 支持多选，解读会联动变化';
      els.dockVibeSummaryText.textContent = '天气·心情·忌口';
      els.dockMiniEmojis.textContent = '';
      els.clearVibesBtn.classList.add('hidden');
      els.pickedSummaryStrip.classList.add('hidden');
    } else {
      els.vibeCountHint.textContent = `已选 ${totalPicked} 项线索（点击标签可取消）`;
      els.dockVibeSummaryText.textContent = `已选 ${totalPicked} 项`;
      els.dockMiniEmojis.textContent = allPicked
        .slice(0, 4)
        .map((p) => p.icon || '')
        .join('');
      els.clearVibesBtn.classList.remove('hidden');
      els.pickedSummaryStrip.classList.remove('hidden');
    }

    // 渲染已选小汇总条
    els.pickedSummaryStrip.innerHTML = '';
    allPicked.forEach((item) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `picked-mini-tag${item.isExclusion ? ' is-exclusion' : ''}`;
      chip.title = '点击移除';
      chip.innerHTML = `<span>${item.icon} ${escapeHTML(item.shortLabel)}</span><span class="rm-x">×</span>`;
      chip.addEventListener('click', () => {
        toggleVibeOption(item.dimKey, item.id);
        onVibeSelectionChanged();
      });
      els.pickedSummaryStrip.appendChild(chip);
    });

    // 渲染 5 大维度切换标签
    els.dimTabsBar.innerHTML = '';
    Object.keys(data.vibeDimensions).forEach((dimKey) => {
      const countInDim = (state.vibes[dimKey] || []).length;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `dim-tab-btn${state.activeDimTab === dimKey ? ' active' : ''}`;
      btn.innerHTML = `${DIM_TAB_LABELS[dimKey] || dimKey}${
        countInDim > 0 ? `<span class="dim-dot-count">·${countInDim}</span>` : ''
      }`;
      btn.addEventListener('click', () => {
        state.activeDimTab = dimKey;
        renderVibeDrawerAndDock();
      });
      els.dimTabsBar.appendChild(btn);
    });

    // 渲染当前激活维度的 10 个可多选胶囊
    els.vibeRowsContainer.innerHTML = '';
    const activeDim = data.vibeDimensions[state.activeDimTab];
    if (!activeDim) return;

    const caption = document.createElement('p');
    caption.className = 'dim-helper-caption';
    caption.textContent = activeDim.isExclusion
      ? '勾选后抽签与菜单将自动排除对应食材（支持多选）'
      : `${activeDim.label}（可同时勾选多项）`;
    els.vibeRowsContainer.appendChild(caption);

    const grid = document.createElement('div');
    grid.className = 'vibe-pills-wrap';

    const selectedIds = state.vibes[state.activeDimTab] || [];
    activeDim.options.forEach((opt) => {
      const isSelected = selectedIds.includes(opt.id);
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = `vibe-pill${isSelected ? ' selected' : ''}${
        activeDim.isExclusion ? ' exclusion-pill' : ''
      }`;
      pill.setAttribute('aria-pressed', String(isSelected));
      pill.innerHTML = `<span>${opt.icon}</span><span>${escapeHTML(opt.shortLabel)}</span>`;
      pill.addEventListener('click', () => {
        toggleVibeOption(state.activeDimTab, opt.id);
        onVibeSelectionChanged();
      });
      grid.appendChild(pill);
    });

    els.vibeRowsContainer.appendChild(grid);
  }

  function onVibeSelectionChanged() {
    if (window.WeatherFX) {
      window.WeatherFX.syncFromVibes(state.vibes.weather);
    }
    renderVibeDrawerAndDock();
    if (window.FoodieHub && window.FoodieHub.syncContextPill) window.FoodieHub.syncContextPill();
    // 如果当前已抽出的菜撞上了新勾选的过敏原，贴心自动帮用户重抽一道安全菜！
    if (
      state.oracleStage === 'dish' &&
      state.selectedDish &&
      isDishExcludedByAllergens(state.selectedDish, state.selectedCategory)
    ) {
      const validCats = getEligibleCategories({ includeDisabled: false });
      const sameCat =
        state.selectedCategory &&
        validCats.find((c) => c.id === state.selectedCategory.id);
      if (sameCat && sameCat.eligibleDishes.length > 0) {
        state.selectedCategory = sameCat;
        state.selectedDish = pickWeightedDish(sameCat.eligibleDishes);
        showToast('已自动为你避开刚勾选的忌口菜品');
      } else if (validCats.length > 0) {
        state.selectedCategory = pickWeightedCategory(validCats);
        state.selectedDish = pickWeightedDish(state.selectedCategory.eligibleDishes);
        showToast('已根据忌口为你换到安全美食');
      }
      renderDishStage({ animateCartoon: true });
      return;
    }

    if (state.oracleStage === 'dish') {
      renderDishEchoBar();
      renderExplorerContent();
    }
    if (state.activePage === 'scene') renderScenePage();
    if (state.activePage === 'atlas') renderAtlasPage();
    if (window.EatFeed && window.EatFeed.onContextChanged) {
      window.EatFeed.onContextChanged();
    }
    if (window.FoodieHub && window.FoodieHub.syncContextPill) {
      window.FoodieHub.syncContextPill();
    }
  }

  // =====================================================
  // 两步渐进揭晓渲染
  // =====================================================
  function transitionToOracleStage(nextStage, renderCallback) {
    if (state.isAnimating) return;
    state.isAnimating = true;
    els.oracleCardShell.classList.add('unsealing');

    if (nextStage !== 'idle' && window.innerWidth < 820) {
      state.vibeDrawerMinimized = true;
    }

    setTimeout(() => {
      state.oracleStage = nextStage;
      if (renderCallback) renderCallback();
      syncStageVisibility();
      els.oracleCardShell.classList.remove('unsealing');
      state.isAnimating = false;
    }, 180);
  }

  function syncStageVisibility() {
    els.stageIdleView.classList.toggle('hidden', state.oracleStage !== 'idle');
    els.stageCategoryView.classList.toggle('hidden', state.oracleStage !== 'category');
    els.stageDishView.classList.toggle('hidden', state.oracleStage !== 'dish');
    renderVibeDrawerAndDock();
    if (window.WeatherFX) {
      window.WeatherFX.notifyLayoutShift();
    }
  }

  function handleFirstDrawCategory() {
    if (!allowAction('drawCategory', 240)) return;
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

    els.catStageTribePill.textContent = `约 ${arch.tribeShare} 的人同款胃口 · 内含 ${cat.eligibleDishes.length} 道可选`;
    els.catStageArtImg.src = cat.art;
    els.catStageArtImg.alt = cat.name;
    els.catStageCodeBadge.textContent = arch.code;
    els.catStageTitle.textContent = catDisplayName;
    els.catStagePersonaTitle.textContent = arch.title;
    els.catStageTagline.textContent = arch.tagline;
    els.drawDishBtnLabel.textContent = `在「${catDisplayName}」里抽一道`;
  }

  function handleSecondDrawDish() {
    if (!allowAction('drawDish', 240)) return;
    if (!state.selectedCategory) return;
    const cats = getEligibleCategories({ includeDisabled: true });
    const freshCat =
      cats.find((c) => c.id === state.selectedCategory.id) ||
      pickWeightedCategory(cats) ||
      state.selectedCategory;
    state.selectedCategory = freshCat;

    const prevDishId = state.selectedDish ? state.selectedDish.id : null;
    const chosenDish = pickWeightedDish(freshCat.eligibleDishes, prevDishId);
    if (!chosenDish) return;

    state.selectedDish = chosenDish;
    state.currentSurprise = pickRandomSurprise();
    state.activeInsightTab = 'mirror';

    transitionToOracleStage('dish', () => {
      renderDishStage({ animateCartoon: true });
      recordHistory(freshCat, chosenDish);
    });
  }

  function renderDishEchoBar() {
    const positivePicked = getSelectedVibeItems().filter((x) => !x.isExclusion);
    const allAllergens = getSelectedVibeItems('allergens');
    const strictExclusions = allAllergens.filter((x) => x.excludeRegex);
    const reminders = allAllergens.filter((x) => x.reminderOnly);

    if (positivePicked.length === 0 && allAllergens.length === 0) {
      els.activeFactorsEcho.classList.add('hidden');
      return;
    }

    const parts = [];
    if (positivePicked.length > 0) {
      parts.push(`已呼应：${positivePicked.map((p) => p.shortLabel).join(' · ')}`);
    }
    if (strictExclusions.length > 0) {
      parts.push(`已避开：${strictExclusions.map((e) => e.shortLabel.replace('过敏', '').replace('不耐', '')).join(' / ')}`);
    }
    if (reminders.length > 0) {
      parts.push('下单记得备注免香菜/折耳根');
    }
    els.activeFactorsEcho.textContent = parts.join('  ｜  ');
    els.activeFactorsEcho.classList.remove('hidden');
  }

  function renderDishStage({ animateCartoon = false } = {}) {
    const cat = state.selectedCategory;
    const dish = state.selectedDish;
    if (!cat || !dish) return;

    const catLabel = getDisplayCategoryName(cat);
    const dishLabel = getDisplayDishName(dish);
    const deliveryKeyword = dish.shortName || dish.name;

    els.dishCatName.textContent = catLabel;
    els.dishArchetypeCode.textContent = cat.archetype.code;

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
      els.dishFinalSubtitle.textContent = `直接复制「${deliveryKeyword}」去外卖软件搜索即可`;
    } else {
      els.dishFinalSubtitle.textContent = dish.subtitle;
    }

    const metaParts = [`约 ${dish.prepTime}`, dish.spice];
    if (!state.conciseMode && dish.tags) {
      metaParts.push(...dish.tags);
    }
    els.dishQuickTags.textContent = metaParts.join('  ·  ');

    renderDishEchoBar();

    els.copyDeliveryBtnText.textContent = `🥢 就吃这个 · 提取外卖搜索词`;
    els.rerollSubDishLabel.textContent = `换一道${catLabel}`;
    syncOracleLikeBtn();

    renderExplorerContent();
  }

  function syncOracleLikeBtn() {
    const btn = document.getElementById('oracleLikeDishBtn');
    const txt = document.getElementById('oracleLikeDishText');
    if (!btn || !txt || !state.selectedDish) return;
    const liked = Boolean(
      window.FoodieHub && window.FoodieHub.isDishLiked && window.FoodieHub.isDishLiked(state.selectedDish.id)
    );
    btn.classList.toggle('is-liked', liked);
    txt.textContent = liked ? '❤️ 已在想吃清单' : '🤍 加入想吃清单';
  }

  // =====================================================
  // 核心：天气 × 心情 × 状态 × 菜品联动解读 + 真诚被夸感 + 惊喜小彩蛋
  // =====================================================
  function renderExplorerContent() {
    const cat = state.selectedCategory;
    const dish = state.selectedDish;
    if (!cat || !dish) return;

    els.expTabs.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.insight === state.activeInsightTab);
    });

    const sc = getActiveScenario();
    const arch = cat.archetype;
    const weatherPicked = getSelectedVibeItems('weather');
    const moodPicked = getSelectedVibeItems('mood');
    const statePicked = getSelectedVibeItems('bodyState');
    const flavorPicked = getSelectedVibeItems('flavor');
    const allergenPicked = getSelectedVibeItems('allergens');

    // 收集所有真诚夸夸语句
    const praisePool = [];
    moodPicked.forEach((m) => m.praise && praisePool.push(m.praise));
    statePicked.forEach((s) => s.praise && praisePool.push(s.praise));
    flavorPicked.forEach((f) => f.praise && praisePool.push(f.praise));

    const blindDrawPraises = [
      '一点不纠结、直接凭直觉开抽的人，内心往往最通透松弛——这份随遇而安的好胃口本身就是难得的福气。',
      '忙归忙，你还是认真来给自己挑顿热乎饭而不是随便应付过去，光是这份好好生活的态度就特别让人欣赏。'
    ];
    const primaryPraise =
      praisePool.length > 0
        ? praisePool[0]
        : blindDrawPraises[dish.id.charCodeAt(dish.id.length - 1) % blindDrawPraises.length];

    if (state.activeInsightTab === 'mirror') {
      // 第 1 段：把用户选的天气 + 心情 + 状态和这道菜的具体口感串成一段自然、有画面感的话
      const sceneFragments = [];
      if (weatherPicked.length > 0) {
        sceneFragments.push(weatherPicked.map((w) => w.weatherScene).join('、'));
      }
      if (moodPicked.length > 0) {
        sceneFragments.push(moodPicked.map((m) => m.moodScene).join('，加上'));
      }
      if (statePicked.length > 0) {
        sceneFragments.push(statePicked.map((s) => s.stateNote).join('；'));
      }

      const dishFit = describeDishSensoryFit(dish, cat);
      const dishFullText = `${dish.name} ${dish.subtitle} ${(dish.tags || []).join(' ')} ${dish.spice}`;
      let flavorTail = '';
      if (flavorPicked.length > 0) {
        const directHit = flavorPicked.some((f) => {
          if (f.flavorRule === 'spicy') return /辣/.test(dishFullText) && dish.spice !== '不辣';
          if (f.flavorRule === 'non_spicy') return dish.spice === '不辣';
          const re = compiledFlavorMap.get(f.id);
          return Boolean(re && re.test(dishFullText));
        });
        const names = flavorPicked.map((f) => f.shortLabel).join('、');
        flavorTail = directHit
          ? `而且正好踩中你想吃「${names}」的那股馋劲。`
          : `顺手按自己喜好调个味（${names}），吃起来就更合心意了。`;
      }

      const p1 =
        sceneFragments.length > 0
          ? `${sceneFragments.join('，')}。这时候遇到它刚刚好——${dishFit}。${flavorTail}`
          : `${sc.tagline}。这时候翻出它很有缘分——${dishFit}。`;

      els.explorerContentBox.innerHTML = `
        <p>${escapeHTML(p1)}</p>
        <p>${escapeHTML(primaryPraise)}</p>
      `;
    } else if (state.activeInsightTab === 'persona') {
      const extraPraise =
        praisePool.length > 1
          ? praisePool.slice(0, 2).join(' ')
          : primaryPraise;

      els.explorerContentBox.innerHTML = `
        <p>${escapeHTML(extraPraise)}</p>
        <p>你今天抽中的是「${escapeHTML(arch.code)} · ${escapeHTML(arch.title)}」（约 ${escapeHTML(arch.tribeShare)} 的人此刻和你同频）。${escapeHTML(arch.hiddenTrait)}</p>
      `;
    } else {
      const reminderList = allergenPicked
        .filter((a) => a.reminderOnly)
        .map((a) => a.reminderOnly);
      const exclusionNames = allergenPicked
        .filter((a) => a.excludeRegex)
        .map((a) => a.shortLabel);

      let safetyLine = '';
      if (exclusionNames.length > 0) {
        safetyLine += `已为你自动过滤掉「${exclusionNames.join('、')}」相关菜品，可放心开吃。`;
      }
      if (reminderList.length > 0) {
        safetyLine += (safetyLine ? ' ' : '') + reminderList.join(' ');
      }

      const surprise = state.currentSurprise || pickRandomSurprise();

      els.explorerContentBox.innerHTML = `
        <p>${escapeHTML(dish.pairing)}${safetyLine ? `（${escapeHTML(safetyLine)}）` : ''}</p>
        <p>${escapeHTML(surprise)}</p>
      `;
    }
  }

  async function copyDeliveryKeyword() {
    if (!state.selectedDish) return;
    if (window.FoodieHub && window.FoodieHub.openDecideSheet) {
      const catName = (state.selectedCategory && state.selectedCategory.name) || '';
      window.FoodieHub.openDecideSheet(state.selectedDish, catName);
      return;
    }
    if (!allowAction('copyKeyword', 450)) return;
    const keyword = state.selectedDish.shortName || state.selectedDish.name;
    try {
      await navigator.clipboard.writeText(keyword);
      showToast(`已复制「${keyword}」`);
    } catch {
      showToast(`搜索词：${keyword}`);
    }
  }

  // =====================================================
  // 页面切换路由
  // =====================================================
  function switchPage(pageId) {
    if (!els.pages[pageId]) return;
    state.activePage = pageId;

    els.navLinks.forEach((link) => {
      const active = link.dataset.page === pageId;
      link.classList.toggle('active', active);
      link.setAttribute('aria-selected', String(active));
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
    if (pageId === 'feed' && window.EatFeed && window.EatFeed.ensureLoaded) {
      window.EatFeed.ensureLoaded();
    }
    if (window.WeatherFX) {
      window.WeatherFX.notifyLayoutShift();
    }
  }

  function toggleConciseMode(nextVal) {
    if (state.conciseMode === nextVal) return;
    state.conciseMode = nextVal;
    saveItem(STORAGE_KEY_CONCISE, String(nextVal));

    renderTopAndContext();
    if (state.oracleStage === 'category') renderCategoryStage();
    if (state.oracleStage === 'dish') renderDishStage();
    if (state.activePage === 'atlas') renderAtlasPage();
    if (window.EatFeed && window.EatFeed.refreshCardLabels) {
      window.EatFeed.refreshCardLabels();
    }

    showToast(nextVal ? '已切到搜外卖短名' : '已切回完整菜名');
  }

  // =====================================================
  // PAGE 2: 人数与场景
  // =====================================================
  function renderScenePage() {
    ensureValidPool();
    const activeCats = getEligibleCategories({ includeDisabled: false });
    const totalDishes = activeCats.reduce((sum, c) => sum + c.eligibleDishes.length, 0);
    const sc = getActiveScenario();

    els.exactDinerDisplay.textContent = `${state.diners}人`;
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
      btn.className = `choice-item${active ? ' active' : ''}`;
      btn.innerHTML = `
        <span class="choice-item-title">${p.label}</span>
        <span class="choice-item-sub">${p.sublabel}</span>
      `;
      btn.addEventListener('click', () => setDiners(p.count));
      els.dinerPresetsContainer.appendChild(btn);
    });

    els.sceneDinerNote.textContent =
      state.diners === 1
        ? `当前为一人食，共有 ${activeCats.length} 个大方向、${totalDishes} 道匹配美食（已结合你的忌口过滤）。`
        : `当前为 ${state.diners} 人聚餐，已切换为 ${activeCats.length} 类聚餐方向、共 ${totalDishes} 套桌餐灵感。`;

    els.scenarioContainer.innerHTML = '';
    data.scenarios.forEach((item) => {
      const active = item.id === state.scenarioId;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `scene-pill${active ? ' active' : ''}`;
      btn.textContent = item.label;
      btn.addEventListener('click', () => setScenario(item.id));
      els.scenarioContainer.appendChild(btn);
    });

    els.scenarioTagline.textContent = sc.tagline;
    els.scenePoolStat.textContent = `当前条件下共有 ${totalDishes} 道候选美食`;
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
    if (window.EatFeed && window.EatFeed.onContextChanged) window.EatFeed.onContextChanged();
    if (window.FoodieHub && window.FoodieHub.syncContextPill) window.FoodieHub.syncContextPill();
  }

  function setScenario(scenarioId) {
    if (scenarioId === state.scenarioId) return;
    state.scenarioId = scenarioId;
    ensureValidPool();
    resetToIdlePortal();
    renderTopAndContext();
    renderScenePage();
    if (window.EatFeed && window.EatFeed.onContextChanged) window.EatFeed.onContextChanged();
    if (window.FoodieHub && window.FoodieHub.syncContextPill) window.FoodieHub.syncContextPill();
  }

  // =====================================================
  // PAGE 3: 全部菜单（237 道手绘美食清爽目录）
  // =====================================================
  function recordHistory(cat, dish) {
    const sc = getActiveScenario();
    const item = {
      categoryId: cat.id,
      dishId: dish.id,
      name: dish.name,
      shortName: dish.shortName || dish.name,
      diners: state.diners,
      scenarioId: sc.id,
      scenarioLabel: sc.label
    };

    if (state.history.length > 0 && state.history[0].dishId === dish.id) return;
    state.history.unshift(item);
    if (state.history.length > 10) state.history.pop();
    saveItem(STORAGE_KEY_HISTORY, state.history);
  }

  function renderAtlasPage() {
    ensureValidPool();
    const allCats = getEligibleCategories({ includeDisabled: true });
    const enabledCount = allCats.filter((c) => c.isEnabled).length;

    els.recentBarWrap.classList.toggle('hidden', state.history.length === 0);
    els.historyList.innerHTML = '';
    state.history.forEach((h) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'recent-item';
      const label = state.conciseMode ? h.shortName : h.name;
      const thumb = document.createElement('img');
      thumb.src = getDishCartoonSrc(h.dishId);
      thumb.alt = '';
      thumb.className = 'recent-thumb';
      thumb.loading = 'lazy';
      const txt = document.createElement('span');
      txt.textContent = label;
      chip.appendChild(thumb);
      chip.appendChild(txt);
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
          state.currentSurprise = pickRandomSurprise();
          state.oracleStage = 'dish';
          renderTopAndContext();
          renderDishStage({ animateCartoon: true });
          syncStageVisibility();
          switchPage('oracle');
        }
      });
      els.historyList.appendChild(chip);
    });

    els.atlasGrid.innerHTML = '';
    allCats.forEach((cat) => {
      const group = document.createElement('div');
      group.className = `catalog-group${cat.isEnabled ? '' : ' disabled-cat'}`;

      const head = document.createElement('div');
      head.className = 'catalog-group-head';
      head.innerHTML = `
        <div class="catalog-title-row">
          <h3 class="catalog-cat-name">${escapeHTML(getDisplayCategoryName(cat))}（${cat.eligibleDishes.length}）</h3>
          <span class="catalog-persona">${escapeHTML(cat.archetype.code)} · ${escapeHTML(cat.archetype.title)}</span>
        </div>
      `;

      const sw = document.createElement('label');
      sw.className = 'minimal-switch';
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
        if (window.FoodieHub && window.FoodieHub.syncContextPill) window.FoodieHub.syncContextPill();
      });
      const slider = document.createElement('span');
      slider.className = 'minimal-slider';
      sw.appendChild(input);
      sw.appendChild(slider);
      head.appendChild(sw);

      const dishesBox = document.createElement('div');
      dishesBox.className = 'catalog-dishes';
      cat.eligibleDishes.forEach((dish) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'catalog-dish-btn';
        const dName = getDisplayDishName(dish);
        btn.title = dName;
        btn.innerHTML = `
          <img src="${getDishCartoonSrc(dish.id)}" alt="" class="catalog-dish-img" loading="lazy" />
          <span class="catalog-dish-name">${escapeHTML(dName)}</span>
        `;
        btn.addEventListener('click', () => {
          state.disabledCategoryIds.delete(cat.id);
          if (window.EatFeed && window.EatFeed.openSpecificDish) {
            switchPage('feed');
            window.EatFeed.openSpecificDish(dish.id);
            return;
          }
          state.selectedCategory = cat;
          state.selectedDish = dish;
          state.currentSurprise = pickRandomSurprise();
          state.oracleStage = 'dish';
          renderTopAndContext();
          renderDishStage({ animateCartoon: true });
          syncStageVisibility();
          switchPage('oracle');
        });
        dishesBox.appendChild(btn);
      });

      group.appendChild(head);
      group.appendChild(dishesBox);
      els.atlasGrid.appendChild(group);
    });
  }

  // =====================================================
  // 事件绑定
  // =====================================================
  function bindEvents() {
    els.navLinks.forEach((link) => {
      link.addEventListener('click', () => switchPage(link.dataset.page));
    });

    els.verRichBtn.addEventListener('click', () => toggleConciseMode(false));
    els.verConciseBtn.addEventListener('click', () => toggleConciseMode(true));

    els.quickContextJumpBtn.addEventListener('click', () => switchPage('scene'));

    els.minimizeVibeDrawerBtn.addEventListener('click', () => {
      setVibeDrawerMinimized(true);
    });

    els.expandVibeDockBtn.addEventListener('click', () => {
      setVibeDrawerMinimized(false);
    });

    els.clearVibesBtn.addEventListener('click', () => {
      Object.keys(state.vibes).forEach((k) => {
        state.vibes[k] = [];
      });
      onVibeSelectionChanged();
    });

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

    const oracleLikeBtn = document.getElementById('oracleLikeDishBtn');
    if (oracleLikeBtn) {
      oracleLikeBtn.addEventListener('click', async () => {
        if (!state.selectedDish || !window.FoodieHub || !window.FoodieHub.toggleFavoriteDish) return;
        await window.FoodieHub.toggleFavoriteDish(state.selectedDish.id);
        syncOracleLikeBtn();
      });
    }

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
      switchPage('feed');
      if (window.EatFeed && window.EatFeed.onContextChanged) {
        window.EatFeed.onContextChanged();
      }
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

  window.EatModule = Object.freeze({
    showToast,
    openSubPage: (pageId) => switchPage(pageId || 'feed'),
    setDinersCount: (cnt) => setDiners(cnt),
    setScenario: (scenarioId) => {
      if (data.scenarios.some((s) => s.id === scenarioId)) setScenario(scenarioId);
    },
    getScenarios: () => data.scenarios.map((s) => ({ id: s.id, label: s.label, tagline: s.tagline })),
    getCategoryFilters: () =>
      data.categories.map((c) => ({
        id: c.id,
        name: c.name,
        enabled: !state.disabledCategoryIds.has(c.id)
      })),
    toggleCategory: (catId) => {
      if (!data.categories.some((c) => c.id === catId)) return false;
      if (state.disabledCategoryIds.has(catId)) {
        state.disabledCategoryIds.delete(catId);
      } else {
        const enabledCnt = data.categories.length - state.disabledCategoryIds.size;
        if (enabledCnt <= 1) return false;
        state.disabledCategoryIds.add(catId);
      }
      ensureValidPool();
      resetToIdlePortal();
      if (state.activePage === 'atlas') renderAtlasPage();
      if (window.EatFeed && window.EatFeed.onContextChanged) window.EatFeed.onContextChanged();
      if (window.FoodieHub && window.FoodieHub.syncContextPill) window.FoodieHub.syncContextPill();
      return true;
    },
    enableAllCategories: () => {
      state.disabledCategoryIds.clear();
      ensureValidPool();
      resetToIdlePortal();
      if (state.activePage === 'atlas') renderAtlasPage();
      if (window.EatFeed && window.EatFeed.onContextChanged) window.EatFeed.onContextChanged();
      if (window.FoodieHub && window.FoodieHub.syncContextPill) window.FoodieHub.syncContextPill();
    },
    getAllergenOptions: () =>
      ((data.vibeDimensions && data.vibeDimensions.allergens && data.vibeDimensions.allergens.options) || []).map((o) => ({
        id: o.id,
        icon: o.icon,
        label: o.shortLabel || o.label
      })),
    getHistoryCount: () => state.history.length,
    isConciseMode: () => state.conciseMode,
    getContextSnapshot: () => ({
      diners: state.diners,
      scenarioId: state.scenarioId,
      scenarioLabel: getActiveScenario().label,
      vibes: {
        weather: state.vibes.weather.slice(),
        mood: state.vibes.mood.slice(),
        bodyState: state.vibes.bodyState.slice(),
        flavor: state.vibes.flavor.slice(),
        allergens: state.vibes.allergens.slice()
      }
    }),
    toggleClueFromFeed: (dimKey, optId) => {
      toggleVibeOption(dimKey, optId);
      onVibeSelectionChanged();
    },
    syncProfileAllergens: (allergenIds) => {
      if (!Array.isArray(allergenIds)) return;
      const validOpts = new Set(
        ((data.vibeDimensions && data.vibeDimensions.allergens && data.vibeDimensions.allergens.options) || []).map((o) => o.id)
      );
      state.vibes.allergens = allergenIds.filter((id) => validOpts.has(id));
      onVibeSelectionChanged();
    },
    refreshOracleLikeButton: () => syncOracleLikeBtn()
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
