(() => {
  'use strict';

  const KEY_PROFILE = 'wteFoodieV1.profile';
  const KEY_BUDDIES = 'wteFoodieV1.buddies';
  const KEY_FAVS = 'wteFoodieV1.favorites';
  const MAX_BYTES = 32768;

  const AVATAR_OPTIONS = ['🐱', '🦊', '🐶', '🐰', '🐼', '🦉', '🐻', '🐨', '🦦', '🐿️', '🍜', '🥟'];

  const DEFAULT_PROFILE = {
    avatar: '🐱',
    nickname: '小橘',
    role: '资深干饭人',
    bio: '唯美食与热汤不可辜负，绝不随便对付每一顿。',
    favFood: '热汤米线、锅气小炒',
    allergens: []
  };

  const DEFAULT_BUDDIES = [
    {
      id: 'fb-1',
      avatar: '🦊',
      name: '阿树',
      tag: '无辣不欢',
      stateType: 'eating',
      activity: '刚点赞「柳州炸蛋螺蛳粉」',
      recDishId: 'rn-3',
      pokeReply: '阿树：「炸蛋吸满红汤一口爆汁，强烈建议你刷这张试试！」'
    },
    {
      id: 'fb-2',
      avatar: '🐱',
      name: '林小满',
      tag: '热汤控',
      stateType: 'online',
      activity: '正在喝「茶树菇排骨炖盅」',
      recDishId: 'cs-3',
      pokeReply: '林小满：「下雪天喝盅清甜原汤太熨帖了，配荷叶饭绝了～」'
    },
    {
      id: 'fb-3',
      avatar: '🦉',
      name: '陆星河',
      tag: '夜宵猎人',
      stateType: 'eating',
      activity: '刚安利「江西猛火炒米粉」',
      recDishId: 'rn-11',
      pokeReply: '陆星河：「锅气十足！配一盅瓦罐汤直接封神。」'
    },
    {
      id: 'fb-4',
      avatar: '🐰',
      name: '陈知夏',
      tag: '拌饭达人',
      stateType: 'online',
      activity: '刚收藏「浓汤番茄肥牛米线」',
      recDishId: 'rn-1',
      pokeReply: '陈知夏：「酸甜浓郁开胃，加一份响铃卷泡 3 秒捞起最绝！」'
    },
    {
      id: 'fb-5',
      avatar: '🐼',
      name: '周末末',
      tag: '碳水脑袋',
      stateType: 'eating',
      activity: '刚评价「云南菌香过桥米线」',
      recDishId: 'rn-4',
      pokeReply: '周末末：「趁鸡汤滚烫把嫩肉片滑进去，鲜掉眉毛！」'
    },
    {
      id: 'fb-6',
      avatar: '🦦',
      name: '江晚舟',
      tag: '清淡养生',
      stateType: 'idle',
      activity: '刚吃完「潮汕手打牛丸粿条」',
      recDishId: 'rn-17',
      pokeReply: '江晚舟：「手打牛丸超弹牙，蘸点沙茶酱百吃不腻。」'
    }
  ];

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

  const hubState = {
    activeModule: 'lobby', // 'lobby' | 'eat' | 'profile'
    backendOnline: false,
    profile: safeLoadJSON(KEY_PROFILE, null) || { ...DEFAULT_PROFILE },
    buddies: safeLoadJSON(KEY_BUDDIES, null) || DEFAULT_BUDDIES.map((b) => ({ ...b })),
    favorites: safeLoadJSON(KEY_FAVS, null) || [],
    totalInteractions: 0,
    myCommentsCount: 0,
    mealBuddyId: ''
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

    // 大厅
    friendsOnlineBadge: document.getElementById('friendsOnlineBadge'),
    toggleAddFriendBtn: document.getElementById('toggleAddFriendBtn'),
    addFriendForm: document.getElementById('addFriendForm'),
    newFriendNameInput: document.getElementById('newFriendNameInput'),
    newFriendStatusInput: document.getElementById('newFriendStatusInput'),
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

  async function apiFetch(url, options = {}) {
    const resp = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    return resp.json();
  }

  async function bootstrapFromBackend() {
    try {
      const data = await apiFetch('/api/bootstrap', { method: 'GET' });
      if (data && data.backend) {
        hubState.backendOnline = true;
        hubState.profile = data.profile || hubState.profile;
        hubState.buddies = Array.isArray(data.buddies) && data.buddies.length > 0 ? data.buddies : hubState.buddies;
        hubState.favorites = Array.isArray(data.favorites) ? data.favorites : hubState.favorites;
        hubState.totalInteractions = data.totalInteractions || 0;
        hubState.myCommentsCount = data.myCommentsCount || 0;

        safeSaveJSON(KEY_PROFILE, hubState.profile);
        safeSaveJSON(KEY_BUDDIES, hubState.buddies);
        safeSaveJSON(KEY_FAVS, hubState.favorites);
      }
    } catch {
      hubState.backendOnline = false;
    }

    if (els.backendStatusPill && els.backendStatusText) {
      els.backendStatusPill.classList.toggle('offline', !hubState.backendOnline);
      els.backendStatusText.textContent = hubState.backendOnline ? 'SQLite 实时数据' : '本地静态模式';
    }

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
    } else if (modId === 'eat') {
      if (window.EatFeed && window.EatFeed.ensureLoaded) {
        window.EatFeed.ensureLoaded();
      }
    } else if (modId === 'profile') {
      renderProfileAndFavorites();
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

    if (els.navUserAvatar) els.navUserAvatar.textContent = p.avatar;
    if (els.navUserName) els.navUserName.textContent = p.nickname;
    if (els.navUserLevel) els.navUserLevel.textContent = `Lv.${lv}`;
    if (els.navUserRoleSub) els.navUserRoleSub.textContent = p.role;

    const favCnt = hubState.favorites.length;
    if (els.hudFavCountText) els.hudFavCountText.textContent = `想吃 ${favCnt}`;
    if (els.lobbyFavSummaryText) {
      els.lobbyFavSummaryText.textContent =
        favCnt > 0
          ? `已收藏 ${favCnt} 道心动美食（点此查看或直跳搜外卖）`
          : '刷美食时点 ❤️ 喜欢会自动收藏到这里';
    }

    syncContextPill();

    if (window.EatModule && window.EatModule.syncProfileAllergens) {
      window.EatModule.syncProfileAllergens(p.allergens || []);
    }
  }

  // =====================================================
  // 主页大厅：饭搭子食单动态 + 饭点问候
  // =====================================================
  function renderFoodBuddies() {
    if (!els.lobbyFriendsList) return;
    const activeCnt = hubState.buddies.filter((b) => b.stateType !== 'idle').length;
    if (els.friendsOnlineBadge) {
      els.friendsOnlineBadge.textContent = `${activeCnt} 在吃`;
    }

    els.lobbyFriendsList.innerHTML = '';
    hubState.buddies.forEach((b) => {
      const isMate = hubState.mealBuddyId === b.id;
      const card = document.createElement('div');
      card.className = `friend-card${isMate ? ' is-deskmate' : ''}`;

      const left = document.createElement('div');
      left.className = 'friend-left';

      const avBox = document.createElement('div');
      avBox.className = 'friend-avatar-box';
      avBox.textContent = b.avatar;
      const dot = document.createElement('span');
      dot.className = `friend-dot ${b.stateType}`;
      avBox.appendChild(dot);

      const txt = document.createElement('div');
      txt.className = 'friend-text';

      const nameRow = document.createElement('div');
      nameRow.className = 'friend-name-row';
      const nameSpan = document.createElement('span');
      nameSpan.className = 'friend-name';
      nameSpan.textContent = b.name;
      const tagSpan = document.createElement('span');
      tagSpan.className = 'friend-tier';
      tagSpan.textContent = b.tag;
      nameRow.appendChild(nameSpan);
      nameRow.appendChild(tagSpan);

      const actSpan = document.createElement('span');
      actSpan.className = 'friend-activity';
      actSpan.textContent = b.activity;

      txt.appendChild(nameRow);
      txt.appendChild(actSpan);
      left.appendChild(avBox);
      left.appendChild(txt);

      const actions = document.createElement('div');
      actions.className = 'friend-actions';

      const sameDishBtn = document.createElement('button');
      sameDishBtn.type = 'button';
      sameDishBtn.className = 'friend-act-btn';
      sameDishBtn.textContent = '同款';
      sameDishBtn.title = `直接去刷 ${b.name} 安利的这道菜`;
      sameDishBtn.addEventListener('click', () => {
        toast(b.pokeReply);
        if (window.EatModule && window.EatModule.openSubPage) {
          window.EatModule.openSubPage('feed');
        }
        switchModule('eat');
        if (window.EatFeed && window.EatFeed.openSpecificDish && b.recDishId) {
          window.EatFeed.openSpecificDish(b.recDishId);
        }
      });

      const joinMealBtn = document.createElement('button');
      joinMealBtn.type = 'button';
      joinMealBtn.className = 'friend-act-btn';
      joinMealBtn.textContent = isMate ? '搭伙中' : '约饭';
      joinMealBtn.title = isMate ? '取消双人搭伙' : `约 ${b.name} 一起选双人餐`;
      joinMealBtn.addEventListener('click', () => {
        if (hubState.mealBuddyId === b.id) {
          hubState.mealBuddyId = '';
          if (window.EatModule && window.EatModule.setDinersCount) {
            window.EatModule.setDinersCount(1);
          }
          toast('已切回 1 人独享选餐模式');
        } else {
          hubState.mealBuddyId = b.id;
          if (window.EatModule && window.EatModule.setDinersCount) {
            window.EatModule.setDinersCount(2);
          }
          if (els.companionStatusFooter) {
            els.companionStatusFooter.textContent = b.pokeReply;
          }
          toast(`已约「${b.name}」搭伙，自动切为 2 人用餐推荐！`);
        }
        renderLobbyState();
        syncContextPill();
      });

      actions.appendChild(sameDishBtn);
      actions.appendChild(joinMealBtn);
      card.appendChild(left);
      card.appendChild(actions);
      els.lobbyFriendsList.appendChild(card);
    });
  }

  function renderLobbyState() {
    renderFoodBuddies();
    const p = hubState.profile;
    const hour = new Date().getHours();

    let mealBanner = '饭点救星 · 30秒决定吃什么';
    let title = `${p.nickname}，这顿想吃点啥？`;
    if (hour >= 5 && hour < 10) {
      mealBanner = '元气早餐时刻 · 唤醒胃口';
      title = `早安 ${p.nickname}，早饭吃点热乎的吧`;
    } else if (hour >= 10 && hour < 14) {
      mealBanner = '午饭黄金档 · 吃饱下午不犯困';
      title = `午饭时间到！${p.nickname} 今天吃点啥？`;
    } else if (hour >= 14 && hour < 17) {
      mealBanner = '下午茶加餐 · 解馋小确幸';
      title = `嘴馋了 ${p.nickname}？刷两张小吃糖水垫垫吧`;
    } else if (hour >= 17 && hour < 21) {
      mealBanner = '晚餐回血时刻 · 犒劳忙碌一天';
      title = `晚饭吃顿好的！${p.nickname} 想刷美食还是盲抽？`;
    } else {
      mealBanner = '深夜食堂营业 · 热汤锅气抚慰肠胃';
      title = `夜深饿了 ${p.nickname}？刷一碗热乎夜宵吧`;
    }

    if (els.lobbySeasonTag) els.lobbySeasonTag.textContent = mealBanner;
    if (els.lobbyHeroTitle) els.lobbyHeroTitle.textContent = title;
    if (els.lobbyHeroSubtitle) {
      const favTip = p.favFood ? `已记住你偏爱「${p.favFood}」 · ` : '';
      els.lobbyHeroSubtitle.textContent = `${favTip}16 大菜系 237 道手绘美食，点「换一张」毫秒级感知你的厌倦并跨品类重排`;
    }

    const mate = hubState.buddies.find((b) => b.id === hubState.mealBuddyId);
    if (els.activeDeskMatePill) {
      if (mate) {
        els.activeDeskMatePill.classList.remove('hidden');
        els.activeDeskMateText.textContent = `${mate.avatar} 正和 ${mate.name} 搭伙选菜中（2 人用餐模式）`;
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
    els.profileCardAvatar.textContent = p.avatar;
    els.profileCardName.textContent = p.nickname;
    els.profileCardRole.textContent = p.role;
    els.profileCardBio.textContent = p.favFood ? `${p.bio}（偏爱：${p.favFood}）` : p.bio;

    els.profLikedCountText.textContent = `${hubState.favorites.length} 道`;
    els.profInteractionsText.textContent = `${hubState.totalInteractions} 次`;
    els.profCommentsCountText.textContent = `${hubState.myCommentsCount} 条`;
    els.profAllergensCountText.textContent = `${(p.allergens || []).length} 项`;

    els.profileFavoritesList.innerHTML = '';
    if (hubState.favorites.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'quiet-note';
      empty.textContent = '还没有收藏菜品哦，去「🔥 刷美食」点红心 ❤️ 就会自动收进这里！';
      els.profileFavoritesList.appendChild(empty);
    } else {
      hubState.favorites.slice(0, 16).forEach((dish) => {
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
          if (window.EatModule && window.EatModule.openSubPage) {
            window.EatModule.openSubPage('feed');
          }
          switchModule('eat');
          if (window.EatFeed && window.EatFeed.openSpecificDish) {
            window.EatFeed.openSpecificDish(dish.id);
          }
        });
        els.profileFavoritesList.appendChild(chip);
      });
    }

    els.profInputNickname.value = p.nickname;
    els.profInputRole.value = p.role;
    els.profInputBio.value = p.bio;
    els.profInputFavFood.value = p.favFood || '';

    renderAvatarPicker(p.avatar);
    renderProfileAllergenPills(p.allergens || []);
  }

  let draftSelectedAvatar = hubState.profile.avatar;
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
      buddies: hubState.buddies,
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
          hubState.profile = parsed.profile;
          safeSaveJSON(KEY_PROFILE, hubState.profile);
          try {
            await apiFetch('/api/profile', { method: 'PUT', body: JSON.stringify(hubState.profile) });
          } catch {
            // ignore
          }
        }
        syncTopHudAndProfile();
        renderLobbyState();
        renderProfileAndFavorites();
        toast('口味档案已恢复！');
      } catch {
        toast('无法解析该 JSON 文件');
      }
    };
    reader.readAsText(file);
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

    // 左侧添加饭搭子
    if (els.toggleAddFriendBtn) {
      els.toggleAddFriendBtn.addEventListener('click', () => {
        els.addFriendForm.classList.toggle('hidden');
      });
    }
    if (els.addFriendForm) {
      els.addFriendForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = els.newFriendNameInput.value.trim().slice(0, 12);
        if (!name) {
          toast('请填写饭搭子昵称');
          return;
        }
        const activity = els.newFriendStatusInput.value.trim().slice(0, 18) || '热汤粉面爱好者';
        const avatar = AVATAR_OPTIONS[hubState.buddies.length % AVATAR_OPTIONS.length];
        try {
          const created = await apiFetch('/api/buddies', {
            method: 'POST',
            body: JSON.stringify({ name, activity, avatar })
          });
          hubState.buddies.unshift(created);
        } catch {
          hubState.buddies.unshift({
            id: `fb-${Date.now()}`,
            avatar,
            name,
            tag: '干饭搭子',
            stateType: 'eating',
            activity,
            recDishId: 'rn-1',
            pokeReply: `${name}：「今天听你的，刷到啥咱们吃啥！」`
          });
        }
        safeSaveJSON(KEY_BUDDIES, hubState.buddies);
        els.newFriendNameInput.value = '';
        els.newFriendStatusInput.value = '';
        els.addFriendForm.classList.add('hidden');
        renderFoodBuddies();
        toast(`已添加饭搭子「${name}」`);
      });
    }

    if (els.clearDeskMateBtn) {
      els.clearDeskMateBtn.addEventListener('click', () => {
        hubState.mealBuddyId = '';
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
        nickname: els.profInputNickname.value.trim().slice(0, 18) || '小橘',
        role: els.profInputRole.value.trim().slice(0, 16) || '资深干饭人',
        bio: els.profInputBio.value.trim().slice(0, 60) || DEFAULT_PROFILE.bio,
        favFood: els.profInputFavFood.value.trim().slice(0, 28),
        allergens: Array.from(draftSelectedAllergens)
      };

      try {
        const saved = await apiFetch('/api/profile', {
          method: 'PUT',
          body: JSON.stringify(nextProfile)
        });
        hubState.profile = saved;
      } catch {
        hubState.profile = nextProfile;
      }

      safeSaveJSON(KEY_PROFILE, hubState.profile);
      syncTopHudAndProfile();
      renderLobbyState();
      renderProfileAndFavorites();
      toast(`已保存「${hubState.profile.nickname}」的口味与忌口档案`);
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
    bootstrapFromBackend();
  }

  window.FoodieHub = Object.freeze({
    switchModule,
    syncContextPill,
    onInteractionUpdated: ({ favorites, totalInteractions }) => {
      if (Array.isArray(favorites)) {
        hubState.favorites = favorites;
        safeSaveJSON(KEY_FAVS, favorites);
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
