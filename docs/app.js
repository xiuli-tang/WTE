(() => {
  'use strict';

  const STORAGE_KEY_HISTORY = 'whatToEat.v8.history';
  const STORAGE_KEY_REGRET_PREFIX = 'wteSoloDecider.v1.';
  const STORAGE_KEY_DINING_CTX = 'wteDiningContext.v1';
  const SAFE_DISH_ID_RE = /^[a-z]{2,3}-\d{1,3}$/;
  const MAX_STORAGE_BYTES = 8192;

  const data = window.WHAT_TO_EAT_DATA;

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

  function loadSavedDiningContext() {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY_DINING_CTX);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      return {
        diners: parsed.diners >= 1 && parsed.diners <= 12 ? Math.round(parsed.diners) : 1,
        scenarioId:
          parsed.scenarioId && data.scenarios.some((s) => s.id === parsed.scenarioId)
            ? parsed.scenarioId
            : 'quick-lunch',
        disabledCategoryIds: Array.isArray(parsed.disabledCategoryIds)
          ? parsed.disabledCategoryIds.filter((id) => validCategoryIds.has(id))
          : []
      };
    } catch {
      return null;
    }
  }

  const initialSavedCtx = loadSavedDiningContext();

  const state = {
    activePage: 'atlas', // 'oracle' 已独立为 decide.html
    deciderStage: 'idle',
    diners: initialSavedCtx ? initialSavedCtx.diners : 1,
    scenarioId: initialSavedCtx ? initialSavedCtx.scenarioId : 'quick-lunch',
    vibes: {
      weather: [],
      mood: [],
      bodyState: [],
      flavor: [],
      allergens: []
    },
    disabledCategoryIds: new Set(initialSavedCtx ? initialSavedCtx.disabledCategoryIds : []),
    selectedCategory: null,
    selectedDish: null,
    banTriplet: [],
    bannedCategory: null,
    decreeCode: '',
    isRolling: false,
    history: loadSanitizedHistory(STORAGE_KEY_HISTORY)
  };

  function persistDiningContext() {
    try {
      sessionStorage.setItem(
        STORAGE_KEY_DINING_CTX,
        JSON.stringify({
          diners: state.diners,
          scenarioId: state.scenarioId,
          disabledCategoryIds: Array.from(state.disabledCategoryIds)
        })
      );
    } catch {
      // ignore
    }
  }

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
          scenarioId: String(item.scenarioId || 'quick-lunch').slice(0, 32),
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

  const $ = (id) => document.getElementById(id);

  const els = {
    copyToast: $('copyToast'),
    copyToastText: $('copyToastText'),
    navLinks: Array.from(document.querySelectorAll('#module-eat .nav-link')),
    pages: {
      feed: $('page-feed'),
      oracle: $('page-oracle'),
      scene: $('page-scene'),
      atlas: $('page-atlas')
    },

    // 全新【替我拍板】元素
    modeSoloDecideBtn: $('modeSoloDecideBtn'),
    modeGroupDecideBtn: $('modeGroupDecideBtn'),
    deciderSoloIdleView: $('deciderSoloIdleView'),
    soloRegretQuotaPill: $('soloRegretQuotaPill'),
    deciderSoloSubtext: $('deciderSoloSubtext'),
    startSoloDecideBtn: $('startSoloDecideBtn'),

    deciderGroupBanView: $('deciderGroupBanView'),
    groupContextBadge: $('groupContextBadge'),
    copyGroupLinkBtn: $('copyGroupLinkBtn'),
    groupBanSubtext: $('groupBanSubtext'),
    groupBanCardsGrid: $('groupBanCardsGrid'),
    refreshBanTripletBtn: $('refreshBanTripletBtn'),

    deciderRollingView: $('deciderRollingView'),
    rollingStatusText: $('rollingStatusText'),
    rollingCardFrame: $('rollingCardFrame'),
    rollingCatTag: $('rollingCatTag'),
    rollingDishImg: $('rollingDishImg'),
    rollingDishName: $('rollingDishName'),
    rollingProgressBar: $('rollingProgressBar'),

    deciderVerdictView: $('deciderVerdictView'),
    verdictStampBadge: $('verdictStampBadge'),
    verdictQuotaNote: $('verdictQuotaNote'),
    verdictArtFrame: $('verdictArtFrame'),
    verdictDishImg: $('verdictDishImg'),
    verdictMetaLine: $('verdictMetaLine'),
    verdictDishTitle: $('verdictDishTitle'),
    verdictOneLiner: $('verdictOneLiner'),

    groupVerdictPlaque: $('groupVerdictPlaque'),
    decreeHeaderTitle: $('decreeHeaderTitle'),
    decreeBodyText: $('decreeBodyText'),
    copyVerdictDecreeBtn: $('copyVerdictDecreeBtn'),

    verdictOpenDecideBtn: $('verdictOpenDecideBtn'),
    oracleLikeDishBtn: $('oracleLikeDishBtn'),
    oracleLikeDishText: $('oracleLikeDishText'),
    useSoloRegretBtn: $('useSoloRegretBtn'),
    soloRegretLockedNote: $('soloRegretLockedNote'),
    restartGroupGameBtn: $('restartGroupGameBtn'),

    // 人数与场景完整页
    decreaseDinersBtn: $('decreaseDinersBtn'),
    increaseDinersBtn: $('increaseDinersBtn'),
    exactDinerDisplay: $('exactDinerDisplay'),
    dinerPresetsContainer: $('dinerPresetsContainer'),
    sceneDinerNote: $('sceneDinerNote'),
    scenarioContainer: $('scenarioContainer'),
    scenarioTagline: $('scenarioTagline'),
    scenePoolStat: $('scenePoolStat'),
    saveSceneGoDrawBtn: $('saveSceneGoDrawBtn'),

    // 全部菜单页
    recentBarWrap: $('recentBarWrap'),
    historyList: $('historyList'),
    clearHistoryBtn: $('clearHistoryBtn'),
    atlasGrid: $('atlasGrid')
  };

  let toastTimer = null;

  function showToast(msg) {
    if (!els.copyToast || !els.copyToastText) return;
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
    return `${count}人`;
  }

  function removeIfPresent(arr, val) {
    const idx = arr.indexOf(val);
    if (idx >= 0) arr.splice(idx, 1);
  }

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

  function toggleVibeOption(dimKey, optId) {
    const list = state.vibes[dimKey] || [];
    const idx = list.indexOf(optId);
    if (idx >= 0) {
      list.splice(idx, 1);
    } else {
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
        if (optId === 'snowy' || optId === 'downpour') {
          removeIfPresent(list, 'sunny');
        }
      }
      list.push(optId);
    }
  }

  function isDishExcludedByAllergens(dish, cat) {
    const activeAllergens = getSelectedVibeItems('allergens');
    if (activeAllergens.length === 0) return false;
    const fullText = `${dish.name} ${dish.shortName || ''} ${dish.subtitle || ''} ${cat ? cat.name : ''}`;
    for (const item of activeAllergens) {
      const re = compiledExcludeMap.get(item.id);
      if (re && re.test(fullText)) return true;
    }
    return false;
  }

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

  // =====================================================
  // 单人拍板「本餐仅限 1 次反悔」状态存储（按今日日期 + 就餐场景隔离）
  // =====================================================
  function getTodayKey() {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${STORAGE_KEY_REGRET_PREFIX}${yyyy}${mm}${dd}.${state.scenarioId}`;
  }

  function loadSoloMealLock() {
    try {
      const raw = sessionStorage.getItem(getTodayKey());
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !validDishIds.has(parsed.dishId) || !validCategoryIds.has(parsed.catId)) return null;
      return {
        dishId: parsed.dishId,
        catId: parsed.catId,
        regretsUsed: parsed.regretsUsed >= 1 ? 1 : 0
      };
    } catch {
      return null;
    }
  }

  function saveSoloMealLock(dishId, catId, regretsUsed) {
    try {
      sessionStorage.setItem(
        getTodayKey(),
        JSON.stringify({ dishId, catId, regretsUsed: regretsUsed >= 1 ? 1 : 0 })
      );
    } catch {
      // ignore
    }
  }

  function findCatAndDishById(catId, dishId) {
    const cat = data.categories.find((c) => c.id === catId);
    const dish = cat && (cat.dishes || []).find((d) => d.id === dishId);
    if (!cat || !dish) return null;
    if (isDishExcludedByAllergens(dish, cat)) return null;
    return { cat, dish };
  }

  // =====================================================
  // 全新【⚡ 替我拍板】舞台控制（单人 1.5秒闪选 + 多人 3选Ban1 饭局判决书）
  // =====================================================
  function showDeciderSubView(stageName) {
    state.deciderStage = stageName;
    const views = {
      idle: els.deciderSoloIdleView,
      group_ban: els.deciderGroupBanView,
      rolling: els.deciderRollingView,
      verdict: els.deciderVerdictView
    };
    Object.entries(views).forEach(([k, node]) => {
      if (node) node.classList.toggle('hidden', k !== stageName);
    });

    if (els.modeSoloDecideBtn && els.modeGroupDecideBtn) {
      const isSolo = state.diners === 1;
      els.modeSoloDecideBtn.classList.toggle('active', isSolo);
      els.modeGroupDecideBtn.classList.toggle('active', !isSolo);
    }
  }

  function isOracleCurrentlyVisible() {
    if (state.activePage !== 'oracle') return false;
    if (window.FoodieHub && window.FoodieHub.getActiveModule) {
      return window.FoodieHub.getActiveModule() === 'eat';
    }
    const eatPane = document.getElementById('module-eat');
    return Boolean(eatPane && !eatPane.hidden);
  }

  function resetDeciderForCurrentContext({ autoRollSolo = false } = {}) {
    if (state.isRolling) return;
    const sc = getActiveScenario();

    if (state.diners === 1) {
      const locked = loadSoloMealLock();
      if (locked) {
        const hit = findCatAndDishById(locked.catId, locked.dishId);
        if (hit) {
          state.selectedCategory = hit.cat;
          state.selectedDish = hit.dish;
          renderVerdictStage({ isSolo: true, regretsUsed: locked.regretsUsed, animatePop: false });
          showDeciderSubView('verdict');
          return;
        }
      }
      if (autoRollSolo) {
        handleStartSoloDecide(false);
        return;
      }
      if (els.deciderSoloSubtext) {
        els.deciderSoloSubtext.textContent = `已按「1人 · ${sc.label}」备好候选好菜，点一下直接替你锁定这顿吃啥。`;
      }
      if (els.soloRegretQuotaPill) {
        els.soloRegretQuotaPill.textContent = '🎯 本餐仅限 1 次反悔机会（剩余 1/1）';
      }
      showDeciderSubView('idle');
    } else {
      prepareGroupBanTriplet();
      showDeciderSubView('group_ban');
    }
  }

  // 2人+ 模式：生成 3 个不重复的大方向供排除（Ban）
  function prepareGroupBanTriplet() {
    const sc = getActiveScenario();
    let cats = getEligibleCategories({ includeDisabled: false });
    if (cats.length < 3) {
      cats = getEligibleCategories({ includeDisabled: true });
    }
    const shuffled = cats.slice();
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    state.banTriplet = shuffled.slice(0, Math.min(3, shuffled.length));
    state.bannedCategory = null;

    if (els.groupContextBadge) {
      els.groupContextBadge.textContent = `👥 ${state.diners}人饭局博弈 · 第一步`;
    }
    if (els.groupBanSubtext) {
      els.groupBanSubtext.textContent = `已按「${state.diners}人 · ${sc.label}」挑出 ${state.banTriplet.length} 个方向 — 点一张划掉今天最不想吃的，立刻在剩下方向里开出真命好菜！`;
    }

    renderGroupBanCards();
  }

  function renderGroupBanCards() {
    if (!els.groupBanCardsGrid) return;
    els.groupBanCardsGrid.innerHTML = '';

    state.banTriplet.forEach((cat) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'ban-option-card';
      const sampleNames = (cat.eligibleDishes || cat.dishes || [])
        .slice(0, 2)
        .map((d) => d.shortName || d.name)
        .join(' / ');

      card.innerHTML = `
        <div class="ban-card-art-wrap">
          <img src="${escapeHTML(cat.art)}" alt="" class="ban-card-art" />
          <span class="ban-strike-badge" aria-hidden="true">✕ 已划掉</span>
        </div>
        <div class="ban-card-body">
          <span class="ban-card-tag">${escapeHTML((cat.archetype && cat.archetype.code) || '人气方向')}</span>
          <h3 class="ban-card-title">${escapeHTML(cat.name)}</h3>
          <p class="ban-card-samples">${escapeHTML(sampleNames)}</p>
        </div>
        <span class="ban-action-pill">✕ 划掉不吃这个</span>
      `;

      card.addEventListener('click', () => handleGroupBanPick(cat, card));
      els.groupBanCardsGrid.appendChild(card);
    });
  }

  function handleGroupBanPick(bannedCat, clickedCardEl) {
    if (state.isRolling || state.bannedCategory) return;
    state.bannedCategory = bannedCat;

    Array.from(els.groupBanCardsGrid.children).forEach((el) => {
      if (el === clickedCardEl) {
        el.classList.add('is-banned');
      } else {
        el.classList.add('is-survivor');
      }
    });

    const survivingCats = state.banTriplet.filter((c) => c.id !== bannedCat.id);
    const pool = survivingCats.length > 0 ? survivingCats : state.banTriplet;

    setTimeout(() => {
      runSlotFlashDecider({
        candidateCategories: pool,
        statusLabel: `已排除「${bannedCat.name}」· 正在从胜出方向中锁定真命好菜…`,
        onComplete: (chosenCat, chosenDish) => {
          state.decreeCode = String(Math.floor(1000 + Math.random() * 9000));
          renderVerdictStage({ isSolo: false, regretsUsed: 0, animatePop: true });
        }
      });
    }, 460);
  }

  // 1.5 秒减速老虎机闪选动画（无任何内联 .style 赋值，严格遵守 CSP）
  function runSlotFlashDecider({ candidateCategories, excludeDishId = null, statusLabel, onComplete }) {
    if (state.isRolling) return;
    const flatPool = [];
    candidateCategories.forEach((cat) => {
      (cat.eligibleDishes || cat.dishes || []).forEach((dish) => {
        if (excludeDishId && dish.id === excludeDishId) return;
        flatPool.push({ cat, dish });
      });
    });

    if (flatPool.length === 0) {
      showToast('当前筛选下没有可选菜品，已自动放宽范围');
      const fallbackCats = getEligibleCategories({ includeDisabled: true });
      fallbackCats.forEach((cat) => {
        (cat.eligibleDishes || []).forEach((dish) => flatPool.push({ cat, dish }));
      });
    }
    if (flatPool.length === 0) return;

    state.isRolling = true;
    if (els.rollingStatusText) {
      els.rollingStatusText.textContent = statusLabel || '⚡ 正在飞速锁定这顿真命好菜…';
    }

    showDeciderSubView('rolling');

    if (els.rollingProgressBar) {
      els.rollingProgressBar.classList.remove('is-running');
      void els.rollingProgressBar.offsetWidth;
      els.rollingProgressBar.classList.add('is-running');
    }

    // 最终命定菜品
    const targetPick = flatPool[Math.floor(Math.random() * flatPool.length)];

    // 14 步减速节拍，总时长约 1460ms（1.5 秒黄金期待感）
    const intervals = [50, 55, 60, 68, 76, 86, 98, 112, 128, 148, 172, 200, 225];
    let step = 0;

    const renderReelItem = (entry) => {
      if (els.rollingCatTag) els.rollingCatTag.textContent = entry.cat.name;
      if (els.rollingDishImg) els.rollingDishImg.src = getDishCartoonSrc(entry.dish.id);
      if (els.rollingDishName) els.rollingDishName.textContent = entry.dish.name;
      if (els.rollingCardFrame) {
        els.rollingCardFrame.classList.remove('slot-tick');
        void els.rollingCardFrame.offsetWidth;
        els.rollingCardFrame.classList.add('slot-tick');
      }
    };

    const tick = () => {
      if (step < intervals.length) {
        const rnd = flatPool[Math.floor(Math.random() * flatPool.length)];
        renderReelItem(rnd);
        const delay = intervals[step];
        step += 1;
        setTimeout(tick, delay);
      } else {
        renderReelItem(targetPick);
        setTimeout(() => {
          state.isRolling = false;
          state.selectedCategory = targetPick.cat;
          state.selectedDish = targetPick.dish;
          recordHistory(targetPick.cat, targetPick.dish);
          if (onComplete) onComplete(targetPick.cat, targetPick.dish);
          showDeciderSubView('verdict');
        }, 210);
      }
    };

    tick();
  }

  function handleStartSoloDecide(isRegret = false) {
    if (state.isRolling) return;
    let cats = getEligibleCategories({ includeDisabled: false });
    const prevDishId = isRegret && state.selectedDish ? state.selectedDish.id : null;
    const prevCatId = isRegret && state.selectedCategory ? state.selectedCategory.id : null;

    if (isRegret && prevCatId && cats.length > 1) {
      cats = cats.filter((c) => c.id !== prevCatId);
    }

    runSlotFlashDecider({
      candidateCategories: cats,
      excludeDishId: prevDishId,
      statusLabel: isRegret
        ? '⚡ 正在动用本餐最后 1 次反悔机会重新锁定…'
        : '⚡ 正在为你 1.5 秒锁定这顿真命好菜…',
      onComplete: (chosenCat, chosenDish) => {
        const used = isRegret ? 1 : 0;
        saveSoloMealLock(chosenDish.id, chosenCat.id, used);
        renderVerdictStage({ isSolo: true, regretsUsed: used, animatePop: true });
      }
    });
  }

  function renderVerdictStage({ isSolo, regretsUsed = 0, animatePop = true }) {
    const cat = state.selectedCategory;
    const dish = state.selectedDish;
    if (!cat || !dish) return;
    const sc = getActiveScenario();

    if (els.verdictDishImg) {
      els.verdictDishImg.onerror = () => {
        els.verdictDishImg.onerror = null;
        els.verdictDishImg.src = cat.art;
      };
      els.verdictDishImg.src = getDishCartoonSrc(dish.id);
      els.verdictDishImg.alt = dish.name;
    }

    if (animatePop && els.verdictArtFrame) {
      els.verdictArtFrame.classList.remove('pop-anim');
      void els.verdictArtFrame.offsetWidth;
      els.verdictArtFrame.classList.add('pop-anim');
    }

    const tagsStr = (dish.tags || []).slice(0, 2).join(' · ');
    if (els.verdictMetaLine) {
      els.verdictMetaLine.textContent = `${cat.name} · 约 ${dish.prepTime} · ${dish.spice}${tagsStr ? ` · ${tagsStr}` : ''}`;
    }
    if (els.verdictDishTitle) {
      els.verdictDishTitle.textContent = dish.name;
    }
    if (els.verdictOneLiner) {
      els.verdictOneLiner.textContent = dish.pairing
        ? `${dish.subtitle} —— ${dish.pairing}`
        : dish.subtitle;
    }

    if (isSolo) {
      const locked = regretsUsed >= 1;
      if (els.verdictStampBadge) {
        els.verdictStampBadge.textContent = locked ? '🔒 最终裁定 · 不许再纠结' : '🔨 本餐已替你拍板';
        els.verdictStampBadge.classList.toggle('is-locked', locked);
      }
      if (els.verdictQuotaNote) {
        els.verdictQuotaNote.textContent = locked ? '反悔机会 0/1' : '仅剩 1 次反悔机会';
      }
      if (els.groupVerdictPlaque) els.groupVerdictPlaque.classList.add('hidden');
      if (els.useSoloRegretBtn) els.useSoloRegretBtn.classList.toggle('hidden', locked);
      if (els.soloRegretLockedNote) els.soloRegretLockedNote.classList.toggle('hidden', !locked);
      if (els.restartGroupGameBtn) els.restartGroupGameBtn.classList.add('hidden');
    } else {
      const code = state.decreeCode || '8866';
      const bannedName = (state.bannedCategory && state.bannedCategory.name) || '雷区选项';
      if (els.verdictStampBadge) {
        els.verdictStampBadge.textContent = '🎉 真命天菜已开出';
        els.verdictStampBadge.classList.remove('is-locked');
      }
      if (els.verdictQuotaNote) {
        els.verdictQuotaNote.textContent = `${state.diners}人局裁定生效`;
      }
      if (els.groupVerdictPlaque) {
        els.groupVerdictPlaque.classList.remove('hidden');
        if (els.decreeHeaderTitle) {
          els.decreeHeaderTitle.textContent = `📜 今日饭局判决书 · NO.${code}`;
        }
        if (els.decreeBodyText) {
          els.decreeBodyText.textContent = `【${state.diners}人 · ${sc.label}】已一致划掉「${bannedName}」，最终裁定本顿吃「${dish.name}」（${cat.name} · 约${dish.prepTime}）。判决即刻生效，全员禁止再说“随便”！`;
        }
      }
      if (els.useSoloRegretBtn) els.useSoloRegretBtn.classList.add('hidden');
      if (els.soloRegretLockedNote) els.soloRegretLockedNote.classList.add('hidden');
      if (els.restartGroupGameBtn) els.restartGroupGameBtn.classList.remove('hidden');
    }

    syncOracleLikeBtn();
  }

  async function copyGroupDecreeToClipboard() {
    const cat = state.selectedCategory;
    const dish = state.selectedDish;
    if (!cat || !dish) return;
    const sc = getActiveScenario();
    const bannedName = (state.bannedCategory && state.bannedCategory.name) || '雷区方向';
    const code = state.decreeCode || '8866';
    const text = [
      `📜【今日饭局判决书 NO.${code}】`,
      `👥 饭局：${state.diners}人 · ${sc.label}`,
      `✕ 已排除：${bannedName}`,
      `🥢 最终裁定：${dish.name}（${cat.name} · 约${dish.prepTime}）`,
      dish.pairing ? `💡 点单窍门：${dish.pairing}` : '',
      '—— 判决已生效，群里禁止再说“随便”！'
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(text);
      showToast('📜 饭局判决书已复制，快甩进微信群统一口径！');
    } catch {
      showToast('复制失败，请手动选中复制');
    }
  }

  function syncOracleLikeBtn() {
    if (!els.oracleLikeDishBtn || !els.oracleLikeDishText || !state.selectedDish) return;
    const liked = Boolean(
      window.FoodieHub && window.FoodieHub.isDishLiked && window.FoodieHub.isDishLiked(state.selectedDish.id)
    );
    els.oracleLikeDishBtn.classList.toggle('is-liked', liked);
    els.oracleLikeDishText.textContent = liked ? '❤️ 已在想吃清单' : '🤍 加入想吃清单';
  }

  // =====================================================
  // 页面切换与人数/场景同步
  // =====================================================
  function switchPage(pageId, opts = {}) {
    if (!pageId || pageId === 'feed') {
      if (window.FoodieHub && window.FoodieHub.switchModule) {
        window.FoodieHub.switchModule('lobby');
        return;
      }
    }
    if (!els.pages[pageId]) return;
    state.activePage = pageId;

    els.navLinks.forEach((link) => {
      const active = link.dataset.page === pageId;
      link.classList.toggle('active', active);
      link.setAttribute('aria-selected', String(active));
    });

    Object.entries(els.pages).forEach(([id, panel]) => {
      if (!panel) return;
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

    if (pageId === 'oracle') {
      const shouldAutoRoll = opts.autoStart !== undefined ? Boolean(opts.autoStart) : true;
      resetDeciderForCurrentContext({ autoRollSolo: shouldAutoRoll });
    }
    if (pageId === 'scene') renderScenePage();
    if (pageId === 'atlas') renderAtlasPage();
    if (pageId === 'feed' && window.EatFeed && window.EatFeed.ensureLoaded) {
      window.EatFeed.ensureLoaded();
    }
    if (window.WeatherFX) {
      window.WeatherFX.notifyLayoutShift();
    }
  }

  function renderScenePage() {
    ensureValidPool();
    const activeCats = getEligibleCategories({ includeDisabled: false });
    const totalDishes = activeCats.reduce((sum, c) => sum + c.eligibleDishes.length, 0);
    const sc = getActiveScenario();

    if (els.exactDinerDisplay) els.exactDinerDisplay.textContent = `${state.diners}人`;
    if (els.decreaseDinersBtn) els.decreaseDinersBtn.disabled = state.diners <= 1;
    if (els.increaseDinersBtn) els.increaseDinersBtn.disabled = state.diners >= 12;

    if (els.dinerPresetsContainer) {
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
          <span class="choice-item-title">${escapeHTML(p.label)}</span>
          <span class="choice-item-sub">${escapeHTML(p.sublabel)}</span>
        `;
        btn.addEventListener('click', () => setDiners(p.count));
        els.dinerPresetsContainer.appendChild(btn);
      });
    }

    if (els.sceneDinerNote) {
      els.sceneDinerNote.textContent =
        state.diners === 1
          ? `当前为 1人就餐，共有 ${activeCats.length} 类、${totalDishes} 道匹配好菜。`
          : `当前为 ${state.diners}人聚餐，共有 ${activeCats.length} 类聚餐方向、${totalDishes} 套桌餐好菜。`;
    }

    if (els.scenarioContainer) {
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
    }

    if (els.scenarioTagline) els.scenarioTagline.textContent = sc.tagline;
    if (els.scenePoolStat) els.scenePoolStat.textContent = `当前共有 ${totalDishes} 道候选好菜`;
  }

  function setDiners(count) {
    const clamped = Math.max(1, Math.min(12, count));
    if (clamped === state.diners) return;
    state.diners = clamped;
    ensureValidPool();
    persistDiningContext();
    renderScenePage();
    if (state.activePage === 'oracle') {
      resetDeciderForCurrentContext({ autoRollSolo: isOracleCurrentlyVisible() });
    }
    if (window.EatFeed && window.EatFeed.onContextChanged) window.EatFeed.onContextChanged();
    if (window.FoodieHub && window.FoodieHub.syncContextPill) window.FoodieHub.syncContextPill();
  }

  function setScenario(scenarioId) {
    if (scenarioId === state.scenarioId) return;
    state.scenarioId = scenarioId;
    ensureValidPool();
    persistDiningContext();
    renderScenePage();
    if (state.activePage === 'oracle') {
      resetDeciderForCurrentContext({ autoRollSolo: isOracleCurrentlyVisible() });
    }
    if (window.EatFeed && window.EatFeed.onContextChanged) window.EatFeed.onContextChanged();
    if (window.FoodieHub && window.FoodieHub.syncContextPill) window.FoodieHub.syncContextPill();
  }

  function onVibeSelectionChanged() {
    if (window.WeatherFX) {
      window.WeatherFX.syncFromVibes(state.vibes.weather);
    }
    if (window.FoodieHub && window.FoodieHub.syncContextPill) {
      window.FoodieHub.syncContextPill();
    }
    if (window.EatFeed && window.EatFeed.onContextChanged) {
      window.EatFeed.onContextChanged();
    }
  }

  // =====================================================
  // 全部菜单（237 道）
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

    if (els.recentBarWrap) {
      els.recentBarWrap.classList.toggle('hidden', state.history.length === 0);
    }
    if (els.historyList) {
      els.historyList.innerHTML = '';
      state.history.forEach((h) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'recent-item';
        const thumb = document.createElement('img');
        thumb.src = getDishCartoonSrc(h.dishId);
        thumb.alt = '';
        thumb.className = 'recent-thumb';
        thumb.loading = 'lazy';
        const txt = document.createElement('span');
        txt.textContent = h.shortName || h.name;
        chip.appendChild(thumb);
        chip.appendChild(txt);
        chip.addEventListener('click', () => {
          if (window.FoodieHub && window.FoodieHub.openDecideSheet) {
            window.FoodieHub.openDecideSheet(h.dishId);
          }
        });
        els.historyList.appendChild(chip);
      });
    }

    if (!els.atlasGrid) return;
    els.atlasGrid.innerHTML = '';
    allCats.forEach((cat) => {
      const group = document.createElement('div');
      group.className = `catalog-group${cat.isEnabled ? '' : ' disabled-cat'}`;

      const head = document.createElement('div');
      head.className = 'catalog-group-head';
      head.innerHTML = `
        <div class="catalog-title-row">
          <h3 class="catalog-cat-name">${escapeHTML(cat.name)}（${cat.eligibleDishes.length}）</h3>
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
        persistDiningContext();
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
        btn.title = `点击拆解「${dish.name}」外卖搜索词`;
        btn.innerHTML = `
          <img src="${getDishCartoonSrc(dish.id)}" alt="" class="catalog-dish-img" loading="lazy" />
          <span class="catalog-dish-name">${escapeHTML(dish.name)}</span>
        `;
        btn.addEventListener('click', () => {
          if (window.FoodieHub && window.FoodieHub.openDecideSheet) {
            window.FoodieHub.openDecideSheet(dish, cat.name);
            return;
          }
          if (window.EatFeed && window.EatFeed.openSpecificDish) {
            switchPage('feed');
            window.EatFeed.openSpecificDish(dish.id);
          }
        });
        dishesBox.appendChild(btn);
      });

      group.appendChild(head);
      group.appendChild(dishesBox);
      els.atlasGrid.appendChild(group);
    });
  }

  function bindEvents() {
    els.navLinks.forEach((link) => {
      link.addEventListener('click', () => switchPage(link.dataset.page));
    });

    if (els.modeSoloDecideBtn) {
      els.modeSoloDecideBtn.addEventListener('click', () => {
        if (state.diners !== 1) setDiners(1);
        else resetDeciderForCurrentContext({ autoRollSolo: true });
      });
    }
    if (els.modeGroupDecideBtn) {
      els.modeGroupDecideBtn.addEventListener('click', () => {
        if (state.diners < 2) setDiners(2);
        else resetDeciderForCurrentContext();
      });
    }

    if (els.startSoloDecideBtn) {
      els.startSoloDecideBtn.addEventListener('click', () => handleStartSoloDecide(false));
    }
    if (els.useSoloRegretBtn) {
      els.useSoloRegretBtn.addEventListener('click', () => handleStartSoloDecide(true));
    }
    if (els.refreshBanTripletBtn) {
      els.refreshBanTripletBtn.addEventListener('click', prepareGroupBanTriplet);
    }
    if (els.restartGroupGameBtn) {
      els.restartGroupGameBtn.addEventListener('click', () => {
        prepareGroupBanTriplet();
        showDeciderSubView('group_ban');
      });
    }
    if (els.copyVerdictDecreeBtn) {
      els.copyVerdictDecreeBtn.addEventListener('click', copyGroupDecreeToClipboard);
    }
    if (els.copyGroupLinkBtn) {
      els.copyGroupLinkBtn.addEventListener('click', async () => {
        const shareUrl = 'https://xiuli-tang.github.io/WTE/';
        try {
          await navigator.clipboard.writeText(`来一起划掉不想吃的，拍板今天这顿饭：${shareUrl}`);
          showToast('已复制链接，发给饭搭子一起定餐吧！');
        } catch {
          showToast(shareUrl);
        }
      });
    }

    if (els.verdictOpenDecideBtn) {
      els.verdictOpenDecideBtn.addEventListener('click', () => {
        if (!state.selectedDish) return;
        if (window.FoodieHub && window.FoodieHub.openDecideSheet) {
          const catName = (state.selectedCategory && state.selectedCategory.name) || '';
          window.FoodieHub.openDecideSheet(state.selectedDish, catName);
        }
      });
    }

    if (els.oracleLikeDishBtn) {
      els.oracleLikeDishBtn.addEventListener('click', async () => {
        if (!state.selectedDish || !window.FoodieHub || !window.FoodieHub.toggleFavoriteDish) return;
        await window.FoodieHub.toggleFavoriteDish(state.selectedDish.id);
        syncOracleLikeBtn();
      });
    }

    if (els.decreaseDinersBtn) {
      els.decreaseDinersBtn.addEventListener('click', () => setDiners(state.diners - 1));
    }
    if (els.increaseDinersBtn) {
      els.increaseDinersBtn.addEventListener('click', () => setDiners(state.diners + 1));
    }
    if (els.saveSceneGoDrawBtn) {
      els.saveSceneGoDrawBtn.addEventListener('click', () => {
        if (window.FoodieHub && window.FoodieHub.switchModule) {
          window.FoodieHub.switchModule('lobby');
        }
      });
    }
    if (els.clearHistoryBtn) {
      els.clearHistoryBtn.addEventListener('click', () => {
        state.history = [];
        saveItem(STORAGE_KEY_HISTORY, []);
        renderAtlasPage();
      });
    }
  }

  function init() {
    bindEvents();
    resetDeciderForCurrentContext();
  }

  window.EatModule = Object.freeze({
    showToast,
    openSubPage: (pageId, opts) => switchPage(pageId || 'oracle', opts),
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
      persistDiningContext();
      if (state.activePage === 'oracle') resetDeciderForCurrentContext();
      if (state.activePage === 'atlas') renderAtlasPage();
      if (window.EatFeed && window.EatFeed.onContextChanged) window.EatFeed.onContextChanged();
      if (window.FoodieHub && window.FoodieHub.syncContextPill) window.FoodieHub.syncContextPill();
      return true;
    },
    enableAllCategories: () => {
      state.disabledCategoryIds.clear();
      ensureValidPool();
      persistDiningContext();
      if (state.activePage === 'oracle') resetDeciderForCurrentContext();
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
    isConciseMode: () => false,
    getContextSnapshot: () => ({
      diners: state.diners,
      scenarioId: state.scenarioId,
      scenarioLabel: getActiveScenario().label,
      formatDiners: formatDinersLabel(state.diners),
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
