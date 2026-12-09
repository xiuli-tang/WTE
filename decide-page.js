(() => {
  'use strict';

  const KEY_CLOUD_PROFILE = 'wteCloud.v1.profile';
  const KEY_CLOUD_FAVS = 'wteCloud.v1.favorites';
  const KEY_TODAY_DECIDED = 'wteTodayDecided.v1';
  const KEY_DINING_CTX = 'wteDiningContext.v1';
  const KEY_SCENE_PICKED = 'wteLobby.v2.scenePicked';
  const STORAGE_KEY_HISTORY = 'whatToEat.v8.history';
  const STORAGE_KEY_REGRET_PREFIX = 'wteSoloDecider.v1.';
  const SAFE_DISH_ID_RE = /^[a-z]{2,3}-\d{1,3}$/;
  const MAX_BYTES = 32768;

  const data = window.WHAT_TO_EAT_DATA;
  if (!data || !Array.isArray(data.categories)) return;

  const DISH_INDEX = new Map();
  const VALID_CAT_IDS = new Set();
  const EXCLUDE_REGEX_MAP = new Map();

  data.categories.forEach((cat) => {
    VALID_CAT_IDS.add(cat.id);
    (cat.dishes || []).forEach((dish) => {
      DISH_INDEX.set(dish.id, { dish, cat });
    });
  });

  if (data.vibeDimensions && data.vibeDimensions.allergens) {
    (data.vibeDimensions.allergens.options || []).forEach((opt) => {
      if (opt.excludeRegex) {
        try {
          EXCLUDE_REGEX_MAP.set(opt.id, new RegExp(opt.excludeRegex));
        } catch {
          // ignore
        }
      }
    });
  }

  function safeLoadJSON(key, fallback, storage = localStorage) {
    try {
      const raw = storage.getItem(key);
      if (!raw || raw.length > MAX_BYTES) return fallback;
      const parsed = JSON.parse(raw);
      return parsed !== null && typeof parsed === 'object' ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  function safeSaveJSON(key, val, storage = localStorage) {
    try {
      if (val === null) {
        storage.removeItem(key);
        return;
      }
      const str = JSON.stringify(val);
      if (str.length <= MAX_BYTES) storage.setItem(key, str);
    } catch {
      // ignore
    }
  }

  function escapeHTML(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function isAutoNickname(name) {
    const s = String(name || '').trim();
    return !s || s === '在线食客' || s === '食客' || /^食客[0-9A-F]{4}$/i.test(s);
  }

  function getTimeSlot(hour = new Date().getHours()) {
    if (hour >= 5 && hour < 10) return 'morning';
    if (hour >= 10 && hour < 14) return 'lunch';
    if (hour >= 14 && hour < 17) return 'afternoon';
    if (hour >= 17 && hour < 21) return 'dinner';
    return 'night';
  }

  function defaultScenarioByTime() {
    const slot = getTimeSlot();
    return slot === 'night' ? 'late-night' : slot === 'lunch' ? 'quick-lunch' : 'after-school';
  }

  function dishImage(id) {
    return `assets/dishes/${id}.jpg`;
  }

  function normalizeDishObject(dishOrId, catNameHint = '') {
    if (typeof dishOrId === 'string') {
      const hit = DISH_INDEX.get(dishOrId);
      if (!hit) return null;
      return {
        id: hit.dish.id,
        name: hit.dish.name,
        shortName: hit.dish.shortName || hit.dish.name,
        subtitle: hit.dish.subtitle || '',
        prepTime: hit.dish.prepTime || '10分钟',
        spice: hit.dish.spice || '不辣',
        pairing: hit.dish.pairing || '',
        tags: hit.dish.tags || [],
        categoryId: hit.cat.id,
        categoryName: hit.cat.name,
        image: dishImage(hit.dish.id)
      };
    }
    if (dishOrId && dishOrId.id) {
      const hit = DISH_INDEX.get(dishOrId.id);
      const d = hit ? hit.dish : dishOrId;
      const cName = catNameHint || dishOrId.categoryName || (hit ? hit.cat.name : '精选好菜');
      return {
        id: d.id,
        name: d.name,
        shortName: d.shortName || d.name,
        subtitle: d.subtitle || '',
        prepTime: d.prepTime || '10分钟',
        spice: d.spice || '不辣',
        pairing: d.pairing || '',
        tags: d.tags || [],
        categoryId: hit ? hit.cat.id : dishOrId.categoryId || '',
        categoryName: cName,
        image: dishOrId.image || dishImage(d.id)
      };
    }
    return null;
  }

  // 外卖平台高命中搜索词语义拆解
  const PLACE_PREFIX_RE =
    /^(柳州|潮汕|川渝|重庆|成都|顺德|广东|广式|港式|台湾|台式|东北|西北|兰州|陕西|老北京|京味|上海|老上海|本帮|苏式|杭帮|温州|武汉|长沙|老长沙|湖南|湘西|南昌|贵州|云南|昆明|蒙自|新疆|延边|韩式|日式|泰式|越式|意式|美式|客家|闽南|厦门|海南|扬州|南京|镇江|无锡|徐州|徽州|四川)/;
  const MODIFIER_STRIP_RE =
    /^(铁棍|正宗|招牌|秘制|古法|传统|手工|手打|现包|现熬|浓汤|金汤|清汤|老火|砂锅|瓦罐|石锅|铁板|炭火|果木|脆皮|香酥|爆汁|流心|温泉蛋|溏心蛋|黑松露|老坛|鲜切|猛火|街头|夜市|私房|家常|妈妈牌|阿婆)+/;

  function extractDeliveryKeywords(dishObj) {
    const result = [];
    const shortRaw = String(dishObj.shortName || dishObj.name || '').trim();
    const fullRaw = String(dishObj.name || '').trim();
    const catRaw = String(dishObj.categoryName || '').trim();

    const pushUnique = (word, tag) => {
      const clean = String(word || '')
        .replace(/[（(].*?[)）]/g, '')
        .replace(/^[·\s]+|[·\s]+$/g, '')
        .trim();
      if (clean.length < 2 || clean.length > 9) return;
      if (!result.some((x) => x.word === clean)) {
        result.push({ word: clean, tag });
      }
    };

    const fullParts = fullRaw.split(/配|拼|\+/);
    const shortParts = shortRaw.split(/配|拼|\+/);
    const shortMain = (shortParts[0] || shortRaw).trim();
    const fullMain = (fullParts[0] || fullRaw).trim();

    if (/乌鸡/.test(fullRaw) && /山药/.test(fullRaw)) {
      pushUnique('乌鸡汤', '推荐');
      pushUnique('山药炖汤', '好搜');
    } else if (/炖汤饭|汤饭$/.test(shortMain)) {
      const soupWord = shortMain.replace(/炖汤饭$/, '汤').replace(/汤饭$/, '汤');
      pushUnique(soupWord, '推荐');
      const strippedSoup = soupWord.replace(MODIFIER_STRIP_RE, '');
      if (strippedSoup.length >= 2 && strippedSoup !== soupWord) {
        pushUnique(strippedSoup, '短词');
      } else if (soupWord.length >= 5 && soupWord.endsWith('汤')) {
        pushUnique(soupWord.slice(-3), '短词');
      }
    }

    const placeStripped = shortMain.replace(PLACE_PREFIX_RE, '');
    const fullCore = fullMain
      .replace(MODIFIER_STRIP_RE, '')
      .replace(/脆油条碎|肉汤|芝麻酱|小碗干|大片|半筋半肉|无骨|去骨|鲜切|手撕/g, '')
      .replace(/盖浇饭|盖码饭|便当|套餐$/, '饭');

    pushUnique(shortMain, '推荐');

    if (placeStripped.length >= 2 && placeStripped !== shortMain) {
      pushUnique(placeStripped, '短词');
    }
    if (fullCore.length >= 2 && fullCore.length <= 6 && fullCore !== shortMain) {
      pushUnique(fullCore, '核心');
    }

    if (result.length < 3 && shortMain.length >= 5 && !PLACE_PREFIX_RE.test(shortMain)) {
      const tail4 = shortMain.slice(-4);
      if (/米线|米粉|牛肉面|拌面|拉面|小面|煲仔饭|粉丝煲|豆腐煲|水饺|馄饨|抄手/.test(tail4)) {
        pushUnique(tail4, '高频');
      }
    }

    if (shortParts.length > 1) {
      const sideClean = shortParts[1].replace(/咸\/甜|水晶|手工/g, '').split('/')[0];
      if (sideClean && sideClean.length >= 2 && sideClean.length <= 5) {
        pushUnique(sideClean, '搭配');
      }
    } else if (fullParts.length > 1) {
      const fullSide = fullParts[1].replace(MODIFIER_STRIP_RE, '').replace(/咸\/甜|上海/g, '').split('/')[0];
      if (fullSide && fullSide.length >= 2 && fullSide.length <= 5 && fullSide !== '米饭' && fullSide !== '饭') {
        pushUnique(fullSide, '搭配');
      }
    }

    if (catRaw) {
      const cleanCat = catRaw.replace(/碗$|铺子$|局$/, '');
      pushUnique(cleanCat, '品类');
    }

    return result.slice(0, 4);
  }

  // 读取跨页共享状态
  const savedCtx = safeLoadJSON(KEY_DINING_CTX, null, sessionStorage) || {};
  const savedProfile = safeLoadJSON(KEY_CLOUD_PROFILE, null) || {
    avatar: '🐱',
    nickname: '',
    role: '认真吃饭',
    bio: '',
    favFood: '',
    allergens: []
  };

  const params = new URLSearchParams(window.location.search);
  const queryDishId = (params.get('dish') || '').trim();
  const queryMode = (params.get('mode') || '').trim(); // 'solo' | 'group'
  const queryDiners = Number(params.get('diners') || 0);
  const queryScene = (params.get('scene') || '').trim();

  let initialScenario =
    (queryScene && data.scenarios.some((s) => s.id === queryScene) && queryScene) ||
    (savedCtx.scenarioId && data.scenarios.some((s) => s.id === savedCtx.scenarioId) && savedCtx.scenarioId) ||
    defaultScenarioByTime();

  let initialDiners =
    queryDiners >= 1 && queryDiners <= 12
      ? Math.round(queryDiners)
      : savedCtx.diners >= 1 && savedCtx.diners <= 12
        ? Math.round(savedCtx.diners)
        : 1;

  // 解析页面路由模式：'direct'（点就吃它直达具体菜） | 'solo'（1人秒拍板） | 'group'（多人排除博弈）
  let routeMode = 'solo';
  if (SAFE_DISH_ID_RE.test(queryDishId) && DISH_INDEX.has(queryDishId)) {
    routeMode = 'direct';
  } else if (queryMode === 'group') {
    routeMode = 'group';
    if (initialDiners < 2) initialDiners = 2;
  } else if (queryMode === 'solo') {
    routeMode = 'solo';
    initialDiners = 1;
  } else {
    routeMode = initialDiners >= 2 ? 'group' : 'solo';
  }

  const pageState = {
    routeMode, // 'direct' | 'solo' | 'group'
    diners: initialDiners,
    scenarioId: initialScenario,
    disabledCategoryIds: new Set(Array.isArray(savedCtx.disabledCategoryIds) ? savedCtx.disabledCategoryIds : []),
    profile: savedProfile,
    favorites: safeLoadJSON(KEY_CLOUD_FAVS, null) || [],
    todayDecided: safeLoadJSON(KEY_TODAY_DECIDED, null),
    isRolling: false,
    banTriplet: [],
    bannedCategory: null,
    selectedCategory: null,
    selectedDish: null,
    decreeCode: '',
    currentKw: ''
  };

  function persistDiningContext() {
    safeSaveJSON(
      KEY_DINING_CTX,
      {
        diners: pageState.diners,
        scenarioId: pageState.scenarioId,
        disabledCategoryIds: Array.from(pageState.disabledCategoryIds)
      },
      sessionStorage
    );
  }
  persistDiningContext();

  const $ = (id) => document.getElementById(id);
  const els = {
    copyToast: $('copyToast'),
    copyToastText: $('copyToastText'),
    hudSceneQuickBtn: $('hudSceneQuickBtn'),
    hudDinersSceneText: $('hudDinersSceneText'),
    scenePopover: $('scenePopover'),
    popDinersMinus: $('popDinersMinus'),
    popDinersPlus: $('popDinersPlus'),
    popDinersNum: $('popDinersNum'),
    popScenarioChips: $('popScenarioChips'),
    popAllergenChips: $('popAllergenChips'),
    hudFavoritesBtn: $('hudFavoritesBtn'),
    hudFavCountText: $('hudFavCountText'),
    navUserAvatar: $('navUserAvatar'),
    navUserName: $('navUserName'),

    favDrawerScrim: $('favDrawerScrim'),
    favDrawer: $('favDrawer'),
    favDrawerCount: $('favDrawerCount'),
    favDrawerCloseBtn: $('favDrawerCloseBtn'),
    favDrawerList: $('favDrawerList'),

    railLinkSolo: $('railLinkSolo'),
    railLinkGroup: $('railLinkGroup'),
    railGroupToolsBox: $('railGroupToolsBox'),
    railGroupMinusBtn: $('railGroupMinusBtn'),
    railGroupPlusBtn: $('railGroupPlusBtn'),
    railGroupDinersText: $('railGroupDinersText'),
    copyGroupDirectUrlBtn: $('copyGroupDirectUrlBtn'),

    stageRollingPane: $('stageRollingPane'),
    rollingStatusText: $('rollingStatusText'),
    rollingCardFrame: $('rollingCardFrame'),
    rollingCatTag: $('rollingCatTag'),
    rollingDishImg: $('rollingDishImg'),
    rollingDishName: $('rollingDishName'),
    rollingProgressBar: $('rollingProgressBar'),

    stageGroupBanPane: $('stageGroupBanPane'),
    groupStepBadge: $('groupStepBadge'),
    refreshBanTripletBtn: $('refreshBanTripletBtn'),
    groupBanSubtext: $('groupBanSubtext'),
    groupBanCardsGrid: $('groupBanCardsGrid'),

    stageVerdictPane: $('stageVerdictPane'),
    verdictStampBadge: $('verdictStampBadge'),
    useSoloRegretBtn: $('useSoloRegretBtn'),
    soloRegretLockedNote: $('soloRegretLockedNote'),
    restartGroupGameBtn: $('restartGroupGameBtn'),
    backToSwipeLink: $('backToSwipeLink'),
    verdictArtFrame: $('verdictArtFrame'),
    verdictDishImg: $('verdictDishImg'),
    verdictMetaLine: $('verdictMetaLine'),
    verdictDishTitle: $('verdictDishTitle'),
    verdictOneLiner: $('verdictOneLiner'),
    groupVerdictPlaque: $('groupVerdictPlaque'),
    decreeHeaderTitle: $('decreeHeaderTitle'),
    copyVerdictDecreeBtn: $('copyVerdictDecreeBtn'),
    decreeBodyText: $('decreeBodyText'),

    verdictKeywordsList: $('verdictKeywordsList'),
    verdictCopyEcho: $('verdictCopyEcho'),
    verdictPinTodayBtn: $('verdictPinTodayBtn'),
    verdictToggleFavBtn: $('verdictToggleFavBtn')
  };

  let toastTimer = null;
  function showToast(msg) {
    if (!els.copyToast || !els.copyToastText) return;
    els.copyToastText.textContent = msg;
    els.copyToast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.copyToast.classList.remove('show');
    }, 2200);
  }

  function getActiveScenario() {
    return data.scenarios.find((s) => s.id === pageState.scenarioId) || data.scenarios[0];
  }

  function getCurrentMealLabel() {
    if (pageState.scenarioId === 'quick-lunch') return '午餐';
    if (pageState.scenarioId === 'late-night') return '夜宵';
    const slot = getTimeSlot();
    return { morning: '早餐', lunch: '午餐', afternoon: '下午茶', dinner: '晚餐', night: '夜宵' }[slot] || '这顿';
  }

  function isDishExcludedByAllergens(dish, cat) {
    const list = pageState.profile.allergens || [];
    if (list.length === 0) return false;
    const txt = `${dish.name} ${dish.shortName || ''} ${dish.subtitle || ''} ${cat ? cat.name : ''}`;
    return list.some((id) => {
      const re = EXCLUDE_REGEX_MAP.get(id);
      return re ? re.test(txt) : false;
    });
  }

  function getEligibleCategories({ includeDisabled = false, ignoreAllergens = false } = {}) {
    const res = [];
    for (const cat of data.categories) {
      if (pageState.diners < cat.minDiners || pageState.diners > cat.maxDiners) continue;
      if (!cat.scenarios.includes(pageState.scenarioId)) continue;

      const eligibleDishes = (cat.dishes || []).filter((d) => {
        if (!d.scenarios.includes(pageState.scenarioId)) return false;
        if (!ignoreAllergens && isDishExcludedByAllergens(d, cat)) return false;
        return true;
      });
      if (eligibleDishes.length === 0) continue;

      const isEnabled = !pageState.disabledCategoryIds.has(cat.id);
      if (!includeDisabled && !isEnabled) continue;

      res.push({ ...cat, eligibleDishes });
    }

    if (res.length === 0 && !includeDisabled) {
      return getEligibleCategories({ includeDisabled: true, ignoreAllergens });
    }
    if (res.length === 0 && !ignoreAllergens) {
      return getEligibleCategories({ includeDisabled: true, ignoreAllergens: true });
    }
    return res;
  }

  function getTodaySoloKey() {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${STORAGE_KEY_REGRET_PREFIX}${yyyy}${mm}${dd}.${pageState.scenarioId}`;
  }

  function loadSoloMealLock() {
    try {
      const raw = sessionStorage.getItem(getTodaySoloKey());
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !DISH_INDEX.has(parsed.dishId) || !VALID_CAT_IDS.has(parsed.catId)) return null;
      const hit = DISH_INDEX.get(parsed.dishId);
      if (isDishExcludedByAllergens(hit.dish, hit.cat)) return null;
      return {
        dish: hit.dish,
        cat: hit.cat,
        regretsUsed: parsed.regretsUsed >= 1 ? 1 : 0
      };
    } catch {
      return null;
    }
  }

  function saveSoloMealLock(dishId, catId, regretsUsed) {
    try {
      sessionStorage.setItem(
        getTodaySoloKey(),
        JSON.stringify({ dishId, catId, regretsUsed: regretsUsed >= 1 ? 1 : 0 })
      );
    } catch {
      // ignore
    }
  }

  function recordHistory(cat, dish) {
    try {
      const sc = getActiveScenario();
      const raw = localStorage.getItem(STORAGE_KEY_HISTORY);
      const list = raw ? JSON.parse(raw) : [];
      const arr = Array.isArray(list) ? list : [];
      const entry = {
        categoryId: cat.id,
        dishId: dish.id,
        name: dish.name,
        shortName: dish.shortName || dish.name,
        diners: pageState.diners,
        scenarioId: sc.id,
        scenarioLabel: sc.label
      };
      const next = [entry, ...arr.filter((h) => h && h.dishId !== dish.id)].slice(0, 10);
      localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  // =====================================================
  // 舞台三态切换：rolling | group_ban | verdict
  // =====================================================
  function showStagePane(which) {
    const map = {
      rolling: els.stageRollingPane,
      group_ban: els.stageGroupBanPane,
      verdict: els.stageVerdictPane
    };
    Object.entries(map).forEach(([k, el]) => {
      if (el) el.classList.toggle('hidden', k !== which);
    });
  }

  function syncSideRail() {
    if (els.railLinkSolo) {
      els.railLinkSolo.classList.toggle('active', pageState.routeMode === 'solo');
    }
    if (els.railLinkGroup) {
      els.railLinkGroup.classList.toggle('active', pageState.routeMode === 'group');
    }
    if (els.railGroupToolsBox) {
      els.railGroupToolsBox.classList.toggle('hidden', pageState.routeMode !== 'group');
    }
    if (els.railGroupDinersText) {
      els.railGroupDinersText.textContent = `${pageState.diners}人`;
    }
    if (els.railGroupMinusBtn) {
      els.railGroupMinusBtn.disabled = pageState.diners <= 2;
    }
    if (els.railGroupPlusBtn) {
      els.railGroupPlusBtn.disabled = pageState.diners >= 12;
    }
  }

  // =====================================================
  // 外卖核心词渲染与即点即复制
  // =====================================================
  async function copyKeywordNow(word, dishId, opts = {}) {
    try {
      await navigator.clipboard.writeText(word);
    } catch {
      // ignore clipboard restriction
    }
    if (els.verdictCopyEcho) {
      els.verdictCopyEcho.textContent = `✓ 已复制「${word}」，去外卖 App 粘贴即可`;
      els.verdictCopyEcho.classList.add('copied');
    }
    if (!opts.silentToast) {
      showToast(`已复制「${word}」`);
    }
    if (dishId && !opts.skipTelemetry && window.SupabaseLive) {
      window.SupabaseLive.sendInteraction({ dishId, action: 'copy', sessionId: 'decide_page' }).catch(() => {});
    }
  }

  function renderVerdictKeywords(dishObj) {
    const kws = extractDeliveryKeywords(dishObj);
    pageState.currentKw = (kws[0] && kws[0].word) || dishObj.shortName || dishObj.name;

    if (!els.verdictKeywordsList) return;
    els.verdictKeywordsList.innerHTML = '';

    kws.forEach((item, idx) => {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = `decide-kw-chip${idx === 0 ? ' active' : ''}`;
      pill.innerHTML =
        idx === 0
          ? `<span class="kw-word">${escapeHTML(item.word)}</span><span class="kw-tag">推荐</span>`
          : `<span class="kw-word">${escapeHTML(item.word)}</span>`;

      pill.addEventListener('click', () => {
        pageState.currentKw = item.word;
        Array.from(els.verdictKeywordsList.children).forEach((c) => c.classList.remove('active'));
        pill.classList.add('active');
        copyKeywordNow(pageState.currentKw, dishObj.id);
      });

      els.verdictKeywordsList.appendChild(pill);
    });

    copyKeywordNow(pageState.currentKw, dishObj.id, { silentToast: true, skipTelemetry: true });
  }

  function isDishLiked(dishId) {
    return pageState.favorites.some((f) => f.id === dishId);
  }

  function syncVerdictActionButtons() {
    const d = pageState.selectedDish;
    if (!d) return;
    const isPinned = Boolean(pageState.todayDecided && pageState.todayDecided.id === d.id);
    const liked = isDishLiked(d.id);
    const mealLabel = getCurrentMealLabel();

    if (els.verdictPinTodayBtn) {
      els.verdictPinTodayBtn.textContent = isPinned ? `✓ 已定为今日${mealLabel}` : `定为今日${mealLabel}`;
      els.verdictPinTodayBtn.classList.toggle('is-pinned', isPinned);
    }
    if (els.verdictToggleFavBtn) {
      els.verdictToggleFavBtn.textContent = liked ? '❤️ 已在想吃清单' : '🤍 加入想吃清单';
      els.verdictToggleFavBtn.classList.toggle('is-liked', liked);
    }
  }

  // =====================================================
  // 渲染一体化终局落地态（1人拍板 / 多人判决 / 自选菜品通用）
  // =====================================================
  function renderVerdictLanding({ mode, regretsUsed = 0, animatePop = true }) {
    const cat = pageState.selectedCategory;
    const dish = pageState.selectedDish;
    if (!cat || !dish) return;
    const sc = getActiveScenario();
    const dishObj = normalizeDishObject(dish, cat.name);

    document.title = `${dish.shortName || dish.name} · 就吃这顿`;

    if (els.verdictDishImg) {
      els.verdictDishImg.onerror = () => {
        els.verdictDishImg.onerror = null;
        els.verdictDishImg.src = cat.art;
      };
      els.verdictDishImg.src = dishImage(dish.id);
      els.verdictDishImg.alt = dish.name;
    }

    if (animatePop && els.verdictArtFrame) {
      els.verdictArtFrame.classList.remove('pop-anim');
      void els.verdictArtFrame.offsetWidth;
      els.verdictArtFrame.classList.add('pop-anim');
    }

    const tagsStr = (dish.tags || []).slice(0, 2).join(' · ');
    if (els.verdictMetaLine) {
      els.verdictMetaLine.textContent = `${cat.name} · 约 ${dish.prepTime || '10分钟'} · ${dish.spice || '不辣'}${tagsStr ? ` · ${tagsStr}` : ''}`;
    }
    if (els.verdictDishTitle) {
      els.verdictDishTitle.textContent = dish.name;
    }
    if (els.verdictOneLiner) {
      els.verdictOneLiner.textContent = dish.pairing ? `${dish.subtitle} —— ${dish.pairing}` : dish.subtitle;
    }

    // 顶部印章与反悔/重开入口按模式精准显隐
    els.useSoloRegretBtn.classList.add('hidden');
    els.soloRegretLockedNote.classList.add('hidden');
    els.restartGroupGameBtn.classList.add('hidden');
    els.backToSwipeLink.classList.add('hidden');
    els.groupVerdictPlaque.classList.add('hidden');
    els.verdictStampBadge.classList.remove('is-locked');

    if (mode === 'solo') {
      const locked = regretsUsed >= 1;
      els.verdictStampBadge.textContent = locked ? '🔒 最终裁定 · 不许再纠结' : '🔨 本餐已替你拍板';
      els.verdictStampBadge.classList.toggle('is-locked', locked);
      els.useSoloRegretBtn.classList.toggle('hidden', locked);
      els.soloRegretLockedNote.classList.toggle('hidden', !locked);
    } else if (mode === 'group') {
      const code = pageState.decreeCode || '8866';
      const bannedName = (pageState.bannedCategory && pageState.bannedCategory.name) || '雷区选项';
      els.verdictStampBadge.textContent = `🎉 ${pageState.diners}人局裁定生效`;
      els.restartGroupGameBtn.classList.remove('hidden');
      els.groupVerdictPlaque.classList.remove('hidden');
      els.decreeHeaderTitle.textContent = `📜 今日饭局判决书 · NO.${code}`;
      els.decreeBodyText.textContent = `【${pageState.diners}人 · ${sc.label}】已一致划掉「${bannedName}」，最终裁定本顿吃「${dish.name}」（${cat.name} · 约${dish.prepTime}）。判决即刻生效，全员禁止再说“随便”！`;
    } else {
      // direct 自选落地态
      els.verdictStampBadge.textContent = '🥢 就吃这顿';
      els.backToSwipeLink.classList.remove('hidden');
    }

    renderVerdictKeywords(dishObj);
    syncVerdictActionButtons();
    showStagePane('verdict');
  }

  // =====================================================
  // 1.5 秒减速滚轮闪选动画
  // =====================================================
  function runSlotFlashDecider({ candidateCategories, excludeDishId = null, statusLabel, onComplete }) {
    if (pageState.isRolling) return;
    const flatPool = [];
    candidateCategories.forEach((cat) => {
      (cat.eligibleDishes || cat.dishes || []).forEach((dish) => {
        if (excludeDishId && dish.id === excludeDishId) return;
        flatPool.push({ cat, dish });
      });
    });

    if (flatPool.length === 0) {
      const fallback = getEligibleCategories({ includeDisabled: true, ignoreAllergens: false });
      fallback.forEach((cat) => {
        (cat.eligibleDishes || []).forEach((dish) => flatPool.push({ cat, dish }));
      });
    }
    if (flatPool.length === 0) return;

    pageState.isRolling = true;
    if (els.rollingStatusText) {
      els.rollingStatusText.textContent = statusLabel || '⚡ 正在为你 1.5 秒锁定这顿真命好菜…';
    }
    showStagePane('rolling');

    if (els.rollingProgressBar) {
      els.rollingProgressBar.classList.remove('is-running');
      void els.rollingProgressBar.offsetWidth;
      els.rollingProgressBar.classList.add('is-running');
    }

    const targetPick = flatPool[Math.floor(Math.random() * flatPool.length)];
    const intervals = [50, 55, 60, 68, 76, 86, 98, 112, 128, 148, 172, 200, 225];
    let step = 0;

    const renderReelItem = (entry) => {
      if (els.rollingCatTag) els.rollingCatTag.textContent = entry.cat.name;
      if (els.rollingDishImg) els.rollingDishImg.src = dishImage(entry.dish.id);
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
          pageState.isRolling = false;
          pageState.selectedCategory = targetPick.cat;
          pageState.selectedDish = targetPick.dish;
          recordHistory(targetPick.cat, targetPick.dish);
          if (onComplete) onComplete(targetPick.cat, targetPick.dish);
        }, 210);
      }
    };

    tick();
  }

  function startSoloDecide(isRegret = false) {
    if (pageState.isRolling) return;
    let cats = getEligibleCategories({ includeDisabled: false });
    const prevDishId = isRegret && pageState.selectedDish ? pageState.selectedDish.id : null;
    const prevCatId = isRegret && pageState.selectedCategory ? pageState.selectedCategory.id : null;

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
        renderVerdictLanding({ mode: 'solo', regretsUsed: used, animatePop: true });
      }
    });
  }

  // =====================================================
  // 多人排除博弈：3 选划掉 1 个雷区
  // =====================================================
  function prepareGroupBanStage() {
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
    pageState.banTriplet = shuffled.slice(0, Math.min(3, shuffled.length));
    pageState.bannedCategory = null;

    if (els.groupStepBadge) {
      els.groupStepBadge.textContent = `👥 ${pageState.diners}人饭局博弈 · 第一步`;
    }
    if (els.groupBanSubtext) {
      els.groupBanSubtext.textContent = `已按「${pageState.diners}人 · ${sc.label}」挑出 ${pageState.banTriplet.length} 个方向 — 点一张划掉今天最不想吃的，立刻在剩下方向里开出真命好菜。`;
    }

    els.groupBanCardsGrid.innerHTML = '';
    pageState.banTriplet.forEach((cat) => {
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

    showStagePane('group_ban');
  }

  function handleGroupBanPick(bannedCat, clickedCardEl) {
    if (pageState.isRolling || pageState.bannedCategory) return;
    pageState.bannedCategory = bannedCat;

    Array.from(els.groupBanCardsGrid.children).forEach((el) => {
      el.classList.toggle('is-banned', el === clickedCardEl);
      el.classList.toggle('is-survivor', el !== clickedCardEl);
    });

    const surviving = pageState.banTriplet.filter((c) => c.id !== bannedCat.id);
    const pool = surviving.length > 0 ? surviving : pageState.banTriplet;

    setTimeout(() => {
      runSlotFlashDecider({
        candidateCategories: pool,
        statusLabel: `已排除「${bannedCat.name}」· 正在从胜出方向中锁定真命好菜…`,
        onComplete: () => {
          pageState.decreeCode = String(Math.floor(1000 + Math.random() * 9000));
          renderVerdictLanding({ mode: 'group', regretsUsed: 0, animatePop: true });
        }
      });
    }, 440);
  }

  async function copyGroupDecree() {
    const cat = pageState.selectedCategory;
    const dish = pageState.selectedDish;
    if (!cat || !dish) return;
    const sc = getActiveScenario();
    const bannedName = (pageState.bannedCategory && pageState.bannedCategory.name) || '雷区方向';
    const code = pageState.decreeCode || '8866';
    const text = [
      `📜【今日饭局判决书 NO.${code}】`,
      `👥 饭局：${pageState.diners}人 · ${sc.label}`,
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
      showToast('复制失败，请手动复制');
    }
  }

  // =====================================================
  // 顶部状态栏 & 想吃清单抽屉同步
  // =====================================================
  async function toggleFavoriteCurrentDish() {
    const d = pageState.selectedDish;
    const cat = pageState.selectedCategory;
    if (!d) return;
    const dishObj = normalizeDishObject(d, cat ? cat.name : '');
    const wasLiked = isDishLiked(d.id);

    if (wasLiked) {
      pageState.favorites = pageState.favorites.filter((f) => f.id !== d.id);
    } else {
      pageState.favorites.unshift({ ...dishObj, viewerLiked: true });
      [els.hudFavCountText, els.hudFavoritesBtn].forEach((el) => {
        if (!el) return;
        el.classList.remove('badge-pop');
        void el.offsetWidth;
        el.classList.add('badge-pop');
      });
    }

    safeSaveJSON(KEY_CLOUD_FAVS, pageState.favorites);
    syncTopHud();
    syncVerdictActionButtons();
    showToast(!wasLiked ? `❤️ 已把「${dishObj.shortName}」收入想吃清单` : `已从想吃清单移除「${dishObj.shortName}」`);

    if (window.SupabaseLive) {
      try {
        const res = await window.SupabaseLive.sendInteraction({
          dishId: d.id,
          action: 'like',
          sessionId: 'decide_page'
        });
        if (Array.isArray(res.favorites)) {
          pageState.favorites = res.favorites;
          safeSaveJSON(KEY_CLOUD_FAVS, res.favorites);
          syncTopHud();
          syncVerdictActionButtons();
        }
      } catch {
        // retain optimistic state
      }
    }
  }

  function renderFavDrawer() {
    if (!els.favDrawerList) return;
    const favs = pageState.favorites;
    if (els.favDrawerCount) els.favDrawerCount.textContent = `(${favs.length})`;
    els.favDrawerList.innerHTML = '';

    if (favs.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'fav-empty';
      empty.innerHTML =
        '<span class="fav-empty-icon">🍽️</span><span>还没有加入想吃的菜</span><span class="fav-empty-sub">遇到心仪的菜点「加入想吃清单」，就会保存在这里</span>';
      els.favDrawerList.appendChild(empty);
      return;
    }

    favs.forEach((dish) => {
      const link = document.createElement('a');
      link.href = `decide.html?dish=${encodeURIComponent(dish.id)}`;
      link.className = 'fav-row fav-row-link';
      link.innerHTML = `
        <img class="fav-row-thumb" src="${escapeHTML(dish.image || dishImage(dish.id))}" alt="" loading="lazy" />
        <span class="fav-row-text">
          <span class="fav-row-name">${escapeHTML(dish.shortName || dish.name)}</span>
          <span class="fav-row-sub">${escapeHTML(dish.categoryName || '精选')}${dish.prepTime ? ` · ${escapeHTML(dish.prepTime)}` : ''}</span>
        </span>
        <span class="wish-mini-go">就吃它</span>
      `;
      els.favDrawerList.appendChild(link);
    });
  }

  function openFavDrawer() {
    els.scenePopover.classList.add('hidden');
    els.hudSceneQuickBtn.setAttribute('aria-expanded', 'false');
    renderFavDrawer();
    els.favDrawer.classList.add('open');
    els.favDrawer.setAttribute('aria-hidden', 'false');
    els.favDrawerScrim.classList.remove('hidden');
  }

  function closeFavDrawer() {
    els.favDrawer.classList.remove('open');
    els.favDrawer.setAttribute('aria-hidden', 'true');
    els.favDrawerScrim.classList.add('hidden');
  }

  function syncTopHud() {
    const p = pageState.profile;
    const nick = isAutoNickname(p.nickname) ? '' : String(p.nickname).trim();
    if (els.navUserAvatar) els.navUserAvatar.textContent = p.avatar || '🐱';
    if (els.navUserName) els.navUserName.textContent = nick || '我的口味';

    const favCnt = pageState.favorites.length;
    if (els.hudFavCountText) {
      els.hudFavCountText.textContent = String(favCnt);
      els.hudFavCountText.classList.toggle('is-zero', favCnt === 0);
    }

    const sc = getActiveScenario();
    const allergenCnt = (p.allergens || []).length;
    const baseText = `${pageState.diners}人 · ${sc.label}`;
    if (els.hudDinersSceneText) {
      els.hudDinersSceneText.textContent = allergenCnt > 0 ? `${baseText} · 忌口${allergenCnt}项` : baseText;
    }
    if (els.popDinersNum) els.popDinersNum.textContent = `${pageState.diners}人`;
    if (els.popDinersMinus) els.popDinersMinus.disabled = pageState.diners <= 1;
    if (els.popDinersPlus) els.popDinersPlus.disabled = pageState.diners >= 12;

    if (els.popScenarioChips) {
      els.popScenarioChips.innerHTML = '';
      data.scenarios.forEach((item) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = `soft-chip${item.id === pageState.scenarioId ? ' is-on' : ''}`;
        chip.textContent = item.label;
        chip.addEventListener('click', () => {
          if (item.id === pageState.scenarioId) return;
          try {
            sessionStorage.setItem(KEY_SCENE_PICKED, '1');
          } catch {
            // ignore
          }
          pageState.scenarioId = item.id;
          persistDiningContext();
          syncTopHud();
          if (pageState.routeMode === 'solo') enterCurrentRoute();
          else if (pageState.routeMode === 'group') prepareGroupBanStage();
          else syncVerdictActionButtons();
        });
        els.popScenarioChips.appendChild(chip);
      });
    }

    if (els.popAllergenChips && data.vibeDimensions && data.vibeDimensions.allergens) {
      els.popAllergenChips.innerHTML = '';
      const picked = new Set(p.allergens || []);
      (data.vibeDimensions.allergens.options || []).forEach((o) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = `soft-chip avoid${picked.has(o.id) ? ' is-on' : ''}`;
        chip.textContent = `${o.icon} ${o.shortLabel || o.label}`;
        chip.addEventListener('click', () => {
          if (picked.has(o.id)) picked.delete(o.id);
          else picked.add(o.id);
          pageState.profile = { ...pageState.profile, allergens: Array.from(picked) };
          safeSaveJSON(KEY_CLOUD_PROFILE, pageState.profile);
          syncTopHud();
        });
        els.popAllergenChips.appendChild(chip);
      });
    }

    syncSideRail();
    renderFavDrawer();
  }

  function updateDinersAndRoute(nextCount) {
    const clamped = Math.max(1, Math.min(12, nextCount));
    if (clamped === pageState.diners) return;
    pageState.diners = clamped;
    persistDiningContext();

    if (pageState.routeMode === 'solo' && clamped >= 2) {
      window.location.href = `decide.html?mode=group&diners=${clamped}`;
      return;
    }
    if (pageState.routeMode === 'group' && clamped === 1) {
      window.location.href = 'decide.html?mode=solo';
      return;
    }

    syncTopHud();
    if (pageState.routeMode === 'group') {
      prepareGroupBanStage();
    }
  }

  function getGroupShareUrl() {
    const isLocal =
      /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname) || !window.location.protocol.startsWith('http');
    const base = isLocal
      ? 'https://xiuli-tang.github.io/WTE/decide.html'
      : `${window.location.origin}${window.location.pathname}`;
    return `${base}?mode=group&diners=${pageState.diners}&scene=${encodeURIComponent(pageState.scenarioId)}`;
  }

  // =====================================================
  // 启动路由入口
  // =====================================================
  function enterCurrentRoute() {
    syncSideRail();

    if (pageState.routeMode === 'direct') {
      const hit = DISH_INDEX.get(queryDishId);
      if (hit) {
        pageState.selectedCategory = hit.cat;
        pageState.selectedDish = hit.dish;
        renderVerdictLanding({ mode: 'direct', animatePop: true });
        return;
      }
    }

    if (pageState.routeMode === 'group') {
      document.title = '多人排除博弈 · 今天吃什么';
      prepareGroupBanStage();
      return;
    }

    // 默认：1人秒拍板（若已拍板则直接呈现，否则即刻进入 1.5s 滚轮开箱）
    document.title = '1人秒拍板 · 今天吃什么';
    const locked = loadSoloMealLock();
    if (locked) {
      pageState.selectedCategory = locked.cat;
      pageState.selectedDish = locked.dish;
      renderVerdictLanding({ mode: 'solo', regretsUsed: locked.regretsUsed, animatePop: false });
    } else {
      startSoloDecide(false);
    }
  }

  function bindEvents() {
    els.hudSceneQuickBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = els.scenePopover.classList.contains('hidden');
      els.scenePopover.classList.toggle('hidden', !willOpen);
      els.hudSceneQuickBtn.setAttribute('aria-expanded', String(willOpen));
    });
    els.scenePopover.addEventListener('click', (e) => e.stopPropagation());
    document.addEventListener('click', () => {
      els.scenePopover.classList.add('hidden');
      els.hudSceneQuickBtn.setAttribute('aria-expanded', 'false');
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        els.scenePopover.classList.add('hidden');
        closeFavDrawer();
      }
    });

    els.popDinersMinus.addEventListener('click', () => updateDinersAndRoute(pageState.diners - 1));
    els.popDinersPlus.addEventListener('click', () => updateDinersAndRoute(pageState.diners + 1));
    els.railGroupMinusBtn.addEventListener('click', () => updateDinersAndRoute(pageState.diners - 1));
    els.railGroupPlusBtn.addEventListener('click', () => updateDinersAndRoute(pageState.diners + 1));

    els.copyGroupDirectUrlBtn.addEventListener('click', async () => {
      const shareUrl = getGroupShareUrl();
      try {
        await navigator.clipboard.writeText(`来一起划掉不想吃的，拍板这顿吃啥：${shareUrl}`);
        showToast('🔗 本局直达链接已复制，发给饭搭子即可打开');
      } catch {
        showToast(shareUrl);
      }
    });

    els.hudFavoritesBtn.addEventListener('click', openFavDrawer);
    els.favDrawerCloseBtn.addEventListener('click', closeFavDrawer);
    els.favDrawerScrim.addEventListener('click', closeFavDrawer);

    els.useSoloRegretBtn.addEventListener('click', () => startSoloDecide(true));
    els.refreshBanTripletBtn.addEventListener('click', prepareGroupBanStage);
    els.restartGroupGameBtn.addEventListener('click', prepareGroupBanStage);
    els.copyVerdictDecreeBtn.addEventListener('click', copyGroupDecree);

    els.verdictPinTodayBtn.addEventListener('click', () => {
      const d = pageState.selectedDish;
      const cat = pageState.selectedCategory;
      if (!d) return;
      const dishObj = normalizeDishObject(d, cat ? cat.name : '');
      const mealLabel = getCurrentMealLabel();
      const kw = pageState.currentKw || dishObj.shortName || dishObj.name;

      copyKeywordNow(kw, dishObj.id, { silentToast: true });
      pageState.todayDecided = dishObj;
      safeSaveJSON(KEY_TODAY_DECIDED, dishObj);
      if (cat) recordHistory(cat, d);
      syncVerdictActionButtons();
      showToast(`✓ 已定为今日${mealLabel}，搜索词「${kw}」已复制`);
    });

    els.verdictToggleFavBtn.addEventListener('click', toggleFavoriteCurrentDish);
  }

  async function syncCloudBootstrap() {
    if (!window.SupabaseLive || !window.SupabaseLive.bootstrap) return;
    try {
      const res = await window.SupabaseLive.bootstrap();
      if (res && res.online) {
        if (res.profile) {
          pageState.profile = {
            ...res.profile,
            nickname: isAutoNickname(res.profile.nickname) ? '' : res.profile.nickname
          };
          safeSaveJSON(KEY_CLOUD_PROFILE, pageState.profile);
        }
        if (Array.isArray(res.favorites)) {
          pageState.favorites = res.favorites;
          safeSaveJSON(KEY_CLOUD_FAVS, res.favorites);
        }
        syncTopHud();
        syncVerdictActionButtons();
      }
    } catch {
      // offline/local state works seamlessly
    }
  }

  bindEvents();
  syncTopHud();
  enterCurrentRoute();
  syncCloudBootstrap();
})();
