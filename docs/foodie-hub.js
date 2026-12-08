(() => {
  'use strict';

  // 清理旧版任何本地演示缓存，确保数据只来自云端
  try {
    localStorage.removeItem('wteFoodieV1.buddies');
    localStorage.removeItem('wteFoodieV1.favorites');
    localStorage.removeItem('wteFoodieV1.profile');
  } catch {
    // ignore
  }

  const KEY_CLOUD_PROFILE = 'wteCloud.v1.profile';
  const KEY_CLOUD_FAVS = 'wteCloud.v1.favorites';
  const KEY_SCENE_PICKED = 'wteLobby.v2.scenePicked';
  const MAX_BYTES = 32768;
  const PUBLIC_URL_FALLBACK = 'https://xiuli-tang.github.io/WTE/';

  const AVATAR_OPTIONS = ['🐱', '🦊', '🐶', '🐰', '🐼', '🦉', '🐻', '🐨', '🦦', '🐿️', '🍜', '🥟'];

  const INITIAL_PROFILE = {
    avatar: '🐱',
    nickname: '在线食客',
    role: '在线觅食中',
    bio: '',
    favFood: '',
    allergens: []
  };

  // 冷启动时的编辑精选（明确标注为「小编推荐」，内容取自真实菜单与真实吃法小贴士，不冒充任何用户）
  const EDITOR_PICKS_BY_SLOT = {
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

  function formatRelativeTime(isoOrMs) {
    const ms = typeof isoOrMs === 'number' ? isoOrMs : new Date(isoOrMs).getTime();
    if (!ms || Number.isNaN(ms)) return '刚刚';
    const diffSec = Math.max(1, Math.floor((Date.now() - ms) / 1000));
    if (diffSec < 60) return '刚刚';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)} 分钟前`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} 小时前`;
    return `${Math.floor(diffSec / 86400)} 天前`;
  }

  function getTimeSlot(hour = new Date().getHours()) {
    if (hour >= 5 && hour < 10) return 'morning';
    if (hour >= 10 && hour < 14) return 'lunch';
    if (hour >= 14 && hour < 17) return 'afternoon';
    if (hour >= 17 && hour < 21) return 'dinner';
    return 'night';
  }

  // 菜单目录索引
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

  function dishShortName(id) {
    const hit = DISH_INDEX.get(id);
    return hit ? hit.dish.shortName || hit.dish.name : '';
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
    totalInteractions: 0,
    myCommentsCount: 0,
    mealBuddyClientId: '',
    mealBuddySnapshot: null,
    previewDeck: [],
    previewIndex: 0,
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

    // 左栏
    liveStatusDot: $('liveStatusDot'),
    friendsOnlineBadge: $('friendsOnlineBadge'),
    toggleAddFriendBtn: $('toggleAddFriendBtn'),
    invitePopover: $('invitePopover'),
    inviteLinkText: $('inviteLinkText'),
    inviteCodeText: $('inviteCodeText'),
    copyInviteLinkBtn: $('copyInviteLinkBtn'),
    copyInviteCodeBtn: $('copyInviteCodeBtn'),
    lobbyFriendsList: $('lobbyFriendsList'),
    lobbyBuzzLabel: $('lobbyBuzzLabel'),
    lobbyBuzzList: $('lobbyBuzzList'),

    // 中间
    lobbySeasonTag: $('lobbySeasonTag'),
    lobbyHeroTitle: $('lobbyHeroTitle'),
    lobbyHeroSubtitle: $('lobbyHeroSubtitle'),
    activeDeskMatePill: $('activeDeskMatePill'),
    activeDeskMateText: $('activeDeskMateText'),
    clearDeskMateBtn: $('clearDeskMateBtn'),
    previewFrontCard: $('previewFrontCard'),
    previewFrontImg: $('previewFrontImg'),
    previewFrontName: $('previewFrontName'),
    previewFrontTags: $('previewFrontTags'),
    previewRibbon: $('previewRibbon'),
    previewBack1Img: $('previewBack1Img'),
    previewBack1Name: $('previewBack1Name'),
    previewBack2Img: $('previewBack2Img'),
    previewBack2Name: $('previewBack2Name'),
    previewSkipBtn: $('previewSkipBtn'),
    previewWantBtn: $('previewWantBtn'),
    heroCoreFeedBtn: $('heroCoreFeedBtn'),
    heroCoreDrawBtn: $('heroCoreDrawBtn'),

    // 右栏
    exploreFavsBtn: $('exploreFavsBtn'),
    wishCountBadge: $('wishCountBadge'),
    lobbyFavSummaryText: $('lobbyFavSummaryText'),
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

    // 食客档案页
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
    return { diners: 1, scenarioId: 'after-school', scenarioLabel: '放学/下班后', vibes: { allergens: [] } };
  }

  // =====================================================
  // 云端连接与在线状态（并入左栏标题旁的小绿点）
  // =====================================================
  function getOnlineList() {
    if (hubState.onlineUsers.length > 0) return hubState.onlineUsers;
    if (!hubState.cloudOnline) return [];
    return [
      {
        clientId: hubState.myClientId || 'self',
        isSelf: true,
        nickname: hubState.profile.nickname || '在线食客',
        avatar: hubState.profile.avatar || '🐱',
        role: hubState.profile.role || '',
        statusText: '正在首页挑吃的',
        activeDishId: '',
        activeDishName: ''
      }
    ];
  }

  function updateConnectionBadge() {
    const n = getOnlineList().length;
    if (els.liveStatusDot) {
      els.liveStatusDot.classList.toggle('is-live', hubState.realtimeConnected);
      els.liveStatusDot.classList.toggle('is-connecting', !hubState.realtimeConnected);
      els.liveStatusDot.title = hubState.realtimeConnected ? '实时在线' : '连接中…';
    }
    if (els.friendsOnlineBadge) {
      els.friendsOnlineBadge.textContent = hubState.cloudOnline ? `${n}人` : '…';
      els.friendsOnlineBadge.title = hubState.cloudOnline ? `当前 ${n} 人在线` : '连接中';
    }
    if (els.inviteCodeText) {
      const code = (hubState.myClientId || '').slice(-4).toUpperCase();
      els.inviteCodeText.textContent = code || '----';
    }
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
      renderOnlineFoodies();
    });

    window.SupabaseLive.onPresenceChange((users, myId) => {
      hubState.onlineUsers = users;
      hubState.myClientId = myId || hubState.myClientId;
      if (hubState.mealBuddyClientId) {
        const liveMate = users.find((u) => u.clientId === hubState.mealBuddyClientId);
        if (liveMate) hubState.mealBuddySnapshot = liveMate;
      }
      updateConnectionBadge();
      renderOnlineFoodies();
    });

    window.SupabaseLive.onLiveEvent((ev) => {
      if (!hubState.liveEvents.some((item) => item.id === ev.id)) {
        hubState.liveEvents.unshift(ev);
        hubState.liveEvents = hubState.liveEvents.slice(0, 20);
        renderBuzzList();
      }
    });

    if (window.SupabaseLive.onStatsChange) {
      let statsTimer = null;
      window.SupabaseLive.onStatsChange(() => {
        clearTimeout(statsTimer);
        statsTimer = setTimeout(refreshTopDishes, 1500);
      });
    }

    try {
      const data = await window.SupabaseLive.bootstrap();
      if (data && data.online) {
        hubState.cloudOnline = true;
        hubState.myClientId = data.clientId;
        hubState.profile = data.profile || hubState.profile;
        hubState.favorites = Array.isArray(data.favorites) ? data.favorites : [];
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
      if (window.SupabaseLive) window.SupabaseLive.updatePresenceActivity({ statusText: '正在首页挑吃的' });
    } else if (modId === 'eat') {
      if (window.EatFeed && window.EatFeed.ensureLoaded) window.EatFeed.ensureLoaded();
    } else if (modId === 'profile') {
      renderProfileAndFavorites();
      if (window.SupabaseLive) window.SupabaseLive.updatePresenceActivity({ statusText: '正在整理想吃清单' });
    }

    if (window.WeatherFX && window.WeatherFX.notifyLayoutShift) window.WeatherFX.notifyLayoutShift();
  }

  function openEatPage(page) {
    if (window.EatModule && window.EatModule.openSubPage) window.EatModule.openSubPage(page);
    switchModule('eat');
  }

  function jumpToDishInFeed(dishId) {
    if (!dishId) return;
    openEatPage('feed');
    if (window.EatFeed && window.EatFeed.openSpecificDish) window.EatFeed.openSpecificDish(dishId);
  }

  // =====================================================
  // 顶部 HUD + 右栏筛选胶囊同步
  // =====================================================
  const SHORT_SCENARIO_MAP = {
    'after-school': '下班后',
    'quick-lunch': '快手午饭',
    'late-night': '深夜',
    'rainy-day': '微凉天',
    'light-healthy': '清爽轻食',
    'weekend-hangout': '周末慢吃',
    'treat-yourself': '吃顿好的',
    'budget-smart': '省钱踏实'
  };

  function syncContextPill() {
    const ctx = getCtx();
    const shortSc = SHORT_SCENARIO_MAP[ctx.scenarioId] || ctx.scenarioLabel;
    const sceneText = `${ctx.diners}人 · ${shortSc}`;
    if (els.hudDinersSceneText) els.hudDinersSceneText.textContent = sceneText;
    if (els.filterScenePill) els.filterScenePill.textContent = sceneText;
    if (els.popDinersNum) els.popDinersNum.textContent = `${ctx.diners} 人`;
    if (els.railDinersNum) els.railDinersNum.textContent = `${ctx.diners} 人`;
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
      els.filterCuisinePill.textContent = on === cats.length ? '全菜系' : `${on}/${cats.length} 类`;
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
        if (!ok) toast('至少留一个菜系吧～');
      });
      els.railCuisineChips.appendChild(chip);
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
    if (!els.railAllergenChips) return;
    els.railAllergenChips.innerHTML = '';
    opts.forEach((o) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `soft-chip avoid${picked.has(o.id) ? ' is-on' : ''}`;
      chip.textContent = `${o.icon} ${o.label}`;
      chip.addEventListener('click', () => toggleAllergenFromRail(o.id));
      els.railAllergenChips.appendChild(chip);
    });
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
        const saved = await window.SupabaseLive.updateProfile(hubState.profile);
        hubState.profile = saved;
        safeSaveJSON(KEY_CLOUD_PROFILE, saved);
      } catch {
        toast('忌口暂未同步到云端，联网后会再试');
      }
    }, 700);
  }

  function syncTopHudAndProfile() {
    const p = hubState.profile;
    const lv = 1 + Math.floor((hubState.totalInteractions + hubState.favorites.length * 2) / 5);

    if (els.navUserAvatar) els.navUserAvatar.textContent = p.avatar || '🐱';
    if (els.navUserName) els.navUserName.textContent = p.nickname || '食客';
    if (els.navUserLevel) els.navUserLevel.textContent = `Lv.${lv}`;
    if (els.navUserRoleSub) els.navUserRoleSub.textContent = p.role || '';

    const favCnt = hubState.favorites.length;
    [els.hudFavCountText, els.wishCountBadge].forEach((b) => {
      if (!b) return;
      b.textContent = String(favCnt);
      b.classList.toggle('is-zero', favCnt === 0);
    });
    if (els.lobbyFavSummaryText) {
      els.lobbyFavSummaryText.textContent =
        favCnt > 0 ? `已存 ${favCnt} 道，点开随时回看` : '刷到喜欢的点 ❤️ 就会存到这里';
    }
    renderFavDrawer();

    if (window.EatModule && window.EatModule.syncProfileAllergens) {
      window.EatModule.syncProfileAllergens(p.allergens || []);
    }
    syncContextPill();
  }

  // =====================================================
  // 左栏：在线食客（单行紧凑）
  // =====================================================
  function makeIconBtn(label, title, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'row-icon-btn';
    b.textContent = label;
    b.title = title;
    b.setAttribute('aria-label', title);
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      onClick();
    });
    return b;
  }

  function renderOnlineFoodies() {
    if (!els.lobbyFriendsList) return;
    const list = getOnlineList();
    els.lobbyFriendsList.innerHTML = '';

    if (list.length === 0) {
      const sk = document.createElement('div');
      sk.className = 'online-row skeleton';
      sk.textContent = '正在连接…';
      els.lobbyFriendsList.appendChild(sk);
      return;
    }

    list.slice(0, 8).forEach((u) => {
      const isMate = Boolean(hubState.mealBuddyClientId && hubState.mealBuddyClientId === u.clientId);
      const row = document.createElement('div');
      row.className = `online-row${u.isSelf ? ' is-self' : ''}${isMate ? ' is-mate' : ''}`;

      const av = document.createElement('span');
      av.className = 'online-avatar';
      av.textContent = u.avatar || '🐱';
      const dot = document.createElement('span');
      dot.className = `online-dot${u.activeDishId ? ' eating' : ''}`;
      av.appendChild(dot);

      const text = document.createElement('div');
      text.className = 'online-text';
      const nameLine = document.createElement('div');
      nameLine.className = 'online-name-line';
      const name = document.createElement('span');
      name.className = 'online-name';
      name.textContent = u.nickname || '食客';
      name.title = u.nickname || '';
      nameLine.appendChild(name);
      if (u.isSelf) {
        const me = document.createElement('span');
        me.className = 'me-tag';
        me.textContent = '我';
        nameLine.appendChild(me);
      }
      const status = document.createElement('span');
      status.className = 'online-status';
      status.textContent = u.activeDishName ? `在看 ${u.activeDishName}` : (u.statusText || '在线');
      text.appendChild(nameLine);
      text.appendChild(status);

      const acts = document.createElement('div');
      acts.className = 'online-actions';
      if (u.isSelf) {
        acts.appendChild(makeIconBtn('✎', '改名 / 换头像', () => switchModule('profile')));
      } else {
        if (u.activeDishId) {
          acts.appendChild(makeIconBtn('🍜', `看看 TA 在看的「${u.activeDishName || '这道菜'}」`, () => jumpToDishInFeed(u.activeDishId)));
        }
        acts.appendChild(
          makeIconBtn(isMate ? '✓' : '🤝', isMate ? '取消搭伙' : `和 ${u.nickname} 搭伙选双人餐`, () => toggleMealBuddy(u))
        );
      }

      row.appendChild(av);
      row.appendChild(text);
      row.appendChild(acts);
      els.lobbyFriendsList.appendChild(row);
    });

    if (list.length > 8) {
      const more = document.createElement('div');
      more.className = 'online-more';
      more.textContent = `还有 ${list.length - 8} 位在线`;
      els.lobbyFriendsList.appendChild(more);
    }
  }

  function toggleMealBuddy(u) {
    if (hubState.mealBuddyClientId === u.clientId) {
      hubState.mealBuddyClientId = '';
      hubState.mealBuddySnapshot = null;
      if (window.EatModule && window.EatModule.setDinersCount) window.EatModule.setDinersCount(1);
      toast('已切回一个人吃');
    } else {
      hubState.mealBuddyClientId = u.clientId;
      hubState.mealBuddySnapshot = u;
      if (window.EatModule && window.EatModule.setDinersCount) window.EatModule.setDinersCount(2);
      toast(`已和「${u.nickname}」搭伙，帮你们挑双人餐`);
    }
    renderLobbyState();
  }

  // 左栏下半：大家都在吃（真实动态 → 真实热门 → 小编推荐兜底，最多 3 条）
  function renderBuzzList() {
    if (!els.lobbyBuzzList) return;
    const items = [];
    const usedDish = new Set();

    hubState.liveEvents.forEach((ev) => {
      if (items.length >= 3 || !ev.dish_id || usedDish.has(ev.dish_id)) return;
      usedDish.add(ev.dish_id);
      const verb = ev.event_type === 'comment' ? '评价了' : ev.event_type === 'copy' ? '去点了' : '想吃';
      items.push({
        dishId: ev.dish_id,
        title: ev.dish_name || dishShortName(ev.dish_id),
        line: `${ev.actor_name || '食客'} ${verb} · ${formatRelativeTime(ev.created_at)}`,
        kind: 'real'
      });
    });

    hubState.topDishes.forEach((t) => {
      if (items.length >= 3 || usedDish.has(t.dishId) || !DISH_INDEX.has(t.dishId)) return;
      usedDish.add(t.dishId);
      items.push({
        dishId: t.dishId,
        title: dishShortName(t.dishId),
        line: `${t.likesCount} 人想吃${t.commentsCount ? ` · ${t.commentsCount} 条食评` : ''}`,
        kind: 'real'
      });
    });

    const hasReal = items.length > 0;
    const picks = EDITOR_PICKS_BY_SLOT[getTimeSlot()] || [];
    picks.forEach((id) => {
      if (items.length >= 3 || usedDish.has(id) || !DISH_INDEX.has(id)) return;
      usedDish.add(id);
      const { dish } = DISH_INDEX.get(id);
      const flav = (dish.tags && dish.tags[0]) ? `${dish.tags[0]} · ` : '';
      items.push({
        dishId: id,
        title: dish.shortName || dish.name,
        line: `${flav}${dish.pairing || dish.subtitle}`,
        kind: 'pick'
      });
    });

    if (els.lobbyBuzzLabel) els.lobbyBuzzLabel.textContent = hasReal ? '大家都在吃' : '近期热门食评 · 大家都在吃';

    els.lobbyBuzzList.innerHTML = '';
    items.forEach((it) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `buzz-card ${it.kind}`;
      card.title = `看看「${it.title}」`;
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
      card.addEventListener('click', () => jumpToDishInFeed(it.dishId));
      els.lobbyBuzzList.appendChild(card);
    });
  }

  // =====================================================
  // 中间：今日推荐卡片叠层
  // =====================================================
  let lastDeckKey = '';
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

    const key = `${ctx.diners}|${ctx.scenarioId}|${Array.from(enabled).join(',')}|${(ctx.vibes.allergens || []).join(',')}`;
    if (!force && key === lastDeckKey && hubState.previewDeck.length > 0) return;
    lastDeckKey = key;

    const pool = [];
    data.categories.forEach((cat) => {
      if (!enabled.has(cat.id)) return;
      if (cat.minDiners && ctx.diners < cat.minDiners) return;
      if (cat.maxDiners && ctx.diners > cat.maxDiners) return;
      (cat.dishes || []).forEach((d) => {
        if (Array.isArray(d.scenarios) && !d.scenarios.includes(ctx.scenarioId)) return;
        const full = `${d.name} ${d.shortName || ''} ${d.subtitle || ''}`;
        if (rx.some((r) => r.test(full))) return;
        pool.push({ dish: d, cat });
      });
    });

    // 打乱并尽量让相邻卡片来自不同菜系
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const deck = [];
    const rest = pool.slice();
    while (rest.length && deck.length < 12) {
      const lastCat = deck.length ? deck[deck.length - 1].cat.id : '';
      const idx = rest.findIndex((x) => x.cat.id !== lastCat);
      deck.push(rest.splice(idx >= 0 ? idx : 0, 1)[0]);
    }

    hubState.previewDeck = deck;
    hubState.previewIndex = 0;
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
      els.previewFrontName.textContent = '换个条件试试';
      els.previewFrontTags.textContent = '当前筛选下暂时没有合适的菜';
      return;
    }
    const d = front.dish;
    els.previewFrontImg.src = dishImage(d.id);
    els.previewFrontImg.alt = d.name;
    els.previewFrontName.textContent = d.name;
    const tagList = (d.tags && d.tags.length > 0) ? d.tags.slice(0, 2).join(' · ') : front.cat.name;
    els.previewFrontTags.textContent = `${tagList} · ${d.prepTime || '10分钟'}出餐`;
    const liked = hubState.favorites.some((f) => f.id === d.id);
    els.previewRibbon.textContent = liked ? '❤️ 已在想吃清单' : `${front.cat.name} · 今日推荐`;
    els.previewRibbon.classList.toggle('is-liked', liked);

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
    }, 300);
  }

  async function previewWant() {
    const cur = deckAt(0);
    if (!cur) return;
    const d = cur.dish;
    const already = hubState.favorites.some((f) => f.id === d.id);
    advancePreview('right');
    if (already) {
      toast(`「${d.shortName || d.name}」已经在想吃清单里啦`);
      return;
    }
    if (!window.SupabaseLive) return;
    try {
      const res = await window.SupabaseLive.sendInteraction({
        dishId: d.id,
        action: 'like',
        sessionId: 'lobby_preview'
      });
      if (Array.isArray(res.favorites)) {
        hubState.favorites = res.favorites;
        safeSaveJSON(KEY_CLOUD_FAVS, res.favorites);
      }
      if (typeof res.totalInteractions === 'number') hubState.totalInteractions = res.totalInteractions;
      syncTopHudAndProfile();
      toast(`已把「${d.shortName || d.name}」加进想吃清单`);
    } catch {
      toast('网络开小差了，稍后再试');
    }
  }

  function previewSkip() {
    const cur = deckAt(0);
    advancePreview('left');
    if (cur && window.SupabaseLive) {
      window.SupabaseLive.sendInteraction({ dishId: cur.dish.id, action: 'reroll', sessionId: 'lobby_preview' }).catch(() => {});
    }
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
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) {
        if (dx > 0) previewWant();
        else previewSkip();
      } else if (!moved && e.type === 'pointerup') {
        const cur = deckAt(0);
        if (cur) jumpToDishInFeed(cur.dish.id);
      }
    };
    card.addEventListener('pointerup', end);
    card.addEventListener('pointerleave', (e) => {
      if (tracking) {
        tracking = false;
        card.classList.remove('lean-right', 'lean-left');
        const dx = e.clientX - startX;
        if (Math.abs(dx) > 60) (dx > 0 ? previewWant : previewSkip)();
      }
    });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        previewWant();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        previewSkip();
      } else if (e.key === 'Enter') {
        const cur = deckAt(0);
        if (cur) jumpToDishInFeed(cur.dish.id);
      }
    });
    els.previewSkipBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      previewSkip();
    });
    els.previewWantBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      previewWant();
    });
  }

  // =====================================================
  // 首页文案
  // =====================================================
  function renderLobbyState() {
    renderOnlineFoodies();
    renderBuzzList();
    const nick = hubState.profile.nickname || '朋友';
    const slot = getTimeSlot();
    const copy = {
      morning: ['元气早餐 · 先吃口热乎的', `早安，${nick}？来口热乎早饭唤醒胃口吧`],
      lunch: ['午饭黄金档 · 吃饱下午不犯困', `午饭时间到，${nick}？挑顿顺口又管饱的好菜吧`],
      afternoon: ['午后解馋 · 来点小确幸', `下午嘴馋了，${nick}？刷碗热乎小吃垫垫吧`],
      dinner: ['晚饭回血 · 犒劳忙碌一天', `忙了一天，${nick}？晚饭吃顿热乎好的吧`],
      night: ['深夜食堂 · 热乎的最治愈', `夜深饿了，${nick}？刷一碗热乎夜宵吧`]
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
        els.activeDeskMateText.textContent = `${mate.avatar} 正和 ${mate.nickname} 搭伙挑双人餐`;
      } else {
        els.activeDeskMatePill.classList.add('hidden');
      }
    }

    rebuildPreviewDeck(false);
  }

  // =====================================================
  // 弹层：场景选择器 / 邀请 / 右栏折叠面板 / 想吃清单抽屉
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
      empty.innerHTML = '<span class="fav-empty-icon">🍽️</span><span>还没有想吃的菜</span><span class="fav-empty-sub">在首页卡片上右滑，或刷美食时点 ❤️，就会存到这里</span>';
      els.favDrawerList.appendChild(empty);
      return;
    }
    favs.forEach((dish) => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'fav-row';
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
      s.textContent = `${dish.categoryName || ''}${dish.prepTime ? ` · ${dish.prepTime}` : ''}`;
      txt.appendChild(n);
      txt.appendChild(s);
      const go = document.createElement('span');
      go.className = 'fav-row-go';
      go.textContent = '›';
      row.appendChild(img);
      row.appendChild(txt);
      row.appendChild(go);
      row.addEventListener('click', () => {
        closeFavDrawer();
        jumpToDishInFeed(dish.id);
      });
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
  // 食客档案与想吃清单页
  // =====================================================
  function renderProfileAndFavorites() {
    const p = hubState.profile;
    els.profileCardAvatar.textContent = p.avatar || '🐱';
    els.profileCardName.textContent = p.nickname || '在线食客';
    els.profileCardRole.textContent = p.role || '在线觅食中';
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
      empty.textContent = '还没有收藏菜品哦，去「🔥 刷美食」点红心 ❤️ 就会存到这里！';
      els.profileFavoritesList.appendChild(empty);
    } else {
      hubState.favorites.slice(0, 24).forEach((dish) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'fav-dish-chip';
        chip.title = `点击打开「${dish.name}」`;
        const img = document.createElement('img');
        img.src = dish.image || dishImage(dish.id);
        img.alt = '';
        img.className = 'fav-dish-thumb';
        const span = document.createElement('span');
        span.className = 'fav-dish-label';
        span.textContent = dish.shortName || dish.name;
        chip.appendChild(img);
        chip.appendChild(span);
        chip.addEventListener('click', () => jumpToDishInFeed(dish.id));
        els.profileFavoritesList.appendChild(chip);
      });
    }

    els.profInputNickname.value = p.nickname || '';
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
      clientId: hubState.myClientId,
      profile: hubState.profile,
      favorites: hubState.favorites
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
          if (window.SupabaseLive) {
            hubState.profile = await window.SupabaseLive.updateProfile(parsed.profile);
          } else {
            hubState.profile = parsed.profile;
          }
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

    // 顶部场景选择器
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

    // 邀搭子
    els.toggleAddFriendBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = els.invitePopover.classList.contains('hidden');
      closeAllPopovers();
      if (els.inviteLinkText) els.inviteLinkText.textContent = getShareUrl();
      setPopover(els.toggleAddFriendBtn, els.invitePopover, open);
    });
    els.copyInviteLinkBtn.addEventListener('click', () => copyText(getShareUrl(), '链接已复制，发给朋友就能一起挑'));
    els.copyInviteCodeBtn.addEventListener('click', () => {
      const code = els.inviteCodeText.textContent;
      copyText(`我在「今天吃什么」的食客码：${code}  ${getShareUrl()}`, '食客码已复制');
    });

    [els.scenePopover, els.invitePopover].forEach((p) => p.addEventListener('click', (e) => e.stopPropagation()));
    document.addEventListener('click', closeAllPopovers);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllPopovers();
        closeFavDrawer();
      }
    });

    // 中央双主按钮
    els.heroCoreFeedBtn.addEventListener('click', () => openEatPage('feed'));
    els.heroCoreDrawBtn.addEventListener('click', () => openEatPage('oracle'));

    // 右栏折叠筛选
    els.exploreSceneBtn.addEventListener('click', () => toggleFilterPanel('scene'));
    els.exploreAtlasBtn.addEventListener('click', () => toggleFilterPanel('cuisine'));
    els.exploreProfileBtn.addEventListener('click', () => toggleFilterPanel('taste'));
    els.cuisineSelectAllBtn.addEventListener('click', () => {
      if (window.EatModule && window.EatModule.enableAllCategories) window.EatModule.enableAllCategories();
    });
    els.cuisineOpenAtlasBtn.addEventListener('click', () => openEatPage('atlas'));
    els.tasteOpenProfileBtn.addEventListener('click', () => switchModule('profile'));

    if (els.profileGoFeedBtn) els.profileGoFeedBtn.addEventListener('click', () => openEatPage('feed'));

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
      const nextProfile = {
        avatar: draftSelectedAvatar,
        nickname: els.profInputNickname.value.trim().slice(0, 18) || '食客',
        role: els.profInputRole.value.trim().slice(0, 16) || '在线觅食中',
        bio: els.profInputBio.value.trim().slice(0, 60),
        favFood: els.profInputFavFood.value.trim().slice(0, 28),
        allergens: Array.from(draftSelectedAllergens)
      };
      try {
        hubState.profile = window.SupabaseLive ? await window.SupabaseLive.updateProfile(nextProfile) : nextProfile;
        safeSaveJSON(KEY_CLOUD_PROFILE, hubState.profile);
        syncTopHudAndProfile();
        renderLobbyState();
        renderProfileAndFavorites();
        if (window.EatFeed && window.EatFeed.onContextChanged) window.EatFeed.onContextChanged();
        toast(`已保存「${hubState.profile.nickname}」的口味档案`);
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

    // 跨时段自动刷新文案（例如 20:59 → 21:00 进入深夜食堂）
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
