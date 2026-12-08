(() => {
  'use strict';

  try {
    localStorage.removeItem('wteFoodieV1.buddies');
    localStorage.removeItem('wteFoodieV1.favorites');
    localStorage.removeItem('wteFoodieV1.profile');
  } catch {
    // ignore
  }

  const KEY_CLOUD_PROFILE = 'wteCloud.v1.profile';
  const KEY_CLOUD_FAVS = 'wteCloud.v1.favorites';
  const KEY_TODAY_DECIDED = 'wteTodayDecided.v1';
  const KEY_SCENE_PICKED = 'wteLobby.v2.scenePicked';
  const MAX_BYTES = 32768;
  const PUBLIC_URL_FALLBACK = 'https://xiuli-tang.github.io/WTE/';

  const AVATAR_OPTIONS = ['🐱', '🦊', '🐶', '🐰', '🐼', '🦉', '🐻', '🐨', '🦦', '🐿️', '🍜', '🥟'];

  const INITIAL_PROFILE = {
    avatar: '🐱',
    nickname: '',
    role: '认真吃饭',
    bio: '',
    favFood: '',
    allergens: []
  };

  // 首页左栏：6 个高频生活化胃口速选
  const CRAVING_FILTERS = [
    { id: 'hot_soup', icon: '🍲', label: '热汤落胃', rx: /汤|米线|粉|面|馄饨|炖|粥|砂锅/ },
    { id: 'spicy_kick', icon: '🌶️', label: '香辣开胃', rx: /辣|椒|麻|螺蛳|酸菜|水煮|红油/ },
    { id: 'rice_killer', icon: '🍚', label: '浓汁下饭', rx: /饭|卤|焖|咖喱|牛腩|扣肉|猪脚/ },
    { id: 'wok_aroma', icon: '🥘', label: '猛火锅气', rx: /炒|煲仔|啫|生煎|锅贴|烤|炸/ },
    { id: 'light_clean', icon: '🥗', label: '清爽少油', rx: /清汤|波奇|沙拉|三明治|贝果|水饺|蒸|鸡汤|粥/, noHeavySpice: true },
    { id: 'fast_10m', icon: '⚡', label: '快手出餐', maxMins: 8 }
  ];

  // 各时段精选常点好菜（冷启动兜底，不冒充任何假用户）
  const TIME_SLOT_PICKS = {
    morning: ['db-1', 'db-6', 'rn-10', 'db-13'],
    lunch: ['br-2', 'sf-1', 'nd-12', 'br-7'],
    afternoon: ['db-9', 'db-10', 'lb-10', 'db-4'],
    dinner: ['cp-1', 'br-5', 'sf-5', 'nd-2'],
    night: ['rn-3', 'db-2', 'nd-3', 'cp-3']
  };

  function safeLoadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw || raw.length > MAX_BYTES) return fallback;
      const parsed = JSON.parse(raw);
      return parsed !== null && typeof parsed === 'object' ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  function safeSaveJSON(key, val) {
    try {
      if (val === null) {
        localStorage.removeItem(key);
        return;
      }
      const str = JSON.stringify(val);
      if (str.length <= MAX_BYTES) localStorage.setItem(key, str);
    } catch {
      // ignore
    }
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function isAutoNickname(name) {
    const s = String(name || '').trim();
    return !s || s === '在线食客' || /^食客[0-9A-F]{4}$/i.test(s);
  }

  function getCustomNickname(profile) {
    return isAutoNickname(profile && profile.nickname) ? '' : String(profile.nickname).trim();
  }

  function getTimeSlot(hour = new Date().getHours()) {
    if (hour >= 5 && hour < 10) return 'morning';
    if (hour >= 10 && hour < 14) return 'lunch';
    if (hour >= 14 && hour < 17) return 'afternoon';
    if (hour >= 17 && hour < 21) return 'dinner';
    return 'night';
  }

  const DISH_INDEX = new Map();
  (function buildDishIndex() {
    const data = window.WHAT_TO_EAT_DATA;
    if (!data || !Array.isArray(data.categories)) return;
    data.categories.forEach((cat) => {
      (cat.dishes || []).forEach((d) => DISH_INDEX.set(d.id, { dish: d, cat }));
    });
  })();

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
        tags: hit.dish.tags || [],
        pairing: hit.dish.pairing || '',
        categoryId: hit.cat.id,
        categoryName: hit.cat.name,
        archetypeCode: (hit.cat.archetype && hit.cat.archetype.code) || '好胃口',
        image: dishImage(hit.dish.id)
      };
    }
    if (!dishOrId || !dishOrId.id) return null;
    const hit = DISH_INDEX.get(dishOrId.id);
    return {
      id: dishOrId.id,
      name: dishOrId.name || (hit && hit.dish.name) || '',
      shortName: dishOrId.shortName || (hit && hit.dish.shortName) || dishOrId.name || '',
      subtitle: dishOrId.subtitle || (hit && hit.dish.subtitle) || '',
      prepTime: dishOrId.prepTime || (hit && hit.dish.prepTime) || '10分钟',
      spice: dishOrId.spice || (hit && hit.dish.spice) || '不辣',
      tags: dishOrId.tags || (hit && hit.dish.tags) || [],
      pairing: dishOrId.pairing || (hit && hit.dish.pairing) || '',
      categoryId: dishOrId.categoryId || (hit && hit.cat.id) || '',
      categoryName: dishOrId.categoryName || catNameHint || (hit && hit.cat.name) || '精选好菜',
      archetypeCode: dishOrId.archetypeCode || (hit && hit.cat.archetype && hit.cat.archetype.code) || '好胃口',
      image: dishOrId.image || dishImage(dishOrId.id)
    };
  }

  // =====================================================
  // 外卖核心搜索词深度语义拆解器
  // （例如：铁棍山药红枣乌鸡汤配米饭 -> 乌鸡汤 / 山药炖汤 / 乌鸡山药汤）
  // =====================================================
  const MODIFIER_STRIP_RE =
    /^(铁棍|红枣|老上海|老北京|老式|台式|广式|港式|川味|川式|湘式|苏式|杭帮|客家|潮汕|柳州|云南|贵州|桂林|江西|重庆|陕西|宜宾|兰州|武汉|成都|河南|厦门|东北|淮扬|胶东|越南|博多|泰式|新加坡|韩式|日式|顺德|湖北|铫子|粉糯|海派|浓醇|煎香|奶白|陈皮|百合|金黄|熬稠|老广|料足|乐山|长沙|贵阳|温州|昆布|高汤|夜市|木鱼花|加料|全家福|双蛋|脆薄脆|豪华|酥掉渣|秘制|刷酱|经典|古早味|招牌|浓汤|原汤|金汤|清汤|鲜茄|慢炖|现炸|现炒|现烙|现蒸|手工|手打|猛火|砂锅|锡纸|冰花|脆皮|脆底|厚切|炙烤|香煎|烟熏|爆汁|黏糊|正宗|秘卤|老卤|农家)+/;

  const PLACE_PREFIX_RE =
    /^(武汉|兰州|重庆|桂林|柳州|潮汕|台式|广式|港式|日式|韩式|泰式|越南|厦门|宜宾|成都|陕西|江西|贵州|云南|东北|顺德|扬州|淄博|海南|墨西哥|老北京|老上海|杭州|温州|长沙|乐山|贵阳|新疆|新加坡)/;

  function extractDeliveryKeywords(dishObj) {
    const shortRaw = String(dishObj.shortName || dishObj.name || '').trim();
    const fullRaw = String(dishObj.name || shortRaw).trim();
    const catRaw = String(dishObj.categoryName || '').trim();

    const result = [];
    const pushUnique = (word, tag) => {
      const clean = String(word || '')
        .replace(/（.*?）|\(.*?\)/g, '')
        .replace(/\s+/g, '')
        .replace(/^[·/]+|[·/]+$/g, '')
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

    // 1. 针对炖汤配饭类复合名（如“铁棍山药红枣乌鸡汤配米饭 / 乌鸡山药炖汤饭”）优先提取高命中汤品核心词
    if (/乌鸡/.test(fullRaw) && /山药/.test(fullRaw)) {
      pushUnique('乌鸡汤', '高频核心词');
      pushUnique('山药炖汤', '好搜短词');
    } else if (/炖汤饭|汤饭$/.test(shortMain)) {
      const soupWord = shortMain.replace(/炖汤饭$/, '汤').replace(/汤饭$/, '汤');
      pushUnique(soupWord, '高频核心词');
      const strippedSoup = soupWord.replace(MODIFIER_STRIP_RE, '');
      if (strippedSoup.length >= 2 && strippedSoup !== soupWord) {
        pushUnique(strippedSoup, '好搜短词');
      } else if (soupWord.length >= 5 && soupWord.endsWith('汤')) {
        pushUnique(soupWord.slice(-3), '好搜短词');
      }
    }

    // 2. 剥离地域/工艺前缀后的纯净菜名（如 武汉热干面 -> 热干面；温州肉汤脆油条碎糯米饭 -> 糯米饭）
    const placeStripped = shortMain.replace(PLACE_PREFIX_RE, '');
    const fullCore = fullMain
      .replace(MODIFIER_STRIP_RE, '')
      .replace(/脆油条碎|肉汤|芝麻酱|小碗干|大片|半筋半肉|无骨|去骨|鲜切|手撕/g, '')
      .replace(/盖浇饭|盖码饭|便当|套餐$/, '饭');

    // 首选精简搜索词
    pushUnique(shortMain, result.length === 0 ? '推荐首选' : '完整短名');

    if (placeStripped.length >= 2 && placeStripped !== shortMain) {
      pushUnique(placeStripped, '核心短词');
    }

    if (fullCore.length >= 2 && fullCore.length <= 6 && fullCore !== shortMain) {
      pushUnique(fullCore, '核心菜名');
    }

    // 针对“番茄滑肉米线 / 金汤酸菜鱼片米线”提取“滑肉米线 / 酸菜鱼米线 / 肥牛米线”
    if (result.length < 3 && shortMain.length >= 5 && !PLACE_PREFIX_RE.test(shortMain)) {
      const tail4 = shortMain.slice(-4);
      if (/米线|米粉|牛肉面|拌面|拉面|小面|煲仔饭|粉丝煲|豆腐煲|水饺|馄饨|抄手/.test(tail4)) {
        pushUnique(tail4, '高频搜店');
      }
    }

    // 3. 若有“配/拼/+”副菜（如 臭豆腐配糖油粑粑 / 糯米饭配豆浆），单独拆出副菜方便点单
    if (shortParts.length > 1) {
      const sideClean = shortParts[1].replace(/咸\/甜|水晶|手工/g, '').split('/')[0];
      if (sideClean && sideClean.length >= 2 && sideClean.length <= 5) {
        pushUnique(sideClean, '搭配单品');
      }
    } else if (fullParts.length > 1) {
      const fullSide = fullParts[1].replace(MODIFIER_STRIP_RE, '').replace(/咸\/甜|上海/g, '').split('/')[0];
      if (fullSide && fullSide.length >= 2 && fullSide.length <= 5 && fullSide !== '米饭' && fullSide !== '饭') {
        pushUnique(fullSide, '搭配单品');
      }
    }

    // 4. 品类兜底搜店词
    if (catRaw) {
      const cleanCat = catRaw.replace(/碗$|铺子$|局$/, '');
      pushUnique(cleanCat, '按类找店');
    }

    return result.slice(0, 4);
  }

  const hubState = {
    activeModule: 'lobby',
    cloudOnline: false,
    realtimeConnected: false,
    myClientId: '',
    profile: safeLoadJSON(KEY_CLOUD_PROFILE, null) || { ...INITIAL_PROFILE },
    onlineUsers: [],
    liveEvents: [],
    topDishes: [],
    favorites: safeLoadJSON(KEY_CLOUD_FAVS, null) || [],
    todayDecided: safeLoadJSON(KEY_TODAY_DECIDED, null),
    activeDecideDish: null,
    activeCravingId: '',
    totalInteractions: 0,
    myCommentsCount: 0,
    mealBuddyClientId: '',
    mealBuddySnapshot: null,
    previewDeck: [],
    previewIndex: 0,
    previewHistory: [],
    previewBusy: false,
    openFilter: ''
  };

  const $ = (id) => document.getElementById(id);

  const els = {
    brandHomeBtn: $('brandHomeBtn'),
    backToLobbyBtn: $('backToLobbyBtn'),
    hudFavoritesBtn: $('hudFavoritesBtn'),
    hudFavCountText: $('hudFavCountText'),
    hudSceneQuickBtn: $('hudSceneQuickBtn'),
    hudDinersSceneText: $('hudDinersSceneText'),
    scenePopover: $('scenePopover'),
    popDinersMinus: $('popDinersMinus'),
    popDinersPlus: $('popDinersPlus'),
    popDinersNum: $('popDinersNum'),
    popScenarioChips: $('popScenarioChips'),
    popAllergenChips: $('popAllergenChips'),
    navProfileChipBtn: $('navProfileChipBtn'),
    navUserAvatar: $('navUserAvatar'),
    navUserName: $('navUserName'),
    navUserLevel: $('navUserLevel'),
    navUserRoleSub: $('navUserRoleSub'),

    modulePanes: {
      lobby: $('module-lobby'),
      eat: $('module-eat'),
      profile: $('module-profile')
    },

    // 首页左栏（纯粹单一热选榜）
    lobbyBuzzLabel: $('lobbyBuzzLabel'),
    lobbyHotPeriodTag: $('lobbyHotPeriodTag'),
    lobbyBuzzList: $('lobbyBuzzList'),
    liveStatusDot: $('liveStatusDot'),
    friendsOnlineBadge: $('friendsOnlineBadge'),
    toggleAddFriendBtn: $('toggleAddFriendBtn'),
    invitePopover: $('invitePopover'),
    inviteLinkText: $('inviteLinkText'),
    inviteCodeText: $('inviteCodeText'),
    copyInviteLinkBtn: $('copyInviteLinkBtn'),
    copyInviteCodeBtn: $('copyInviteCodeBtn'),
    lobbyFriendsList: $('lobbyFriendsList'),

    // 首页中央
    lobbySeasonTag: $('lobbySeasonTag'),
    lobbyHeroTitle: $('lobbyHeroTitle'),
    lobbyHeroSubtitle: $('lobbyHeroSubtitle'),
    activeDeskMatePill: $('activeDeskMatePill'),
    activeDeskMateText: $('activeDeskMateText'),
    clearDeskMateBtn: $('clearDeskMateBtn'),
    previewStackStage: $('previewStackStage'),
    previewFrontCard: $('previewFrontCard'),
    previewMediaArea: $('previewMediaArea'),
    previewFrontImg: $('previewFrontImg'),
    previewFrontName: $('previewFrontName'),
    previewFrontTags: $('previewFrontTags'),
    previewRibbon: $('previewRibbon'),
    previewPrevBtn: $('previewPrevBtn'),
    previewBack1Img: $('previewBack1Img'),
    previewBack1Name: $('previewBack1Name'),
    previewBack2Img: $('previewBack2Img'),
    previewBack2Name: $('previewBack2Name'),
    previewSkipBtn: $('previewSkipBtn'),
    previewWantBtn: $('previewWantBtn'),
    previewDecideBtn: $('previewDecideBtn'),
    heroCoreDrawBtn: $('heroCoreDrawBtn'),
    heroCoreAtlasBtn: $('heroCoreAtlasBtn'),

    // 首页右栏
    todayDecidedBox: $('todayDecidedBox'),
    todayDecidedImg: $('todayDecidedImg'),
    todayDecidedName: $('todayDecidedName'),
    openTodayDecidedBtn: $('openTodayDecidedBtn'),
    clearTodayDecidedBtn: $('clearTodayDecidedBtn'),
    exploreFavsBtn: $('exploreFavsBtn'),
    wishCountBadge: $('wishCountBadge'),
    lobbyFavSummaryText: $('lobbyFavSummaryText'),
    railWishPreview: $('railWishPreview'),
    exploreSceneBtn: $('exploreSceneBtn'),
    filterScenePill: $('filterScenePill'),
    filterScenePanel: $('filterScenePanel'),
    railDinersMinus: $('railDinersMinus'),
    railDinersPlus: $('railDinersPlus'),
    railDinersNum: $('railDinersNum'),
    railScenarioChips: $('railScenarioChips'),
    exploreAtlasBtn: $('exploreAtlasBtn'),
    filterCuisinePill: $('filterCuisinePill'),
    filterCuisinePanel: $('filterCuisinePanel'),
    railCuisineChips: $('railCuisineChips'),
    cuisineSelectAllBtn: $('cuisineSelectAllBtn'),
    cuisineOpenAtlasBtn: $('cuisineOpenAtlasBtn'),
    exploreProfileBtn: $('exploreProfileBtn'),
    filterTastePill: $('filterTastePill'),
    filterTastePanel: $('filterTastePanel'),
    railAllergenChips: $('railAllergenChips'),
    tasteOpenProfileBtn: $('tasteOpenProfileBtn'),

    // 想吃清单抽屉
    favDrawer: $('favDrawer'),
    favDrawerScrim: $('favDrawerScrim'),
    favDrawerList: $('favDrawerList'),
    favDrawerCount: $('favDrawerCount'),
    favDrawerCloseBtn: $('favDrawerCloseBtn'),
    favDrawerProfileBtn: $('favDrawerProfileBtn'),

    // 拍板定餐 · 就吃这顿弹窗
    decideMealBackdrop: $('decideMealBackdrop'),
    decideCloseBtn: $('decideCloseBtn'),
    decideDishImg: $('decideDishImg'),
    decideDishTitle: $('decideDishTitle'),
    decideKeywordsList: $('decideKeywordsList'),
    decideCopyEcho: $('decideCopyEcho'),
    decidePinTodayBtn: $('decidePinTodayBtn'),
    decideToggleFavBtn: $('decideToggleFavBtn'),

    // 个人口味档案页
    profileGoFeedBtn: $('profileGoFeedBtn'),
    profileCardAvatar: $('profileCardAvatar'),
    profileCardName: $('profileCardName'),
    profileCardRole: $('profileCardRole'),
    profileCardBio: $('profileCardBio'),
    profLikedCountText: $('profLikedCountText'),
    profInteractionsText: $('profInteractionsText'),
    profCommentsCountText: $('profCommentsCountText'),
    profAllergensCountText: $('profAllergensCountText'),
    profileFavoritesList: $('profileFavoritesList'),
    exportProfileJsonBtn: $('exportProfileJsonBtn'),
    importProfileJsonInput: $('importProfileJsonInput'),
    profileEditForm: $('profileEditForm'),
    avatarPickerContainer: $('avatarPickerContainer'),
    profInputNickname: $('profInputNickname'),
    profInputRole: $('profInputRole'),
    profInputBio: $('profInputBio'),
    profInputFavFood: $('profInputFavFood'),
    profileAllergensGrid: $('profileAllergensGrid')
  };

  function toast(msg) {
    if (window.EatModule && window.EatModule.showToast) {
      window.EatModule.showToast(msg);
    }
  }

  function getCtx() {
    if (window.EatModule && window.EatModule.getContextSnapshot) {
      return window.EatModule.getContextSnapshot();
    }
    return { diners: 1, scenarioId: 'quick-lunch', scenarioLabel: '赶时间午餐', vibes: { allergens: [] } };
  }

  function isDishLiked(dishId) {
    return hubState.favorites.some((f) => f.id === dishId);
  }

  function animateWishlistBadges() {
    [els.hudFavCountText, els.wishCountBadge, els.hudFavoritesBtn, els.exploreFavsBtn].forEach((el) => {
      if (!el) return;
      el.classList.remove('badge-pop');
      void el.offsetWidth;
      el.classList.add('badge-pop');
    });
  }

  // 统一收藏/取消收藏入口（乐观即时反馈 + 云端持久化 + 全视图同步）
  async function toggleFavoriteDish(dishId, vibes = {}) {
    const dishObj = normalizeDishObject(dishId);
    if (!dishObj) return null;

    const wasLiked = isDishLiked(dishId);
    if (wasLiked) {
      hubState.favorites = hubState.favorites.filter((f) => f.id !== dishId);
    } else {
      hubState.favorites.unshift({ ...dishObj, viewerLiked: true });
      animateWishlistBadges();
    }
    safeSaveJSON(KEY_CLOUD_FAVS, hubState.favorites);
    syncTopHudAndProfile();
    renderPreviewDeck();
    syncDecideModalButtons();
    if (window.EatModule && window.EatModule.refreshOracleLikeButton) {
      window.EatModule.refreshOracleLikeButton();
    }
    if (window.EatFeed && window.EatFeed.syncCardLikedState) {
      window.EatFeed.syncCardLikedState(dishId, !wasLiked);
    }

    toast(!wasLiked ? `❤️ 已把「${dishObj.shortName}」收入想吃清单` : `已从想吃清单移除「${dishObj.shortName}」`);

    if (window.SupabaseLive) {
      try {
        const res = await window.SupabaseLive.sendInteraction({
          dishId,
          action: 'like',
          sessionId: 'unified_wish',
          vibes
        });
        if (Array.isArray(res.favorites)) {
          hubState.favorites = res.favorites;
          safeSaveJSON(KEY_CLOUD_FAVS, res.favorites);
        }
        if (typeof res.totalInteractions === 'number') {
          hubState.totalInteractions = res.totalInteractions;
        }
        syncTopHudAndProfile();
        if (window.EatFeed && window.EatFeed.syncCardLikedState) {
          window.EatFeed.syncCardLikedState(dishId, res.viewerLiked, res.likesCount);
        }
        return res;
      } catch {
        // keep optimistic local state smoothly
      }
    }
    return { viewerLiked: !wasLiked, likesCount: !wasLiked ? 1 : 0 };
  }

  // =====================================================
  // 「就吃这顿」确认弹窗：核心搜索词即点即复制 & 定为今日{餐别}
  // =====================================================
  let currentSelectedKw = '';

  function getCurrentMealLabel() {
    const ctx = getCtx();
    if (ctx.scenarioId === 'quick-lunch') return '午餐';
    if (ctx.scenarioId === 'late-night') return '夜宵';
    const slot = getTimeSlot();
    return { morning: '早餐', lunch: '午餐', afternoon: '下午茶', dinner: '晚餐', night: '夜宵' }[slot] || '这顿';
  }

  function openDecideSheet(dishOrId, catNameHint = '') {
    const dishObj = normalizeDishObject(dishOrId, catNameHint);
    if (!dishObj || !els.decideMealBackdrop) return;
    closeAllPopovers();
    hubState.activeDecideDish = dishObj;

    els.decideDishImg.src = dishObj.image;
    els.decideDishImg.alt = dishObj.name;
    els.decideDishTitle.textContent = dishObj.name;

    const kws = extractDeliveryKeywords(dishObj);
    currentSelectedKw = (kws[0] && kws[0].word) || dishObj.shortName || dishObj.name;

    els.decideKeywordsList.innerHTML = '';
    kws.forEach((item, idx) => {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = `decide-kw-chip${idx === 0 ? ' active' : ''}`;
      pill.innerHTML =
        idx === 0
          ? `<span class="kw-word">${escapeHTML(item.word)}</span><span class="kw-tag">推荐</span>`
          : `<span class="kw-word">${escapeHTML(item.word)}</span>`;
      pill.addEventListener('click', () => {
        currentSelectedKw = item.word;
        Array.from(els.decideKeywordsList.children).forEach((c) => c.classList.remove('active'));
        pill.classList.add('active');
        copySearchKeywordNow(currentSelectedKw, dishObj.id);
      });
      els.decideKeywordsList.appendChild(pill);
    });

    copySearchKeywordNow(currentSelectedKw, dishObj.id, { silentToast: true, skipTelemetry: true });

    syncDecideModalButtons();
    els.decideMealBackdrop.classList.remove('hidden');
  }

  function syncDecideModalButtons() {
    const d = hubState.activeDecideDish;
    if (!d) return;
    const isPinned = Boolean(hubState.todayDecided && hubState.todayDecided.id === d.id);
    const liked = isDishLiked(d.id);
    const mealLabel = getCurrentMealLabel();
    if (els.decidePinTodayBtn) {
      els.decidePinTodayBtn.textContent = isPinned ? `✓ 已定为今日${mealLabel}` : `定为今日${mealLabel}`;
      els.decidePinTodayBtn.classList.toggle('is-pinned', isPinned);
    }
    if (els.decideToggleFavBtn) {
      els.decideToggleFavBtn.textContent = liked ? '❤️ 已在想吃清单' : '🤍 加入想吃清单';
      els.decideToggleFavBtn.classList.toggle('is-liked', liked);
    }
  }

  function closeDecideSheet() {
    if (els.decideMealBackdrop) {
      els.decideMealBackdrop.classList.add('hidden');
    }
  }

  async function copySearchKeywordNow(word, dishId, opts = {}) {
    try {
      await navigator.clipboard.writeText(word);
    } catch {
      // ignore clipboard restriction
    }
    if (els.decideCopyEcho) {
      els.decideCopyEcho.textContent = `✓ 已复制「${word}」，去外卖 App 粘贴即可`;
      els.decideCopyEcho.classList.add('copied');
    }
    if (!opts.silentToast) {
      toast(`已复制「${word}」`);
    }
    if (dishId && !opts.skipTelemetry && window.SupabaseLive) {
      window.SupabaseLive.sendInteraction({ dishId, action: 'copy', sessionId: 'decide_sheet' }).catch(() => {});
    }
  }

  function renderTodayDecidedAndWishPreview() {
    if (els.todayDecidedBox) {
      const td = hubState.todayDecided;
      if (td && td.id) {
        els.todayDecidedBox.classList.remove('hidden');
        els.todayDecidedImg.src = td.image || dishImage(td.id);
        els.todayDecidedName.textContent = td.shortName || td.name;
      } else {
        els.todayDecidedBox.classList.add('hidden');
      }
    }

    if (!els.railWishPreview) return;
    if (hubState.favorites.length === 0) {
      els.railWishPreview.classList.add('hidden');
      els.railWishPreview.innerHTML = '';
      return;
    }

    els.railWishPreview.classList.remove('hidden');
    els.railWishPreview.innerHTML = '';
    hubState.favorites.slice(0, 3).forEach((dish) => {
      const row = document.createElement('div');
      row.className = 'wish-mini-item';

      const mainBtn = document.createElement('button');
      mainBtn.type = 'button';
      mainBtn.className = 'wish-mini-main';
      mainBtn.title = `查看「${dish.name}」`;
      const img = document.createElement('img');
      img.className = 'wish-mini-thumb';
      img.src = dish.image || dishImage(dish.id);
      img.alt = '';
      const name = document.createElement('span');
      name.className = 'wish-mini-name';
      name.textContent = dish.shortName || dish.name;
      mainBtn.appendChild(img);
      mainBtn.appendChild(name);
      mainBtn.addEventListener('click', () => openDecideSheet(dish));

      const act = document.createElement('button');
      act.type = 'button';
      act.className = 'wish-mini-go';
      act.textContent = '点餐';
      act.addEventListener('click', () => openDecideSheet(dish));

      row.appendChild(mainBtn);
      row.appendChild(act);
      els.railWishPreview.appendChild(row);
    });
  }

  // =====================================================
  // 双人在线搭伙（轻量折叠：单人零干扰，有搭子在线才展开）
  // =====================================================
  function updateConnectionBadge() {
    const others = hubState.onlineUsers.filter((u) => !u.isSelf);
    if (els.liveStatusDot) {
      els.liveStatusDot.classList.toggle('is-live', hubState.realtimeConnected);
      els.liveStatusDot.classList.toggle('is-connecting', !hubState.realtimeConnected);
    }
    if (els.friendsOnlineBadge) {
      if (others.length > 0) {
        els.friendsOnlineBadge.classList.remove('hidden');
        els.friendsOnlineBadge.textContent = `${others.length}位搭子同屏`;
      } else {
        els.friendsOnlineBadge.classList.add('hidden');
      }
    }
    if (els.inviteCodeText) {
      const code = (hubState.myClientId || '').slice(-4).toUpperCase();
      els.inviteCodeText.textContent = code || '----';
    }
  }

  function renderOnlineCompanions() {
    if (!els.lobbyFriendsList) return;
    const others = hubState.onlineUsers.filter((u) => !u.isSelf);
    if (others.length === 0) {
      els.lobbyFriendsList.classList.add('hidden');
      els.lobbyFriendsList.innerHTML = '';
      return;
    }

    els.lobbyFriendsList.classList.remove('hidden');
    els.lobbyFriendsList.innerHTML = '';
    others.slice(0, 4).forEach((u) => {
      const isMate = Boolean(hubState.mealBuddyClientId && hubState.mealBuddyClientId === u.clientId);
      const dispName = isAutoNickname(u.nickname) ? '同屏饭搭子' : u.nickname;

      const row = document.createElement('div');
      row.className = `online-row${isMate ? ' is-mate' : ''}`;

      const av = document.createElement('span');
      av.className = 'online-avatar';
      av.textContent = u.avatar || '🐱';

      const text = document.createElement('div');
      text.className = 'online-text';
      const name = document.createElement('span');
      name.className = 'online-name';
      name.textContent = dispName;
      const st = document.createElement('span');
      st.className = 'online-status';
      st.textContent = u.activeDishName ? `在看 ${u.activeDishName}` : '同屏挑菜中';
      text.appendChild(name);
      text.appendChild(st);

      const joinBtn = document.createElement('button');
      joinBtn.type = 'button';
      joinBtn.className = 'wish-mini-go';
      joinBtn.textContent = isMate ? '搭伙中' : '搭伙';
      joinBtn.addEventListener('click', () => toggleMealBuddy(u, dispName));

      row.appendChild(av);
      row.appendChild(text);
      row.appendChild(joinBtn);
      els.lobbyFriendsList.appendChild(row);
    });
  }

  function toggleMealBuddy(u, dispName) {
    if (hubState.mealBuddyClientId === u.clientId) {
      hubState.mealBuddyClientId = '';
      hubState.mealBuddySnapshot = null;
      if (window.EatModule && window.EatModule.setDinersCount) window.EatModule.setDinersCount(1);
      toast('已切回 1人就餐');
    } else {
      hubState.mealBuddyClientId = u.clientId;
      hubState.mealBuddySnapshot = { ...u, nickname: dispName };
      if (window.EatModule && window.EatModule.setDinersCount) window.EatModule.setDinersCount(2);
      toast(`已与「${dispName}」搭伙，自动切为 2人就餐`);
    }
    renderLobbyState();
  }

  async function refreshTopDishes() {
    if (!window.SupabaseLive || !window.SupabaseLive.fetchTopDishes) return;
    try {
      hubState.topDishes = await window.SupabaseLive.fetchTopDishes(3);
    } catch {
      hubState.topDishes = [];
    }
    renderBuzzList();
  }

  async function bootstrapFromSupabase() {
    if (!window.SupabaseLive) return;

    window.SupabaseLive.onConnectionChange((snap) => {
      hubState.cloudOnline = snap.cloudOnline;
      hubState.realtimeConnected = snap.realtimeConnected;
      hubState.myClientId = snap.clientId || hubState.myClientId;
      updateConnectionBadge();
      renderOnlineCompanions();
    });

    window.SupabaseLive.onPresenceChange((users, myId) => {
      hubState.onlineUsers = users;
      hubState.myClientId = myId || hubState.myClientId;
      updateConnectionBadge();
      renderOnlineCompanions();
    });

    window.SupabaseLive.onLiveEvent((ev) => {
      if (!hubState.liveEvents.some((item) => item.id === ev.id)) {
        hubState.liveEvents.unshift(ev);
        hubState.liveEvents = hubState.liveEvents.slice(0, 20);
        renderBuzzList();
      }
    });

    try {
      const data = await window.SupabaseLive.bootstrap();
      if (data && data.online) {
        hubState.cloudOnline = true;
        hubState.myClientId = data.clientId;
        if (data.profile) {
          hubState.profile = {
            ...data.profile,
            nickname: isAutoNickname(data.profile.nickname) ? '' : data.profile.nickname
          };
        }
        hubState.favorites = Array.isArray(data.favorites) ? data.favorites : hubState.favorites;
        hubState.liveEvents = Array.isArray(data.recentEvents) ? data.recentEvents : [];
        hubState.totalInteractions = data.totalInteractions || 0;
        hubState.myCommentsCount = data.myCommentsCount || 0;
        safeSaveJSON(KEY_CLOUD_PROFILE, hubState.profile);
        safeSaveJSON(KEY_CLOUD_FAVS, hubState.favorites);
      }
    } catch {
      hubState.cloudOnline = false;
    }

    updateConnectionBadge();
    syncTopHudAndProfile();
    renderLobbyState();
    renderProfileAndFavorites();
    refreshTopDishes();
  }

  // =====================================================
  // 模块切换
  // =====================================================
  function switchModule(modId) {
    if (!els.modulePanes[modId]) return;
    hubState.activeModule = modId;
    closeAllPopovers();
    closeFavDrawer();

    Object.entries(els.modulePanes).forEach(([id, pane]) => {
      if (id === modId) {
        pane.hidden = false;
        pane.classList.remove('active');
        void pane.offsetWidth;
        pane.classList.add('active');
      } else {
        pane.classList.remove('active');
        pane.hidden = true;
      }
    });

    document.body.classList.toggle('on-lobby', modId === 'lobby');
    if (els.backToLobbyBtn) els.backToLobbyBtn.classList.toggle('hidden', modId === 'lobby');

    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (modId === 'lobby') {
      renderLobbyState();
    } else if (modId === 'eat') {
      if (window.EatFeed && window.EatFeed.ensureLoaded) window.EatFeed.ensureLoaded();
    } else if (modId === 'profile') {
      renderProfileAndFavorites();
    }

    if (window.WeatherFX && window.WeatherFX.notifyLayoutShift) window.WeatherFX.notifyLayoutShift();
  }

  function openEatPage(page) {
    if (!page || page === 'feed') {
      switchModule('lobby');
      return;
    }
    switchModule('eat');
    if (window.EatModule && window.EatModule.openSubPage) {
      window.EatModule.openSubPage(page, { autoStart: true });
    }
  }

  function jumpToDishInFeed(dishId) {
    if (!dishId) return;
    switchModule('lobby');
    const existingIdx = hubState.previewDeck.findIndex((item) => item.dish.id === dishId);
    if (existingIdx >= 0) {
      if (existingIdx !== hubState.previewIndex) {
        hubState.previewHistory.push(hubState.previewIndex);
        hubState.previewIndex = existingIdx;
      }
      renderPreviewDeck();
    } else if (DISH_INDEX.has(dishId)) {
      const hit = DISH_INDEX.get(dishId);
      hubState.previewDeck.splice(hubState.previewIndex, 0, { dish: hit.dish, cat: hit.cat });
      renderPreviewDeck();
    }
    if (els.previewFrontCard) {
      els.previewFrontCard.classList.remove('deal-in');
      void els.previewFrontCard.offsetWidth;
      els.previewFrontCard.classList.add('deal-in');
    }
  }

  // =====================================================
  // 全站唯一就餐上下文同步（彻底消灭命名漂移）
  // =====================================================
  function syncContextPill() {
    const ctx = getCtx();
    const allergenCnt = ((ctx.vibes && ctx.vibes.allergens) || []).length;
    const baseSceneText = `${ctx.diners}人 · ${ctx.scenarioLabel}`;
    const topBarText = allergenCnt > 0 ? `${baseSceneText} · 忌口${allergenCnt}项` : baseSceneText;

    if (els.hudDinersSceneText) els.hudDinersSceneText.textContent = topBarText;
    if (els.filterScenePill) els.filterScenePill.textContent = baseSceneText;
    if (els.popDinersNum) els.popDinersNum.textContent = `${ctx.diners}人`;
    if (els.railDinersNum) els.railDinersNum.textContent = `${ctx.diners}人`;
    [els.popDinersMinus, els.railDinersMinus].forEach((b) => b && (b.disabled = ctx.diners <= 1));
    [els.popDinersPlus, els.railDinersPlus].forEach((b) => b && (b.disabled = ctx.diners >= 12));

    renderScenarioChips(els.popScenarioChips, ctx.scenarioId);
    renderScenarioChips(els.railScenarioChips, ctx.scenarioId);
    renderCuisineFilter();
    renderTasteFilter(ctx);

    if (hubState.activeModule === 'lobby') rebuildPreviewDeck(false);
  }

  function renderScenarioChips(container, activeId) {
    if (!container || !window.EatModule || !window.EatModule.getScenarios) return;
    container.innerHTML = '';
    window.EatModule.getScenarios().forEach((sc) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `soft-chip${sc.id === activeId ? ' is-on' : ''}`;
      chip.textContent = sc.label;
      chip.title = sc.tagline;
      chip.addEventListener('click', () => {
        try {
          sessionStorage.setItem(KEY_SCENE_PICKED, '1');
        } catch {
          // ignore
        }
        window.EatModule.setScenario(sc.id);
      });
      container.appendChild(chip);
    });
  }

  function renderCuisineFilter() {
    if (!window.EatModule || !window.EatModule.getCategoryFilters) return;
    const cats = window.EatModule.getCategoryFilters();
    const on = cats.filter((c) => c.enabled).length;
    if (els.filterCuisinePill) {
      els.filterCuisinePill.textContent = on === cats.length ? '全菜系' : `已选 ${on} 类`;
    }
    if (!els.railCuisineChips) return;
    els.railCuisineChips.innerHTML = '';
    cats.forEach((c) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `soft-chip${c.enabled ? ' is-on' : ''}`;
      chip.textContent = c.name;
      chip.addEventListener('click', () => {
        const ok = window.EatModule.toggleCategory(c.id);
        if (!ok) toast('至少保留一个菜系哦');
      });
      els.railCuisineChips.appendChild(chip);
    });
  }

  function renderAllergenChipsInto(container, opts, pickedSet) {
    if (!container) return;
    container.innerHTML = '';
    opts.forEach((o) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `soft-chip avoid${pickedSet.has(o.id) ? ' is-on' : ''}`;
      chip.textContent = `${o.icon} ${o.label}`;
      chip.addEventListener('click', () => toggleAllergenFromRail(o.id));
      container.appendChild(chip);
    });
  }

  function renderTasteFilter(ctx) {
    if (!window.EatModule || !window.EatModule.getAllergenOptions) return;
    const opts = window.EatModule.getAllergenOptions();
    const picked = new Set((ctx.vibes && ctx.vibes.allergens) || []);
    if (els.filterTastePill) {
      if (picked.size === 0) {
        els.filterTastePill.textContent = '无忌口';
      } else {
        const names = opts.filter((o) => picked.has(o.id)).map((o) => o.label);
        els.filterTastePill.textContent = names.length <= 2 ? names.join(' · ') : `忌口 ${names.length} 项`;
      }
    }
    renderAllergenChipsInto(els.railAllergenChips, opts, picked);
    renderAllergenChipsInto(els.popAllergenChips, opts, picked);
  }

  let allergenSaveTimer = null;
  function toggleAllergenFromRail(id) {
    const cur = new Set(hubState.profile.allergens || []);
    if (cur.has(id)) cur.delete(id);
    else cur.add(id);
    const list = Array.from(cur);
    hubState.profile = { ...hubState.profile, allergens: list };
    safeSaveJSON(KEY_CLOUD_PROFILE, hubState.profile);
    if (window.EatModule && window.EatModule.syncProfileAllergens) window.EatModule.syncProfileAllergens(list);
    if (window.EatFeed && window.EatFeed.onContextChanged) window.EatFeed.onContextChanged();

    clearTimeout(allergenSaveTimer);
    allergenSaveTimer = setTimeout(async () => {
      if (!window.SupabaseLive) return;
      try {
        const saved = await window.SupabaseLive.updateProfile({
          ...hubState.profile,
          nickname: getCustomNickname(hubState.profile) || '食客'
        });
        hubState.profile = {
          ...saved,
          nickname: isAutoNickname(saved.nickname) ? getCustomNickname(hubState.profile) : saved.nickname
        };
        safeSaveJSON(KEY_CLOUD_PROFILE, hubState.profile);
      } catch {
        // local state retained
      }
    }, 700);
  }

  function syncTopHudAndProfile() {
    const p = hubState.profile;
    const customNick = getCustomNickname(p);

    if (els.navUserAvatar) els.navUserAvatar.textContent = p.avatar || '🐱';
    if (els.navUserName) els.navUserName.textContent = customNick || '我的口味';

    const favCnt = hubState.favorites.length;
    [els.hudFavCountText, els.wishCountBadge].forEach((b) => {
      if (!b) return;
      b.textContent = String(favCnt);
      b.classList.toggle('is-zero', favCnt === 0);
    });
    if (els.lobbyFavSummaryText) {
      els.lobbyFavSummaryText.textContent =
        favCnt > 0 ? `已收藏 ${favCnt} 道，点开随时去点餐` : '点卡片「❤️ 想吃」即时收入这里';
    }
    renderFavDrawer();
    renderTodayDecidedAndWishPreview();

    if (window.EatModule && window.EatModule.syncProfileAllergens) {
      window.EatModule.syncProfileAllergens(p.allergens || []);
    }
    syncContextPill();
  }

  // =====================================================
  // 首页左栏：眼下胃口速选 + 当季常点好菜
  // =====================================================
  function renderBuzzList() {
    if (!els.lobbyBuzzList) return;
    const slot = getTimeSlot();
    const periodNames = {
      morning: '早间热选',
      lunch: '午间热选',
      afternoon: '午后热选',
      dinner: '晚间热选',
      night: '深夜热选'
    };
    if (els.lobbyHotPeriodTag) {
      els.lobbyHotPeriodTag.textContent = periodNames[slot] || '当季热选';
    }

    const items = [];
    const usedDish = new Set();

    hubState.topDishes.forEach((t) => {
      if (items.length >= 4 || usedDish.has(t.dishId) || !DISH_INDEX.has(t.dishId)) return;
      usedDish.add(t.dishId);
      const { dish } = DISH_INDEX.get(t.dishId);
      items.push({
        dishId: t.dishId,
        title: dish.shortName || dish.name,
        line: `${t.likesCount}人想吃 · ${dish.prepTime || '10分钟'}出餐`
      });
    });

    const picks = TIME_SLOT_PICKS[slot] || [];
    picks.forEach((id) => {
      if (items.length >= 4 || usedDish.has(id) || !DISH_INDEX.has(id)) return;
      usedDish.add(id);
      const { dish } = DISH_INDEX.get(id);
      const tag = (dish.tags && dish.tags[0]) || dish.spice || '人气好菜';
      items.push({
        dishId: id,
        title: dish.shortName || dish.name,
        line: `${tag} · ${dish.prepTime || '10分钟'}出餐`
      });
    });

    els.lobbyBuzzList.innerHTML = '';
    items.forEach((it) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'buzz-card';
      card.title = `点击查看「${it.title}」外卖搜索词`;
      const img = document.createElement('img');
      img.className = 'buzz-thumb';
      img.src = dishImage(it.dishId);
      img.alt = '';
      img.loading = 'lazy';
      const txt = document.createElement('span');
      txt.className = 'buzz-text';
      const t = document.createElement('span');
      t.className = 'buzz-title';
      t.textContent = it.title;
      const l = document.createElement('span');
      l.className = 'buzz-line';
      l.textContent = it.line;
      txt.appendChild(t);
      txt.appendChild(l);
      card.appendChild(img);
      card.appendChild(txt);
      card.addEventListener('click', () => openDecideSheet(it.dishId));
      els.lobbyBuzzList.appendChild(card);
    });
  }

  // =====================================================
  // 首页中央：今日推荐美食卡片叠层
  // =====================================================
  let lastDeckKey = '';
  function matchesCraving(dish, cat, craving) {
    if (!craving) return true;
    const txt = `${dish.name} ${dish.shortName || ''} ${dish.subtitle || ''} ${(dish.tags || []).join(' ')} ${cat.name}`;
    if (craving.noHeavySpice && /中辣|重辣/.test(dish.spice || '')) return false;
    if (craving.maxMins) {
      const m = String(dish.prepTime || '').match(/(\d+)/);
      const mins = m ? Number(m[1]) : 10;
      return mins <= craving.maxMins;
    }
    return craving.rx ? craving.rx.test(txt) : true;
  }

  function rebuildPreviewDeck(force) {
    const data = window.WHAT_TO_EAT_DATA;
    if (!data || !Array.isArray(data.categories) || !els.previewFrontCard) return;
    const ctx = getCtx();
    const enabled = new Set(
      window.EatModule && window.EatModule.getCategoryFilters
        ? window.EatModule.getCategoryFilters().filter((c) => c.enabled).map((c) => c.id)
        : data.categories.map((c) => c.id)
    );
    const allergenOpts =
      (data.vibeDimensions && data.vibeDimensions.allergens && data.vibeDimensions.allergens.options) || [];
    const rx = allergenOpts
      .filter((o) => (ctx.vibes.allergens || []).includes(o.id) && o.excludeRegex)
      .map((o) => {
        try {
          return new RegExp(o.excludeRegex);
        } catch {
          return null;
        }
      })
      .filter(Boolean);

    const activeCraving = CRAVING_FILTERS.find((c) => c.id === hubState.activeCravingId) || null;
    const key = `${ctx.diners}|${ctx.scenarioId}|${hubState.activeCravingId}|${Array.from(enabled).join(',')}|${(ctx.vibes.allergens || []).join(',')}`;
    if (!force && key === lastDeckKey && hubState.previewDeck.length > 0) return;
    lastDeckKey = key;

    const collectPool = (enforceCraving) => {
      const p = [];
      data.categories.forEach((cat) => {
        if (!enabled.has(cat.id)) return;
        if (cat.minDiners && ctx.diners < cat.minDiners) return;
        if (cat.maxDiners && ctx.diners > cat.maxDiners) return;
        (cat.dishes || []).forEach((d) => {
          if (Array.isArray(d.scenarios) && !d.scenarios.includes(ctx.scenarioId)) return;
          const full = `${d.name} ${d.shortName || ''} ${d.subtitle || ''}`;
          if (rx.some((r) => r.test(full))) return;
          if (enforceCraving && !matchesCraving(d, cat, activeCraving)) return;
          p.push({ dish: d, cat });
        });
      });
      return p;
    };

    let pool = collectPool(true);
    if (pool.length < 3 && activeCraving) pool = collectPool(false);

    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const deck = [];
    const rest = pool.slice();
    while (rest.length) {
      const lastCat = deck.length ? deck[deck.length - 1].cat.id : '';
      const idx = rest.findIndex((x) => x.cat.id !== lastCat);
      deck.push(rest.splice(idx >= 0 ? idx : 0, 1)[0]);
    }

    hubState.previewDeck = deck;
    hubState.previewIndex = 0;
    hubState.previewHistory = [];
    renderPreviewDeck();
  }

  function deckAt(offset) {
    const d = hubState.previewDeck;
    if (d.length === 0) return null;
    return d[(hubState.previewIndex + offset) % d.length];
  }

  function renderPreviewDeck() {
    const front = deckAt(0);
    if (!front) {
      els.previewFrontName.textContent = '放宽一点筛选试试';
      els.previewFrontTags.textContent = '当前条件下暂无匹配菜品';
      return;
    }
    const d = front.dish;
    els.previewFrontImg.src = dishImage(d.id);
    els.previewFrontImg.alt = d.name;
    els.previewFrontName.textContent = d.name;
    const tagList = (d.tags && d.tags.length > 0) ? d.tags.slice(0, 2).join(' · ') : front.cat.name;
    els.previewFrontTags.textContent = `${tagList} · ${d.prepTime || '10分钟'}出餐`;
    const liked = isDishLiked(d.id);
    els.previewRibbon.textContent = liked ? '❤️ 已在想吃清单' : `${front.cat.name} · 今日推荐`;
    els.previewRibbon.classList.toggle('is-liked', liked);
    if (els.previewWantBtn) {
      els.previewWantBtn.innerHTML = liked ? '<span>❤️ 已想吃</span>' : '<span>🤍 想吃</span>';
    }
    if (els.previewPrevBtn) {
      els.previewPrevBtn.classList.toggle('hidden', hubState.previewHistory.length === 0);
    }

    const b1 = deckAt(1);
    const b2 = deckAt(2);
    if (b1) {
      els.previewBack1Img.src = dishImage(b1.dish.id);
      if (els.previewBack1Name) els.previewBack1Name.textContent = b1.dish.shortName || b1.dish.name;
    }
    if (b2) {
      els.previewBack2Img.src = dishImage(b2.dish.id);
      if (els.previewBack2Name) els.previewBack2Name.textContent = b2.dish.shortName || b2.dish.name;
    }
  }

  function advancePreview(direction) {
    if (hubState.previewBusy || hubState.previewDeck.length === 0) return;
    hubState.previewBusy = true;
    hubState.previewHistory.push(hubState.previewIndex);
    if (hubState.previewHistory.length > 40) hubState.previewHistory.shift();
    const card = els.previewFrontCard;
    card.classList.remove('deal-in');
    card.classList.add(direction === 'right' ? 'fly-right' : 'fly-left');
    setTimeout(() => {
      hubState.previewIndex = (hubState.previewIndex + 1) % hubState.previewDeck.length;
      card.classList.remove('fly-right', 'fly-left');
      renderPreviewDeck();
      void card.offsetWidth;
      card.classList.add('deal-in');
      hubState.previewBusy = false;
    }, 260);
  }

  function previewPrev() {
    if (hubState.previewBusy || hubState.previewHistory.length === 0) return;
    const prevIdx = hubState.previewHistory.pop();
    if (typeof prevIdx !== 'number') return;
    hubState.previewIndex = prevIdx;
    renderPreviewDeck();
    const card = els.previewFrontCard;
    if (card) {
      card.classList.remove('deal-in', 'fly-right', 'fly-left');
      void card.offsetWidth;
      card.classList.add('deal-in');
    }
  }

  async function previewWant() {
    const cur = deckAt(0);
    if (!cur) return;
    const d = cur.dish;
    const already = isDishLiked(d.id);
    advancePreview('right');
    if (!already) {
      await toggleFavoriteDish(d.id);
    } else {
      toast(`「${d.shortName || d.name}」已经在想吃清单里啦`);
    }
  }

  function previewSkip() {
    const cur = deckAt(0);
    advancePreview('left');
    if (cur && window.SupabaseLive) {
      window.SupabaseLive.sendInteraction({ dishId: cur.dish.id, action: 'reroll', sessionId: 'lobby_preview' }).catch(() => {});
    }
  }

  function previewDecide() {
    const cur = deckAt(0);
    if (!cur) return;
    openDecideSheet(cur.dish, cur.cat.name);
  }

  function bindPreviewGestures() {
    const card = els.previewFrontCard;
    if (!card) return;
    let startX = 0;
    let startY = 0;
    let tracking = false;
    let moved = false;

    card.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      tracking = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
    });
    card.addEventListener('pointermove', (e) => {
      if (!tracking) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 12) moved = true;
      card.classList.toggle('lean-right', dx > 30);
      card.classList.toggle('lean-left', dx < -30);
    });
    const end = (e) => {
      if (!tracking) return;
      tracking = false;
      card.classList.remove('lean-right', 'lean-left');
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.abs(dx) > 58 && Math.abs(dx) > Math.abs(dy)) {
        if (dx > 0) previewWant();
        else previewSkip();
      } else if (!moved && e.type === 'pointerup') {
        previewDecide();
      }
    };
    card.addEventListener('pointerup', end);
    card.addEventListener('pointerleave', (e) => {
      if (tracking) {
        tracking = false;
        card.classList.remove('lean-right', 'lean-left');
        const dx = e.clientX - startX;
        if (Math.abs(dx) > 58) (dx > 0 ? previewWant : previewSkip)();
      }
    });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        previewDecide();
      }
    });

    if (els.previewMediaArea) {
      els.previewMediaArea.addEventListener('dblclick', (e) => {
        if (e.target.closest('button')) return;
        e.stopPropagation();
        previewWant();
      });
    }

    if (els.previewStackStage) {
      let lastWheelAt = 0;
      els.previewStackStage.addEventListener(
        'wheel',
        (e) => {
          if (Math.abs(e.deltaY) < 16) return;
          e.preventDefault();
          const now = Date.now();
          if (now - lastWheelAt < 360) return;
          lastWheelAt = now;
          if (e.deltaY > 0) previewSkip();
          else if (hubState.previewHistory.length > 0) previewPrev();
        },
        { passive: false }
      );
    }

    document.addEventListener('keydown', (e) => {
      if (hubState.activeModule !== 'lobby') return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (els.decideMealBackdrop && !els.decideMealBackdrop.classList.contains('hidden')) return;
      if (els.favDrawer && els.favDrawer.classList.contains('open')) return;
      if (els.scenePopover && !els.scenePopover.classList.contains('hidden')) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        previewWant();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        e.preventDefault();
        previewSkip();
      } else if (e.key === 'ArrowUp' && hubState.previewHistory.length > 0) {
        e.preventDefault();
        previewPrev();
      }
    });

    if (els.previewPrevBtn) {
      els.previewPrevBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        previewPrev();
      });
    }
    els.previewSkipBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      previewSkip();
    });
    els.previewWantBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      previewWant();
    });
    if (els.previewDecideBtn) {
      els.previewDecideBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        previewDecide();
      });
    }
  }

  // =====================================================
  // 首页暖心时段文案（无生硬机器代号）
  // =====================================================
  function renderLobbyState() {
    renderBuzzList();
    renderOnlineCompanions();
    renderTodayDecidedAndWishPreview();

    const customNick = getCustomNickname(hubState.profile);
    const call = customNick ? `，${customNick}` : '';
    const slot = getTimeSlot();
    const copy = {
      morning: ['元气早餐 · 先吃口热乎的', `早安${call}！来口热乎早饭唤醒胃口吧`],
      lunch: ['午饭黄金档 · 吃饱下午不犯困', `午饭时间到${call}，挑顿顺口又管饱的好菜吧`],
      afternoon: ['午后解馋 · 来点小确幸', `下午嘴馋了${call}？挑份热乎小食垫垫吧`],
      dinner: ['晚饭回血 · 犒劳忙碌一天', `忙了一天${call}，晚饭吃顿热乎好的吧`],
      night: ['深夜食堂 · 热乎的最治愈', `夜深饿了${call}？刷一碗热乎夜宵吧`]
    }[slot];

    if (els.lobbySeasonTag) els.lobbySeasonTag.textContent = copy[0];
    if (els.lobbyHeroTitle) els.lobbyHeroTitle.textContent = copy[1];
    if (els.lobbyHeroSubtitle) {
      els.lobbyHeroSubtitle.textContent = '精选 237 道真实家常与地道好菜，越刷越懂你的胃，3 秒终结今天吃啥。';
    }

    const mate = hubState.mealBuddySnapshot;
    if (els.activeDeskMatePill) {
      if (mate && hubState.mealBuddyClientId) {
        els.activeDeskMatePill.classList.remove('hidden');
        els.activeDeskMateText.textContent = `${mate.avatar || '🐱'} 正和 ${mate.nickname} 搭伙挑双人餐`;
      } else {
        els.activeDeskMatePill.classList.add('hidden');
      }
    }

    rebuildPreviewDeck(false);
  }

  // =====================================================
  // 弹层与侧滑想吃清单抽屉
  // =====================================================
  function setPopover(btn, pop, open) {
    if (!btn || !pop) return;
    pop.classList.toggle('hidden', !open);
    btn.setAttribute('aria-expanded', String(open));
  }

  function closeAllPopovers() {
    setPopover(els.hudSceneQuickBtn, els.scenePopover, false);
    setPopover(els.toggleAddFriendBtn, els.invitePopover, false);
  }

  function toggleFilterPanel(which) {
    const map = {
      scene: [els.exploreSceneBtn, els.filterScenePanel],
      cuisine: [els.exploreAtlasBtn, els.filterCuisinePanel],
      taste: [els.exploreProfileBtn, els.filterTastePanel]
    };
    const next = hubState.openFilter === which ? '' : which;
    hubState.openFilter = next;
    Object.entries(map).forEach(([k, [btn, panel]]) => {
      if (!btn || !panel) return;
      const open = k === next;
      panel.classList.toggle('hidden', !open);
      btn.setAttribute('aria-expanded', String(open));
      btn.parentElement.classList.toggle('is-open', open);
    });
  }

  function getShareUrl() {
    const isLocal = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname) || !window.location.protocol.startsWith('http');
    if (isLocal) return (window.SupabaseLive && window.SupabaseLive.PUBLIC_SHARE_URL) || PUBLIC_URL_FALLBACK;
    return `${window.location.origin}${window.location.pathname}`;
  }

  async function copyText(text, okMsg) {
    try {
      await navigator.clipboard.writeText(text);
      toast(okMsg);
    } catch {
      toast(text);
    }
  }

  function renderFavDrawer() {
    if (!els.favDrawerList) return;
    const favs = hubState.favorites;
    if (els.favDrawerCount) els.favDrawerCount.textContent = `(${favs.length})`;
    els.favDrawerList.innerHTML = '';
    if (favs.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'fav-empty';
      empty.innerHTML = '<span class="fav-empty-icon">🍽️</span><span>还没有加入想吃的菜</span><span class="fav-empty-sub">在卡片上点「❤️ 想吃」或右滑卡片，喜欢的菜就会躺在这里随时等你点餐</span>';
      els.favDrawerList.appendChild(empty);
      return;
    }
    favs.forEach((dish) => {
      const row = document.createElement('div');
      row.className = 'fav-row';

      const mainBtn = document.createElement('button');
      mainBtn.type = 'button';
      mainBtn.className = 'fav-row-main';
      const img = document.createElement('img');
      img.className = 'fav-row-thumb';
      img.src = dish.image || dishImage(dish.id);
      img.alt = '';
      img.loading = 'lazy';
      const txt = document.createElement('span');
      txt.className = 'fav-row-text';
      const n = document.createElement('span');
      n.className = 'fav-row-name';
      n.textContent = dish.shortName || dish.name;
      const s = document.createElement('span');
      s.className = 'fav-row-sub';
      s.textContent = `${dish.categoryName || '精选'}${dish.prepTime ? ` · ${dish.prepTime}` : ''}`;
      txt.appendChild(n);
      txt.appendChild(s);
      mainBtn.appendChild(img);
      mainBtn.appendChild(txt);
      mainBtn.addEventListener('click', () => {
        closeFavDrawer();
        jumpToDishInFeed(dish.id);
      });

      const orderBtn = document.createElement('button');
      orderBtn.type = 'button';
      orderBtn.className = 'wish-mini-go';
      orderBtn.textContent = '搜外卖';
      orderBtn.addEventListener('click', () => {
        closeFavDrawer();
        openDecideSheet(dish);
      });

      row.appendChild(mainBtn);
      row.appendChild(orderBtn);
      els.favDrawerList.appendChild(row);
    });
  }

  function openFavDrawer() {
    closeAllPopovers();
    renderFavDrawer();
    els.favDrawer.classList.add('open');
    els.favDrawer.setAttribute('aria-hidden', 'false');
    els.favDrawerScrim.classList.remove('hidden');
  }

  function closeFavDrawer() {
    if (!els.favDrawer) return;
    els.favDrawer.classList.remove('open');
    els.favDrawer.setAttribute('aria-hidden', 'true');
    els.favDrawerScrim.classList.add('hidden');
  }

  function autoPickScenarioByTime() {
    try {
      if (sessionStorage.getItem(KEY_SCENE_PICKED)) return;
    } catch {
      // ignore
    }
    if (!window.EatModule || !window.EatModule.setScenario) return;
    const slot = getTimeSlot();
    const target = slot === 'night' ? 'late-night' : slot === 'lunch' ? 'quick-lunch' : 'after-school';
    window.EatModule.setScenario(target);
  }

  // =====================================================
  // 口味档案页
  // =====================================================
  function renderProfileAndFavorites() {
    const p = hubState.profile;
    const customNick = getCustomNickname(p);
    els.profileCardAvatar.textContent = p.avatar || '🐱';
    els.profileCardName.textContent = customNick || '我的口味';
    els.profileCardRole.textContent = p.role || '认真吃饭';
    const baseBio = p.bio || '把真正觉得好吃的都记下来，下次不纠结。';
    els.profileCardBio.textContent = p.favFood ? `${baseBio}（偏爱：${p.favFood}）` : baseBio;

    els.profLikedCountText.textContent = `${hubState.favorites.length} 道`;
    els.profInteractionsText.textContent = `${hubState.totalInteractions} 次`;
    els.profCommentsCountText.textContent = `${hubState.myCommentsCount} 条`;
    els.profAllergensCountText.textContent = `${(p.allergens || []).length} 项`;

    els.profileFavoritesList.innerHTML = '';
    if (hubState.favorites.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'quiet-note';
      empty.textContent = '还没有收藏菜品哦，遇到想吃的点「❤️ 想吃」就会存到这里。';
      els.profileFavoritesList.appendChild(empty);
    } else {
      hubState.favorites.slice(0, 24).forEach((dish) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'fav-dish-chip';
        chip.title = `提取「${dish.name}」外卖搜索词`;
        const img = document.createElement('img');
        img.src = dish.image || dishImage(dish.id);
        img.alt = '';
        img.className = 'fav-dish-thumb';
        const span = document.createElement('span');
        span.className = 'fav-dish-label';
        span.textContent = dish.shortName || dish.name;
        chip.appendChild(img);
        chip.appendChild(span);
        chip.addEventListener('click', () => openDecideSheet(dish));
        els.profileFavoritesList.appendChild(chip);
      });
    }

    els.profInputNickname.value = customNick;
    els.profInputRole.value = p.role || '';
    els.profInputBio.value = p.bio || '';
    els.profInputFavFood.value = p.favFood || '';

    renderAvatarPicker(p.avatar || '🐱');
    renderProfileAllergenPills(p.allergens || []);
  }

  let draftSelectedAvatar = hubState.profile.avatar || '🐱';
  let draftSelectedAllergens = new Set(hubState.profile.allergens || []);

  function renderAvatarPicker(activeAvatar) {
    draftSelectedAvatar = activeAvatar;
    els.avatarPickerContainer.innerHTML = '';
    AVATAR_OPTIONS.forEach((av) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `avatar-choice-btn${av === draftSelectedAvatar ? ' selected' : ''}`;
      btn.textContent = av;
      btn.addEventListener('click', () => {
        draftSelectedAvatar = av;
        Array.from(els.avatarPickerContainer.children).forEach((c) => {
          c.classList.toggle('selected', c.textContent === av);
        });
      });
      els.avatarPickerContainer.appendChild(btn);
    });
  }

  function renderProfileAllergenPills(selectedList) {
    draftSelectedAllergens = new Set(selectedList);
    els.profileAllergensGrid.innerHTML = '';
    const data = window.WHAT_TO_EAT_DATA;
    const opts =
      (data && data.vibeDimensions && data.vibeDimensions.allergens && data.vibeDimensions.allergens.options) || [];

    opts.forEach((opt) => {
      const active = draftSelectedAllergens.has(opt.id);
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = `vibe-pill exclusion-pill${active ? ' selected' : ''}`;
      pill.innerHTML = `<span>${opt.icon}</span><span>${escapeHTML(opt.shortLabel)}</span>`;
      pill.addEventListener('click', () => {
        if (draftSelectedAllergens.has(opt.id)) {
          draftSelectedAllergens.delete(opt.id);
          pill.classList.remove('selected');
        } else {
          draftSelectedAllergens.add(opt.id);
          pill.classList.add('selected');
        }
      });
      els.profileAllergensGrid.appendChild(pill);
    });
  }

  function exportUserDataJSON() {
    const payload = {
      exportedAt: new Date().toISOString(),
      profile: hubState.profile,
      favorites: hubState.favorites,
      todayDecided: hubState.todayDecided
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'what-to-eat-foodie-profile.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast('口味档案已导出');
  }

  function importUserDataJSON(file) {
    if (!file || file.size > MAX_BYTES * 2) {
      toast('文件过大或格式无效');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (parsed.profile) {
          hubState.profile = window.SupabaseLive ? await window.SupabaseLive.updateProfile(parsed.profile) : parsed.profile;
          safeSaveJSON(KEY_CLOUD_PROFILE, hubState.profile);
        }
        syncTopHudAndProfile();
        renderLobbyState();
        renderProfileAndFavorites();
        toast('口味档案已恢复');
      } catch {
        toast('无法解析该文件');
      }
    };
    reader.readAsText(file);
  }

  // =====================================================
  // 事件绑定
  // =====================================================
  function bindEvents() {
    els.brandHomeBtn.addEventListener('click', () => switchModule('lobby'));
    if (els.backToLobbyBtn) els.backToLobbyBtn.addEventListener('click', () => switchModule('lobby'));

    els.navProfileChipBtn.addEventListener('click', () => switchModule('profile'));
    els.hudFavoritesBtn.addEventListener('click', openFavDrawer);
    els.exploreFavsBtn.addEventListener('click', openFavDrawer);
    els.favDrawerCloseBtn.addEventListener('click', closeFavDrawer);
    els.favDrawerScrim.addEventListener('click', closeFavDrawer);
    els.favDrawerProfileBtn.addEventListener('click', () => switchModule('profile'));

    if (els.resetCravingBtn) {
      els.resetCravingBtn.addEventListener('click', () => {
        hubState.activeCravingId = '';
        renderCravingChips();
        rebuildPreviewDeck(true);
      });
    }

    // 拍板定餐弹窗事件
    if (els.decideCloseBtn) els.decideCloseBtn.addEventListener('click', closeDecideSheet);
    if (els.decideMealBackdrop) {
      els.decideMealBackdrop.addEventListener('click', (e) => {
        if (e.target === els.decideMealBackdrop) closeDecideSheet();
      });
    }
    if (els.decidePinTodayBtn) {
      els.decidePinTodayBtn.addEventListener('click', () => {
        const d = hubState.activeDecideDish;
        if (!d) return;
        const mealLabel = getCurrentMealLabel();
        const kwToCopy = currentSelectedKw || d.shortName || d.name;
        copySearchKeywordNow(kwToCopy, d.id, { silentToast: true });
        hubState.todayDecided = d;
        safeSaveJSON(KEY_TODAY_DECIDED, hubState.todayDecided);
        syncDecideModalButtons();
        renderTodayDecidedAndWishPreview();
        closeDecideSheet();
        toast(`✓ 已定为今日${mealLabel}，搜索词「${kwToCopy}」已复制`);
      });
    }
    if (els.decideToggleFavBtn) {
      els.decideToggleFavBtn.addEventListener('click', () => {
        const d = hubState.activeDecideDish;
        if (d) toggleFavoriteDish(d.id);
      });
    }
    if (els.openTodayDecidedBtn) {
      els.openTodayDecidedBtn.addEventListener('click', () => {
        if (hubState.todayDecided) openDecideSheet(hubState.todayDecided);
      });
    }
    if (els.clearTodayDecidedBtn) {
      els.clearTodayDecidedBtn.addEventListener('click', () => {
        hubState.todayDecided = null;
        safeSaveJSON(KEY_TODAY_DECIDED, null);
        renderTodayDecidedAndWishPreview();
      });
    }

    // 顶部统一就餐上下文选择器
    els.hudSceneQuickBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = els.scenePopover.classList.contains('hidden');
      closeAllPopovers();
      setPopover(els.hudSceneQuickBtn, els.scenePopover, open);
    });

    const stepDiners = (delta) => {
      const ctx = getCtx();
      if (window.EatModule && window.EatModule.setDinersCount) window.EatModule.setDinersCount(ctx.diners + delta);
    };
    els.popDinersMinus.addEventListener('click', () => stepDiners(-1));
    els.popDinersPlus.addEventListener('click', () => stepDiners(1));
    els.railDinersMinus.addEventListener('click', () => stepDiners(-1));
    els.railDinersPlus.addEventListener('click', () => stepDiners(1));

    // 双人搭伙邀请（若存在）
    if (els.toggleAddFriendBtn && els.invitePopover) {
      els.toggleAddFriendBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const open = els.invitePopover.classList.contains('hidden');
        closeAllPopovers();
        if (els.inviteLinkText) els.inviteLinkText.textContent = getShareUrl();
        setPopover(els.toggleAddFriendBtn, els.invitePopover, open);
      });
    }
    if (els.copyInviteLinkBtn) {
      els.copyInviteLinkBtn.addEventListener('click', () => copyText(getShareUrl(), '链接已复制，发给朋友就能一起挑'));
    }
    if (els.copyInviteCodeBtn && els.inviteCodeText) {
      els.copyInviteCodeBtn.addEventListener('click', () => {
        const code = els.inviteCodeText.textContent;
        copyText(`来一起挑这顿吃啥（同屏暗号 ${code}）：${getShareUrl()}`, '邀请信息已复制');
      });
    }

    [els.scenePopover, els.invitePopover].filter(Boolean).forEach((p) => p.addEventListener('click', (e) => e.stopPropagation()));
    document.addEventListener('click', closeAllPopovers);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllPopovers();
        closeFavDrawer();
        closeDecideSheet();
      }
    });

    if (els.heroCoreDrawBtn) els.heroCoreDrawBtn.addEventListener('click', () => openEatPage('oracle'));
    if (els.heroCoreAtlasBtn) els.heroCoreAtlasBtn.addEventListener('click', () => openEatPage('atlas'));

    els.exploreSceneBtn.addEventListener('click', () => toggleFilterPanel('scene'));
    els.exploreAtlasBtn.addEventListener('click', () => toggleFilterPanel('cuisine'));
    els.exploreProfileBtn.addEventListener('click', () => toggleFilterPanel('taste'));
    els.cuisineSelectAllBtn.addEventListener('click', () => {
      if (window.EatModule && window.EatModule.enableAllCategories) window.EatModule.enableAllCategories();
    });
    els.cuisineOpenAtlasBtn.addEventListener('click', () => openEatPage('atlas'));
    els.tasteOpenProfileBtn.addEventListener('click', () => switchModule('profile'));

    if (els.profileGoFeedBtn) els.profileGoFeedBtn.addEventListener('click', () => switchModule('lobby'));

    if (els.clearDeskMateBtn) {
      els.clearDeskMateBtn.addEventListener('click', () => {
        hubState.mealBuddyClientId = '';
        hubState.mealBuddySnapshot = null;
        if (window.EatModule && window.EatModule.setDinersCount) window.EatModule.setDinersCount(1);
        renderLobbyState();
      });
    }

    bindPreviewGestures();

    els.profileEditForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const customName = els.profInputNickname.value.trim().slice(0, 18);
      const nextProfile = {
        avatar: draftSelectedAvatar,
        nickname: customName || '食客',
        role: els.profInputRole.value.trim().slice(0, 16) || '认真吃饭',
        bio: els.profInputBio.value.trim().slice(0, 60),
        favFood: els.profInputFavFood.value.trim().slice(0, 28),
        allergens: Array.from(draftSelectedAllergens)
      };
      try {
        const saved = window.SupabaseLive ? await window.SupabaseLive.updateProfile(nextProfile) : nextProfile;
        hubState.profile = { ...saved, nickname: customName };
        safeSaveJSON(KEY_CLOUD_PROFILE, hubState.profile);
        syncTopHudAndProfile();
        renderLobbyState();
        renderProfileAndFavorites();
        if (window.EatFeed && window.EatFeed.onContextChanged) window.EatFeed.onContextChanged();
        toast('偏好设置已保存');
      } catch {
        toast('保存失败，请检查网络');
      }
    });

    els.exportProfileJsonBtn.addEventListener('click', exportUserDataJSON);
    els.importProfileJsonInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) importUserDataJSON(file);
      e.target.value = '';
    });

    let lastSlot = getTimeSlot();
    setInterval(() => {
      const s = getTimeSlot();
      if (s !== lastSlot) {
        lastSlot = s;
        if (hubState.activeModule === 'lobby') renderLobbyState();
      }
    }, 60000);
  }

  function init() {
    document.body.classList.add('on-lobby');
    bindEvents();
    autoPickScenarioByTime();
    syncTopHudAndProfile();
    renderLobbyState();
    rebuildPreviewDeck(true);
    renderProfileAndFavorites();
    updateConnectionBadge();
    bootstrapFromSupabase();
  }

  window.FoodieHub = Object.freeze({
    switchModule,
    syncContextPill,
    isDishLiked,
    toggleFavoriteDish,
    openDecideSheet,
    onInteractionUpdated: ({ favorites, totalInteractions }) => {
      if (Array.isArray(favorites)) {
        hubState.favorites = favorites;
        safeSaveJSON(KEY_CLOUD_FAVS, favorites);
      }
      if (typeof totalInteractions === 'number') hubState.totalInteractions = totalInteractions;
      syncTopHudAndProfile();
      if (hubState.activeModule === 'profile') renderProfileAndFavorites();
    },
    incrementCommentStat: () => {
      hubState.myCommentsCount += 1;
      hubState.totalInteractions += 1;
      syncTopHudAndProfile();
    },
    getProfileSnapshot: () => ({ ...hubState.profile }),
    getActiveModule: () => hubState.activeModule
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
