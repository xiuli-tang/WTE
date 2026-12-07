(() => {
  'use strict';

  // 彻底清理旧版任何本地演示缓存，确保 100% 来自 Supabase 云端真数据
  try {
    localStorage.removeItem('wteFoodieV1.buddies');
    localStorage.removeItem('wteFoodieV1.favorites');
    localStorage.removeItem('wteFoodieV1.profile');
  } catch {
    // ignore
  }

  const KEY_CLOUD_PROFILE = 'wteCloud.v1.profile';
  const KEY_CLOUD_FAVS = 'wteCloud.v1.favorites';
  const MAX_BYTES = 32768;

  const AVATAR_OPTIONS = ['🐱', '🦊', '🐶', '🐰', '🐼', '🦉', '🐻', '🐨', '🦦', '🐿️', '🍜', '🥟'];

  const INITIAL_PROFILE = {
    avatar: '🐱',
    nickname: '在线食客',
    role: '在线觅食中',
    bio: '',
    favFood: '',
    allergens: []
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

  const hubState = {
    activeModule: 'lobby', // 'lobby' | 'eat' | 'profile'
    cloudOnline: false,
    realtimeConnected: false,
    myClientId: '',
    profile: safeLoadJSON(KEY_CLOUD_PROFILE, null) || { ...INITIAL_PROFILE },
    onlineUsers: [],
    liveEvents: [],
    favorites: safeLoadJSON(KEY_CLOUD_FAVS, null) || [],
    totalInteractions: 0,
    myCommentsCount: 0,
    mealBuddyClientId: '',
    mealBuddySnapshot: null
  };

  const els = {
    brandHomeBtn: document.getElementById('brandHomeBtn'),
    backToLobbyBtn: document.getElementById('backToLobbyBtn'),
    backendStatusPill: document.getElementById('backendStatusPill'),
    backendStatusText: document.getElementById('backendStatusText'),
    hudFavoritesBtn: document.getElementById('hudFavoritesBtn'),
    hudFavCountText: document.getElementById('hudFavCountText'),
    hudSceneQuickBtn: document.getElementById('hudSceneQuickBtn'),
    hudDinersSceneText: document.getElementById('hudDinersSceneText'),
    navProfileChipBtn: document.getElementById('navProfileChipBtn'),
    navUserAvatar: document.getElementById('navUserAvatar'),
    navUserName: document.getElementById('navUserName'),
    navUserLevel: document.getElementById('navUserLevel'),
    navUserRoleSub: document.getElementById('navUserRoleSub'),

    modulePanes: {
      lobby: document.getElementById('module-lobby'),
      eat: document.getElementById('module-eat'),
      profile: document.getElementById('module-profile')
    },

    // 大厅左侧：真人实时在线 + 真实社区动态
    friendsOnlineBadge: document.getElementById('friendsOnlineBadge'),
    toggleAddFriendBtn: document.getElementById('toggleAddFriendBtn'),
    lobbyFriendsList: document.getElementById('lobbyFriendsList'),
    companionStatusFooter: document.getElementById('companionStatusFooter'),
    lobbySeasonTag: document.getElementById('lobbySeasonTag'),
    lobbyHeroTitle: document.getElementById('lobbyHeroTitle'),
    lobbyHeroSubtitle: document.getElementById('lobbyHeroSubtitle'),
    activeDeskMatePill: document.getElementById('activeDeskMatePill'),
    activeDeskMateText: document.getElementById('activeDeskMateText'),
    clearDeskMateBtn: document.getElementById('clearDeskMateBtn'),
    heroCoreFeedBtn: document.getElementById('heroCoreFeedBtn'),
    heroCoreDrawBtn: document.getElementById('heroCoreDrawBtn'),
    exploreFavsBtn: document.getElementById('exploreFavsBtn'),
    lobbyFavSummaryText: document.getElementById('lobbyFavSummaryText'),
    exploreSceneBtn: document.getElementById('exploreSceneBtn'),
    exploreAtlasBtn: document.getElementById('exploreAtlasBtn'),
    exploreProfileBtn: document.getElementById('exploreProfileBtn'),

    // 食客档案与想吃清单
    profileGoFeedBtn: document.getElementById('profileGoFeedBtn'),
    profileCardAvatar: document.getElementById('profileCardAvatar'),
    profileCardName: document.getElementById('profileCardName'),
    profileCardRole: document.getElementById('profileCardRole'),
    profileCardBio: document.getElementById('profileCardBio'),
    profLikedCountText: document.getElementById('profLikedCountText'),
    profInteractionsText: document.getElementById('profInteractionsText'),
    profCommentsCountText: document.getElementById('profCommentsCountText'),
    profAllergensCountText: document.getElementById('profAllergensCountText'),
    profileFavoritesList: document.getElementById('profileFavoritesList'),
    exportProfileJsonBtn: document.getElementById('exportProfileJsonBtn'),
    importProfileJsonInput: document.getElementById('importProfileJsonInput'),
    profileEditForm: document.getElementById('profileEditForm'),
    avatarPickerContainer: document.getElementById('avatarPickerContainer'),
    profInputNickname: document.getElementById('profInputNickname'),
    profInputRole: document.getElementById('profInputRole'),
    profInputBio: document.getElementById('profInputBio'),
    profInputFavFood: document.getElementById('profInputFavFood'),
    profileAllergensGrid: document.getElementById('profileAllergensGrid')
  };

  function toast(msg) {
    if (window.EatModule && window.EatModule.showToast) {
      window.EatModule.showToast(msg);
    }
  }

  function updateConnectionBadge() {
    if (!els.backendStatusPill || !els.backendStatusText) return;
    const onlineCnt = Math.max(hubState.cloudOnline ? 1 : 0, hubState.onlineUsers.length);
    if (hubState.realtimeConnected) {
      els.backendStatusPill.classList.remove('offline');
      els.backendStatusText.textContent = `云端实时在线 · ${onlineCnt} 人`;
    } else if (hubState.cloudOnline) {
      els.backendStatusPill.classList.remove('offline');
      els.backendStatusText.textContent = 'Supabase 云端已连';
    } else {
      els.backendStatusPill.classList.add('offline');
      els.backendStatusText.textContent = '正在连接云端…';
    }
  }

  async function bootstrapFromSupabase() {
    if (!window.SupabaseLive) return;

    window.SupabaseLive.onConnectionChange((snap) => {
      hubState.cloudOnline = snap.cloudOnline;
      hubState.realtimeConnected = snap.realtimeConnected;
      hubState.myClientId = snap.clientId || hubState.myClientId;
      updateConnectionBadge();
      renderOnlineFoodiesAndEvents();
    });

    window.SupabaseLive.onPresenceChange((users, myId) => {
      hubState.onlineUsers = users;
      hubState.myClientId = myId || hubState.myClientId;
      if (hubState.mealBuddyClientId) {
        const liveMate = users.find((u) => u.clientId === hubState.mealBuddyClientId);
        if (liveMate) hubState.mealBuddySnapshot = liveMate;
      }
      updateConnectionBadge();
      renderOnlineFoodiesAndEvents();
    });

    window.SupabaseLive.onLiveEvent((ev) => {
      const exists = hubState.liveEvents.some((item) => item.id === ev.id);
      if (!exists) {
        hubState.liveEvents.unshift(ev);
        hubState.liveEvents = hubState.liveEvents.slice(0, 20);
        renderOnlineFoodiesAndEvents();
      }
    });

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
  }

  function switchModule(modId) {
    if (!els.modulePanes[modId]) return;
    hubState.activeModule = modId;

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

    if (els.backToLobbyBtn) {
      els.backToLobbyBtn.classList.toggle('hidden', modId === 'lobby');
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (modId === 'lobby') {
      renderLobbyState();
      if (window.SupabaseLive) {
        window.SupabaseLive.updatePresenceActivity({
          statusText: '正在主页看今天吃啥'
        });
      }
    } else if (modId === 'eat') {
      if (window.EatFeed && window.EatFeed.ensureLoaded) {
        window.EatFeed.ensureLoaded();
      }
    } else if (modId === 'profile') {
      renderProfileAndFavorites();
      if (window.SupabaseLive) {
        window.SupabaseLive.updatePresenceActivity({
          statusText: '正在整理想吃清单与忌口'
        });
      }
    }

    if (window.WeatherFX && window.WeatherFX.notifyLayoutShift) {
      window.WeatherFX.notifyLayoutShift();
    }
  }

  function syncContextPill() {
    if (!els.hudDinersSceneText || !window.EatModule || !window.EatModule.getContextSnapshot) return;
    const ctx = window.EatModule.getContextSnapshot();
    els.hudDinersSceneText.textContent = `${ctx.diners}人 · ${ctx.scenarioLabel}`;
  }

  function syncTopHudAndProfile() {
    const p = hubState.profile;
    const lv = 1 + Math.floor((hubState.totalInteractions + hubState.favorites.length * 2) / 5);

    if (els.navUserAvatar) els.navUserAvatar.textContent = p.avatar || '🐱';
    if (els.navUserName) els.navUserName.textContent = p.nickname || '食客';
    if (els.navUserLevel) els.navUserLevel.textContent = `Lv.${lv}`;
    if (els.navUserRoleSub) els.navUserRoleSub.textContent = p.role || '在线觅食中';

    const favCnt = hubState.favorites.length;
    if (els.hudFavCountText) els.hudFavCountText.textContent = `想吃 ${favCnt}`;
    if (els.lobbyFavSummaryText) {
      els.lobbyFavSummaryText.textContent =
        favCnt > 0
          ? `已云端收藏 ${favCnt} 道心动美食（点此查看或直跳搜外卖）`
          : '刷美食时点 ❤️ 喜欢会实时同步到云端收藏夹';
    }

    syncContextPill();

    if (window.EatModule && window.EatModule.syncProfileAllergens) {
      window.EatModule.syncProfileAllergens(p.allergens || []);
    }
  }

  function jumpToDishInFeed(dishId, dishName) {
    if (!dishId) return;
    if (dishName) toast(`正在打开「${dishName}」的云端实况卡…`);
    if (window.EatModule && window.EatModule.openSubPage) {
      window.EatModule.openSubPage('feed');
    }
    switchModule('eat');
    if (window.EatFeed && window.EatFeed.openSpecificDish) {
      window.EatFeed.openSpecificDish(dishId);
    }
  }

  // =====================================================
  // 主页左栏：100% 真人 WebSocket 实时在线 + 云端真实食客动态（零假人）
  // =====================================================
  function renderOnlineFoodiesAndEvents() {
    if (!els.lobbyFriendsList) return;

    const onlineList = hubState.onlineUsers.length > 0
      ? hubState.onlineUsers
      : (hubState.cloudOnline
          ? [{
              clientId: hubState.myClientId || 'self',
              isSelf: true,
              nickname: hubState.profile.nickname || '在线食客',
              avatar: hubState.profile.avatar || '🐱',
              role: hubState.profile.role || '在线觅食中',
              statusText: '正在主页看今天吃啥',
              activeDishId: '',
              activeDishName: ''
            }]
          : []);

    if (els.friendsOnlineBadge) {
      els.friendsOnlineBadge.textContent = hubState.cloudOnline
        ? `${onlineList.length} 人在线`
        : '连接中';
    }

    els.lobbyFriendsList.innerHTML = '';

    // 1. 当前真正在线连接的真人食客列表 (Supabase Realtime Presence)
    onlineList.forEach((u) => {
      const isMate = Boolean(hubState.mealBuddyClientId && hubState.mealBuddyClientId === u.clientId);
      const card = document.createElement('div');
      card.className = `friend-card${isMate ? ' is-deskmate' : ''}`;

      const left = document.createElement('div');
      left.className = 'friend-left';

      const avBox = document.createElement('div');
      avBox.className = 'friend-avatar-box';
      avBox.textContent = u.avatar || '🐱';
      const dot = document.createElement('span');
      dot.className = `friend-dot ${u.activeDishId ? 'eating' : 'online'}`;
      avBox.appendChild(dot);

      const txt = document.createElement('div');
      txt.className = 'friend-text';

      const nameRow = document.createElement('div');
      nameRow.className = 'friend-name-row';
      const nameSpan = document.createElement('span');
      nameSpan.className = 'friend-name';
      nameSpan.textContent = u.isSelf ? `${u.nickname} (我)` : u.nickname;
      const tagSpan = document.createElement('span');
      tagSpan.className = 'friend-tier';
      tagSpan.textContent = u.isSelf ? '当前在线' : (u.role || '实时在线');
      nameRow.appendChild(nameSpan);
      nameRow.appendChild(tagSpan);

      const actSpan = document.createElement('span');
      actSpan.className = 'friend-activity';
      actSpan.textContent = u.statusText || '正在在线选餐';

      txt.appendChild(nameRow);
      txt.appendChild(actSpan);
      left.appendChild(avBox);
      left.appendChild(txt);
      card.appendChild(left);

      const actions = document.createElement('div');
      actions.className = 'friend-actions';

      if (u.activeDishId) {
        const sameBtn = document.createElement('button');
        sameBtn.type = 'button';
        sameBtn.className = 'friend-act-btn';
        sameBtn.textContent = '同款';
        sameBtn.title = `查看「${u.activeDishName || '这道菜'}」`;
        sameBtn.addEventListener('click', () => {
          jumpToDishInFeed(u.activeDishId, u.activeDishName);
        });
        actions.appendChild(sameBtn);
      }

      if (u.isSelf) {
        const editMeBtn = document.createElement('button');
        editMeBtn.type = 'button';
        editMeBtn.className = 'friend-act-btn';
        editMeBtn.textContent = '改名';
        editMeBtn.title = '修改我的在线昵称、头像与常驻忌口';
        editMeBtn.addEventListener('click', () => switchModule('profile'));
        actions.appendChild(editMeBtn);
      } else {
        const joinBtn = document.createElement('button');
        joinBtn.type = 'button';
        joinBtn.className = 'friend-act-btn';
        joinBtn.textContent = isMate ? '搭伙中' : '搭伙';
        joinBtn.title = isMate ? '取消双人选餐' : `和在线食客 ${u.nickname} 一起挑双人餐`;
        joinBtn.addEventListener('click', () => {
          if (hubState.mealBuddyClientId === u.clientId) {
            hubState.mealBuddyClientId = '';
            hubState.mealBuddySnapshot = null;
            if (window.EatModule && window.EatModule.setDinersCount) {
              window.EatModule.setDinersCount(1);
            }
            toast('已切回 1 人独享选餐模式');
          } else {
            hubState.mealBuddyClientId = u.clientId;
            hubState.mealBuddySnapshot = u;
            if (window.EatModule && window.EatModule.setDinersCount) {
              window.EatModule.setDinersCount(2);
            }
            toast(`已与在线食客「${u.nickname}」搭伙，自动切为 2 人用餐推荐！`);
          }
          renderLobbyState();
          syncContextPill();
        });
        actions.appendChild(joinBtn);
      }

      card.appendChild(actions);
      els.lobbyFriendsList.appendChild(card);
    });

    // 2. 云端数据库真实历史互动流 (public.live_events)
    if (hubState.liveEvents.length > 0) {
      const divider = document.createElement('div');
      divider.className = 'quiet-note';
      divider.textContent = '—— 最新真实食客互动 ——';
      els.lobbyFriendsList.appendChild(divider);

      hubState.liveEvents.slice(0, 10).forEach((ev) => {
        const card = document.createElement('div');
        card.className = 'friend-card';

        const left = document.createElement('div');
        left.className = 'friend-left';

        const avBox = document.createElement('div');
        avBox.className = 'friend-avatar-box';
        avBox.textContent = ev.actor_avatar || '🐱';

        const txt = document.createElement('div');
        txt.className = 'friend-text';

        const nameRow = document.createElement('div');
        nameRow.className = 'friend-name-row';
        const nameSpan = document.createElement('span');
        nameSpan.className = 'friend-name';
        nameSpan.textContent = ev.actor_name || '食客';
        const timeSpan = document.createElement('span');
        timeSpan.className = 'friend-tier';
        timeSpan.textContent = formatRelativeTime(ev.created_at);
        nameRow.appendChild(nameSpan);
        nameRow.appendChild(timeSpan);

        const actSpan = document.createElement('span');
        actSpan.className = 'friend-activity';
        actSpan.textContent = ev.summary || `互动了「${ev.dish_name || ''}」`;

        txt.appendChild(nameRow);
        txt.appendChild(actSpan);
        left.appendChild(avBox);
        left.appendChild(txt);
        card.appendChild(left);

        if (ev.dish_id) {
          const actions = document.createElement('div');
          actions.className = 'friend-actions';
          const viewBtn = document.createElement('button');
          viewBtn.type = 'button';
          viewBtn.className = 'friend-act-btn';
          viewBtn.textContent = '同款';
          viewBtn.addEventListener('click', () => {
            jumpToDishInFeed(ev.dish_id, ev.dish_name);
          });
          actions.appendChild(viewBtn);
          card.appendChild(actions);
        }

        els.lobbyFriendsList.appendChild(card);
      });
    } else {
      const honestNote = document.createElement('p');
      honestNote.className = 'quiet-note';
      honestNote.textContent =
        onlineList.length <= 1
          ? '当前仅你 1 人在线 · 点右上「邀搭子」把链接发给朋友打开，即可在此实时看到彼此在线选菜！你的真实点赞与食评也会实时广播到这里。'
          : '暂无历史食评动态 · 大家点出的第一个「❤️ 喜欢」或评论会实时广播到这里。';
      els.lobbyFriendsList.appendChild(honestNote);
    }
  }

  function renderLobbyState() {
    renderOnlineFoodiesAndEvents();
    const p = hubState.profile;
    const nick = p.nickname || '朋友';
    const hour = new Date().getHours();

    let mealBanner = '饭点救星 · 30秒决定吃什么';
    let title = `${nick}，这顿想吃点啥？`;
    if (hour >= 5 && hour < 10) {
      mealBanner = '元气早餐时刻 · 唤醒胃口';
      title = `早安 ${nick}，早饭吃点热乎的吧`;
    } else if (hour >= 10 && hour < 14) {
      mealBanner = '午饭黄金档 · 吃饱下午不犯困';
      title = `午饭时间到！${nick} 今天吃点啥？`;
    } else if (hour >= 14 && hour < 17) {
      mealBanner = '下午茶加餐 · 解馋小确幸';
      title = `嘴馋了 ${nick}？刷两张小吃糖水垫垫吧`;
    } else if (hour >= 17 && hour < 21) {
      mealBanner = '晚餐回血时刻 · 犒劳忙碌一天';
      title = `晚饭吃顿好的！${nick} 想刷美食还是盲抽？`;
    } else {
      mealBanner = '深夜食堂营业 · 热汤锅气抚慰肠胃';
      title = `夜深饿了 ${nick}？刷一碗热乎夜宵吧`;
    }

    if (els.lobbySeasonTag) els.lobbySeasonTag.textContent = mealBanner;
    if (els.lobbyHeroTitle) els.lobbyHeroTitle.textContent = title;
    if (els.lobbyHeroSubtitle) {
      const favTip = p.favFood ? `已记住你偏爱「${p.favFood}」 · ` : '';
      els.lobbyHeroSubtitle.textContent = `${favTip}Supabase 云端真数据实时驱动 · 237 道菜品真实零注水，点「换一张」毫秒级感知厌倦并重排`;
    }

    const mate = hubState.mealBuddySnapshot;
    if (els.activeDeskMatePill) {
      if (mate && hubState.mealBuddyClientId) {
        els.activeDeskMatePill.classList.remove('hidden');
        els.activeDeskMateText.textContent = `${mate.avatar} 正和在线食客 ${mate.nickname} 搭伙选菜中（2 人用餐模式）`;
      } else {
        els.activeDeskMatePill.classList.add('hidden');
      }
    }
  }

  // =====================================================
  // 食客档案与「我的想吃清单」收藏夹渲染
  // =====================================================
  function renderProfileAndFavorites() {
    const p = hubState.profile;
    els.profileCardAvatar.textContent = p.avatar || '🐱';
    els.profileCardName.textContent = p.nickname || '在线食客';
    els.profileCardRole.textContent = p.role || '在线觅食中';
    const baseBio = p.bio || '每一条点赞与食评都真实记录在云端。';
    els.profileCardBio.textContent = p.favFood ? `${baseBio}（偏爱：${p.favFood}）` : baseBio;

    els.profLikedCountText.textContent = `${hubState.favorites.length} 道`;
    els.profInteractionsText.textContent = `${hubState.totalInteractions} 次`;
    els.profCommentsCountText.textContent = `${hubState.myCommentsCount} 条`;
    els.profAllergensCountText.textContent = `${(p.allergens || []).length} 项`;

    els.profileFavoritesList.innerHTML = '';
    if (hubState.favorites.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'quiet-note';
      empty.textContent = '还没有收藏菜品哦，去「🔥 刷美食」点红心 ❤️ 就会实时同步到云端清单！';
      els.profileFavoritesList.appendChild(empty);
    } else {
      hubState.favorites.slice(0, 24).forEach((dish) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'fav-dish-chip';
        chip.title = `点击在刷美食中打开「${dish.name}」`;
        const img = document.createElement('img');
        img.src = dish.image || `assets/dishes/${dish.id}.jpg`;
        img.alt = '';
        img.className = 'fav-dish-thumb';
        const span = document.createElement('span');
        span.className = 'fav-dish-label';
        span.textContent = dish.shortName || dish.name;
        chip.appendChild(img);
        chip.appendChild(span);
        chip.addEventListener('click', () => {
          jumpToDishInFeed(dish.id, dish.shortName || dish.name);
        });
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
    toast('云端口味档案已导出');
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
            const saved = await window.SupabaseLive.updateProfile(parsed.profile);
            hubState.profile = saved;
          } else {
            hubState.profile = parsed.profile;
          }
          safeSaveJSON(KEY_CLOUD_PROFILE, hubState.profile);
        }
        syncTopHudAndProfile();
        renderLobbyState();
        renderProfileAndFavorites();
        toast('口味档案已同步至云端！');
      } catch {
        toast('无法解析或同步该 JSON 文件');
      }
    };
    reader.readAsText(file);
  }

  async function copyOnlineInviteLink() {
    const urlToShare =
      window.location.protocol.startsWith('http') && !window.location.hostname.includes('localhost')
        ? window.location.href
        : (window.SupabaseLive && window.SupabaseLive.PUBLIC_SHARE_URL) || 'https://xiuli-tang.github.io/WTE/';
    try {
      await navigator.clipboard.writeText(urlToShare);
      toast('已复制在线链接！发给朋友打开即可在左侧实时看到彼此在线');
    } catch {
      toast(`在线地址：${urlToShare}`);
    }
  }

  function bindEvents() {
    els.brandHomeBtn.addEventListener('click', () => switchModule('lobby'));
    if (els.backToLobbyBtn) {
      els.backToLobbyBtn.addEventListener('click', () => switchModule('lobby'));
    }

    els.navProfileChipBtn.addEventListener('click', () => switchModule('profile'));
    if (els.hudFavoritesBtn) {
      els.hudFavoritesBtn.addEventListener('click', () => switchModule('profile'));
    }
    if (els.hudSceneQuickBtn) {
      els.hudSceneQuickBtn.addEventListener('click', () => {
        if (window.EatModule && window.EatModule.openSubPage) {
          window.EatModule.openSubPage('scene');
        }
        switchModule('eat');
      });
    }

    // 中央双主按键：1) 刷美食  2) 帮我抽一顿
    if (els.heroCoreFeedBtn) {
      els.heroCoreFeedBtn.addEventListener('click', () => {
        if (window.EatModule && window.EatModule.openSubPage) {
          window.EatModule.openSubPage('feed');
        }
        switchModule('eat');
      });
    }
    if (els.heroCoreDrawBtn) {
      els.heroCoreDrawBtn.addEventListener('click', () => {
        if (window.EatModule && window.EatModule.openSubPage) {
          window.EatModule.openSubPage('oracle');
        }
        switchModule('eat');
      });
    }

    // 右侧选餐工具箱四张卡片
    if (els.exploreFavsBtn) {
      els.exploreFavsBtn.addEventListener('click', () => switchModule('profile'));
    }
    if (els.exploreSceneBtn) {
      els.exploreSceneBtn.addEventListener('click', () => {
        if (window.EatModule && window.EatModule.openSubPage) {
          window.EatModule.openSubPage('scene');
        }
        switchModule('eat');
      });
    }
    if (els.exploreAtlasBtn) {
      els.exploreAtlasBtn.addEventListener('click', () => {
        if (window.EatModule && window.EatModule.openSubPage) {
          window.EatModule.openSubPage('atlas');
        }
        switchModule('eat');
      });
    }
    if (els.exploreProfileBtn) {
      els.exploreProfileBtn.addEventListener('click', () => switchModule('profile'));
    }

    if (els.profileGoFeedBtn) {
      els.profileGoFeedBtn.addEventListener('click', () => {
        if (window.EatModule && window.EatModule.openSubPage) {
          window.EatModule.openSubPage('feed');
        }
        switchModule('eat');
      });
    }

    // 左侧邀请真实在线饭搭子（复制线上地址）
    if (els.toggleAddFriendBtn) {
      els.toggleAddFriendBtn.addEventListener('click', copyOnlineInviteLink);
    }

    if (els.clearDeskMateBtn) {
      els.clearDeskMateBtn.addEventListener('click', () => {
        hubState.mealBuddyClientId = '';
        hubState.mealBuddySnapshot = null;
        if (window.EatModule && window.EatModule.setDinersCount) {
          window.EatModule.setDinersCount(1);
        }
        renderLobbyState();
        syncContextPill();
      });
    }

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
        if (window.SupabaseLive) {
          const saved = await window.SupabaseLive.updateProfile(nextProfile);
          hubState.profile = saved;
        } else {
          hubState.profile = nextProfile;
        }
        safeSaveJSON(KEY_CLOUD_PROFILE, hubState.profile);
        syncTopHudAndProfile();
        renderLobbyState();
        renderProfileAndFavorites();
        if (window.EatFeed && window.EatFeed.onContextChanged) {
          window.EatFeed.onContextChanged();
        }
        toast(`已同步「${hubState.profile.nickname}」的云端档案与实时在线名片`);
      } catch {
        toast('云端保存失败，请检查网络连接');
      }
    });

    els.exportProfileJsonBtn.addEventListener('click', exportUserDataJSON);
    els.importProfileJsonInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) importUserDataJSON(file);
      e.target.value = '';
    });
  }

  function init() {
    bindEvents();
    syncTopHudAndProfile();
    renderLobbyState();
    renderProfileAndFavorites();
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
      if (typeof totalInteractions === 'number') {
        hubState.totalInteractions = totalInteractions;
      }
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
