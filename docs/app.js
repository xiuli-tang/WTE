(() => {
  const STORAGE_KEY_CONCISE = 'whatToEat.v7.conciseMode';
  const STORAGE_KEY_HISTORY = 'whatToEat.v7.history';

  const data = window.WHAT_TO_EAT_DATA;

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
    vibeDrawerMinimized: window.innerWidth < 820,
    disabledCategoryIds: new Set(),
    selectedCategory: null,
    selectedDish: null,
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
      // ignore
    }
  }

  function getDishCartoonSrc(dishId) {
    return `assets/dishes/${dishId}.jpg`;
  }

  const els = {
    copyToast: document.getElementById('copyToast'),
    copyToastText: document.getElementById('copyToastText'),
    brandHomeBtn: document.getElementById('brandHomeBtn'),
    navLinks: Array.from(document.querySelectorAll('.nav-link')),
    pages: {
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
    }, 2100);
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
    return count === 1 ? '1 个人' : `${count} 个人`;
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

  // =====================================================
  // 顶部与右侧轻量状态栏渲染
  // =====================================================
  function renderTopAndContext() {
    const sc = getActiveScenario();
    const dText = formatDinersLabel(state.diners);
    els.activeContextSummary.textContent = `${dText} · ${sc.label}`;

    els.verRichBtn.classList.toggle('active', !state.conciseMode);
    els.verConciseBtn.classList.toggle('active', state.conciseMode);

    els.idleSubPrompt.textContent =
      state.diners === 1
        ? `${dText} · ${sc.label} — 先盲抽一个大方向，再翻具体吃哪道。`
        : `${dText} · ${sc.label} — 先抽个聚餐大类，再看具体吃哪套。`;

    renderVibeDrawerAndDock();
  }

  function setVibeDrawerMinimized(minimized) {
    state.vibeDrawerMinimized = minimized;
    renderVibeDrawerAndDock();
  }

  function renderVibeDrawerAndDock() {
    const picked = getSelectedVibeItems();
    const count = picked.length;

    els.oracleWorkspace.classList.toggle('drawer-minimized', state.vibeDrawerMinimized);
    els.expandVibeDockBtn.classList.toggle('hidden', !state.vibeDrawerMinimized);
    els.expandVibeDockBtn.setAttribute('aria-expanded', String(!state.vibeDrawerMinimized));

    if (count === 0) {
      els.vibeCountHint.textContent = '选填 · 不选也能直接抽';
      els.dockVibeSummaryText.textContent = '加点天气心情';
      els.dockMiniEmojis.textContent = '';
      els.clearVibesBtn.classList.add('hidden');
    } else {
      els.vibeCountHint.textContent = `已选 ${count} 项`;
      els.dockVibeSummaryText.textContent = `已选 ${count} 项`;
      els.dockMiniEmojis.textContent = picked.map((p) => p.icon || '').join('');
      els.clearVibesBtn.classList.remove('hidden');
    }

    els.vibeRowsContainer.innerHTML = '';
    Object.entries(data.vibeDimensions).forEach(([dimKey, dim]) => {
      const group = document.createElement('div');
      group.className = 'vibe-group-block';

      const title = document.createElement('span');
      title.className = 'vibe-group-title';
      title.textContent = dim.label;
      group.appendChild(title);

      const wrap = document.createElement('div');
      wrap.className = 'vibe-pills-wrap';

      dim.options.forEach((opt) => {
        const isSelected = state.vibes[dimKey] === opt.id;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `vibe-pill${isSelected ? ' selected' : ''}`;
        btn.setAttribute('aria-pressed', String(isSelected));
        btn.innerHTML = `<span>${opt.icon}</span><span>${escapeHTML(opt.shortLabel)}</span>`;
        btn.addEventListener('click', () => {
          state.vibes[dimKey] = isSelected ? null : opt.id;
          renderVibeDrawerAndDock();
          if (state.oracleStage === 'dish') {
            renderExplorerContent();
          }
        });
        wrap.appendChild(btn);
      });

      group.appendChild(wrap);
      els.vibeRowsContainer.appendChild(group);
    });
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
  }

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

    els.catStageTribePill.textContent = `约 ${arch.tribeShare} 的人同款胃口`;
    els.catStageArtImg.src = cat.art;
    els.catStageArtImg.alt = cat.name;
    els.catStageCodeBadge.textContent = arch.code;
    els.catStageTitle.textContent = catDisplayName;
    els.catStagePersonaTitle.textContent = arch.title;
    els.catStageTagline.textContent = arch.tagline;
    els.drawDishBtnLabel.textContent = `在「${catDisplayName}」里抽一道`;
  }

  function handleSecondDrawDish() {
    if (!state.selectedCategory) return;
    const cats = getEligibleCategories({ includeDisabled: true });
    const freshCat = cats.find((c) => c.id === state.selectedCategory.id) || state.selectedCategory;
    state.selectedCategory = freshCat;

    const prevDishId = state.selectedDish ? state.selectedDish.id : null;
    const chosenDish = pickRandomDish(freshCat.eligibleDishes, prevDishId);
    if (!chosenDish) return;

    state.selectedDish = chosenDish;
    state.activeInsightTab = 'mirror';

    transitionToOracleStage('dish', () => {
      renderDishStage({ animateCartoon: true });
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

    els.copyDeliveryBtnText.textContent = `复制「${deliveryKeyword}」搜外卖`;
    els.rerollSubDishLabel.textContent = `换一道${catLabel}`;

    renderExplorerContent();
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
      const notes = pickedVibes.map((v) => v.note).join('；');
      const contextLine = notes ? `${notes}。` : `${sc.tagline}。`;
      els.explorerContentBox.innerHTML = `
        <p>${escapeHTML(contextLine)}</p>
        <p>${escapeHTML(arch.mirror)}</p>
      `;
    } else if (state.activeInsightTab === 'persona') {
      els.explorerContentBox.innerHTML = `
        <p>今天抽到的是「${escapeHTML(arch.code)} · ${escapeHTML(arch.title)}」，大约有 ${escapeHTML(arch.tribeShare)} 的人在类似时候也会想吃这一口。</p>
        <p>${escapeHTML(arch.hiddenTrait)}</p>
      `;
    } else {
      const countTip =
        state.diners === 1
          ? '一个人吃不用点多，这道主食再配瓶冰饮或加个蛋就刚刚好。'
          : `${state.diners} 个人一起吃，建议按 ${state.diners} 道菜左右的份量搭配着点。`;
      els.explorerContentBox.innerHTML = `
        <p>${escapeHTML(dish.pairing)}</p>
        <p>${escapeHTML(countTip)}</p>
      `;
    }
  }

  async function copyDeliveryKeyword() {
    if (!state.selectedDish) return;
    const keyword = state.selectedDish.shortName || state.selectedDish.name;
    try {
      await navigator.clipboard.writeText(keyword);
      showToast(`已复制「${keyword}」`);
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
      showToast(`已复制「${keyword}」`);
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
  }

  function toggleConciseMode(nextVal) {
    if (state.conciseMode === nextVal) return;
    state.conciseMode = nextVal;
    saveItem(STORAGE_KEY_CONCISE, String(nextVal));

    renderTopAndContext();
    if (state.oracleStage === 'category') renderCategoryStage();
    if (state.oracleStage === 'dish') renderDishStage();
    if (state.activePage === 'atlas') renderAtlasPage();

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
        ? `当前为一人食，共有 ${activeCats.length} 个大方向（粉、面、盖饭、砂锅、小吃等）。`
        : `当前为 ${state.diners} 人聚餐，已切换为 ${activeCats.length} 类适合大家一起吃的方向（火锅、炒菜、烤鱼、烧烤等）。`;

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
  // PAGE 3: 全部菜单（清爽目录流）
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
    if (state.history.length > 8) state.history.pop();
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
      chip.innerHTML = `
        <img src="${getDishCartoonSrc(h.dishId)}" alt="" class="recent-thumb" loading="lazy" />
        <span>${escapeHTML(label)}</span>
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
          <h3 class="catalog-cat-name">${escapeHTML(getDisplayCategoryName(cat))}</h3>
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
          state.selectedCategory = cat;
          state.selectedDish = dish;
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

    els.brandHomeBtn.addEventListener('click', () => switchPage('oracle'));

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
      state.vibes.temperature = null;
      state.vibes.weather = null;
      state.vibes.mood = null;
      renderVibeDrawerAndDock();
      if (state.oracleStage === 'dish') renderExplorerContent();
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
