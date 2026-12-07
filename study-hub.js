(() => {
  'use strict';

  const KEY_PROFILE = 'wteStudyHub.v2.profile';
  const KEY_GOALS = 'wteStudyHub.v2.goals';
  const KEY_SESSIONS = 'wteStudyHub.v2.sessions';
  const KEY_GAME_RECORDS = 'wteStudyHub.v2.gameRecords';
  const KEY_FRIENDS = 'wteStudyHub.v2.friends';
  const MAX_BYTES = 32768;

  const AVATAR_OPTIONS = ['🐱', '🦊', '🐶', '🐰', '🐼', '🦉', '🐻', '🐨', '🦦', '🐿️', '🎓', '☕'];
  const GOAL_PALETTE = ['#e6c78b', '#64d2c8', '#e07a5f', '#72a8e8', '#c59be8', '#8ad68a'];
  const DAY_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
  const SLOT_LABELS = ['上午', '下午', '傍晚', '深夜'];

  const DEFAULT_PROFILE = {
    avatar: '🐱',
    nickname: '小橘同学',
    role: '专注充电中',
    bio: '好好学习，认真吃饭，每天进步一点点。',
    dailyGoalMins: 120,
    favFood: '热汤米线、少油微辣',
    allergens: []
  };

  const DEFAULT_GOALS = [
    { id: 'g-1', title: '算法与数据结构刷题', targetMins: 90, completed: false, color: '#e6c78b' },
    { id: 'g-2', title: '专业课核心章节精读', targetMins: 120, completed: false, color: '#64d2c8' },
    { id: 'g-3', title: '英语阅读与词汇复盘', targetMins: 60, completed: false, color: '#e07a5f' }
  ];

  const DEFAULT_FRIENDS = [
    {
      id: 'f-1',
      avatar: '🦊',
      name: '阿树',
      level: 'Lv.14',
      stateType: 'online',
      activity: '正在刷高数 · 42分钟',
      pokeReply: '阿树拍了拍你：「这节看完咱们一起去刷美食点夜宵！」'
    },
    {
      id: 'f-2',
      avatar: '🐱',
      name: '林小满',
      level: 'Lv.9',
      stateType: 'eating',
      activity: '正在刷美食 · 刚赞了螺蛳粉',
      pokeReply: '林小满：「刚刷到炸蛋螺蛳粉，口水兜不住了，快去看看！」'
    },
    {
      id: 'f-3',
      avatar: '🦉',
      name: '陆星河',
      level: 'Lv.19',
      stateType: 'online',
      activity: '算法题冲刺中 · 65分钟',
      pokeReply: '陆星河比了个耶：「稳住节奏，今天的目标马上拿下了！」'
    },
    {
      id: 'f-4',
      avatar: '🐰',
      name: '陈知夏',
      level: 'Lv.11',
      stateType: 'gaming',
      activity: '玩会儿 2048 · 1024分',
      pokeReply: '陈知夏：「学累了合一把 2048，脑子瞬间清醒～」'
    },
    {
      id: 'f-5',
      avatar: '🐼',
      name: '周末末',
      level: 'Lv.7',
      stateType: 'online',
      activity: '背核心词汇 · 28分钟',
      pokeReply: '周末末：「背完最后 30 个单词就去整碗热汤！」'
    },
    {
      id: 'f-6',
      avatar: '🦦',
      name: '江晚舟',
      level: 'Lv.12',
      stateType: 'idle',
      activity: '刚喝完茶树菇排骨炖汤',
      pokeReply: '江晚舟：「下雪天喝碗热汤太舒服啦，记得劳逸结合。」'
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
      if (str.length <= MAX_BYTES) {
        localStorage.setItem(key, str);
      }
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

  function clampInt(val, min, max, fallback) {
    const n = parseInt(val, 10);
    if (Number.isNaN(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  }

  function getMondayDayIndex(dateObj) {
    const d = dateObj.getDay();
    return d === 0 ? 6 : d - 1;
  }

  function getTimeSlotIndex(dateObj) {
    const h = dateObj.getHours();
    if (h >= 6 && h < 12) return 0;
    if (h >= 12 && h < 18) return 1;
    if (h >= 18 && h < 22) return 2;
    return 3;
  }

  function formatDateKey(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getCurrentWeekDateKeys() {
    const now = new Date();
    const todayIdx = getMondayDayIndex(now);
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - todayIdx);
    const keys = [];
    for (let i = 0; i < 7; i += 1) {
      const dt = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      keys.push(formatDateKey(dt));
    }
    return keys;
  }

  const hubState = {
    activeModule: 'lobby', // 'lobby' | 'study' | 'eat' | 'games' | 'profile'
    backendOnline: false,
    likedDishesCount: 0,
    profile: safeLoadJSON(KEY_PROFILE, null) || { ...DEFAULT_PROFILE },
    goals: safeLoadJSON(KEY_GOALS, null) || DEFAULT_GOALS.map((g) => ({ ...g })),
    friends: safeLoadJSON(KEY_FRIENDS, null) || DEFAULT_FRIENDS.map((f) => ({ ...f })),
    sessions: safeLoadJSON(KEY_SESSIONS, null) || [],
    gameRecords: safeLoadJSON(KEY_GAME_RECORDS, null) || { memoryBestMoves: null, best2048: 0, bestSnake: 0 },
    deskMateId: '',
    activeGoalId: '',

    timerMode: 'countdown',
    countdownTotalSec: 25 * 60,
    remainingSec: 25 * 60,
    stopwatchSec: 0,
    sessionAccumulatedSec: 0,
    isRunning: false,
    lastTickMs: 0,
    tickIntervalId: null
  };

  hubState.activeGoalId = hubState.goals[0] ? hubState.goals[0].id : '';

  const els = {
    brandHomeBtn: document.getElementById('brandHomeBtn'),
    backToLobbyBtn: document.getElementById('backToLobbyBtn'),
    backendStatusPill: document.getElementById('backendStatusPill'),
    backendStatusText: document.getElementById('backendStatusText'),
    modulePanes: {
      lobby: document.getElementById('module-lobby'),
      study: document.getElementById('module-study'),
      eat: document.getElementById('module-eat'),
      games: document.getElementById('module-games'),
      profile: document.getElementById('module-profile')
    },
    navLiveTimerBtn: document.getElementById('navLiveTimerBtn'),
    navLiveTimerText: document.getElementById('navLiveTimerText'),
    hudTodayEnergyBtn: document.getElementById('hudTodayEnergyBtn'),
    hudTodayMinutesText: document.getElementById('hudTodayMinutesText'),
    navProfileChipBtn: document.getElementById('navProfileChipBtn'),
    navUserAvatar: document.getElementById('navUserAvatar'),
    navUserName: document.getElementById('navUserName'),
    navUserLevel: document.getElementById('navUserLevel'),
    navUserRoleSub: document.getElementById('navUserRoleSub'),

    // 主页大厅元素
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
    heroCoreStudyBtn: document.getElementById('heroCoreStudyBtn'),
    heroStudyBtnSub: document.getElementById('heroStudyBtnSub'),
    heroCoreEatBtn: document.getElementById('heroCoreEatBtn'),
    exploreAnalyticsBtn: document.getElementById('exploreAnalyticsBtn'),
    lobbyChartMiniStat: document.getElementById('lobbyChartMiniStat'),
    lobbyMiniSparkCanvas: document.getElementById('lobbyMiniSparkCanvas'),
    exploreGamesBtn: document.getElementById('exploreGamesBtn'),
    exploreAtlasBtn: document.getElementById('exploreAtlasBtn'),
    exploreSceneBtn: document.getElementById('exploreSceneBtn'),
    exploreProfileBtn: document.getElementById('exploreProfileBtn'),

    // 学一会与统计元素
    studyGreetingTitle: document.getElementById('studyGreetingTitle'),
    studyGreetingSub: document.getElementById('studyGreetingSub'),
    studyToEatBtn: document.getElementById('studyToEatBtn'),
    studyToGameBtn: document.getElementById('studyToGameBtn'),
    modeCountdownBtn: document.getElementById('modeCountdownBtn'),
    modeStopwatchBtn: document.getElementById('modeStopwatchBtn'),
    timerCurrentGoalBadge: document.getElementById('timerCurrentGoalBadge'),
    countdownConfigBar: document.getElementById('countdownConfigBar'),
    presetChips: Array.from(document.querySelectorAll('#countdownPresetChips .preset-chip')),
    customMinutesInput: document.getElementById('customMinutesInput'),
    applyCustomMinutesBtn: document.getElementById('applyCustomMinutesBtn'),
    timerRingCanvas: document.getElementById('timerRingCanvas'),
    timerStateCaption: document.getElementById('timerStateCaption'),
    timerDisplayDigits: document.getElementById('timerDisplayDigits'),
    timerTargetHint: document.getElementById('timerTargetHint'),
    timerStartPauseBtn: document.getElementById('timerStartPauseBtn'),
    timerFinishSaveBtn: document.getElementById('timerFinishSaveBtn'),
    timerResetBtn: document.getElementById('timerResetBtn'),

    weeklyThumbCanvas: document.getElementById('weeklyThumbCanvas'),
    thumbSummaryLine: document.getElementById('thumbSummaryLine'),
    thumbTodayGoalRate: document.getElementById('thumbTodayGoalRate'),
    thumbStreakText: document.getElementById('thumbStreakText'),
    scrollToChartsBtn: document.getElementById('scrollToChartsBtn'),
    addGoalForm: document.getElementById('addGoalForm'),
    newGoalTitleInput: document.getElementById('newGoalTitleInput'),
    newGoalTargetInput: document.getElementById('newGoalTargetInput'),
    studyGoalsList: document.getElementById('studyGoalsList'),

    studyAnalyticsSection: document.getElementById('studyAnalyticsSection'),
    analyticsDataBadge: document.getElementById('analyticsDataBadge'),
    toggleManualLogBtn: document.getElementById('toggleManualLogBtn'),
    manualLogForm: document.getElementById('manualLogForm'),
    manualLogGoalSelect: document.getElementById('manualLogGoalSelect'),
    manualLogDaySelect: document.getElementById('manualLogDaySelect'),
    manualLogSlotSelect: document.getElementById('manualLogSlotSelect'),
    manualLogMinsInput: document.getElementById('manualLogMinsInput'),
    kpiWeekTotal: document.getElementById('kpiWeekTotal'),
    kpiDailyAvg: document.getElementById('kpiDailyAvg'),
    kpiTodayPct: document.getElementById('kpiTodayPct'),
    kpiBestDay: document.getElementById('kpiBestDay'),
    weeklyBarChartCanvas: document.getElementById('weeklyBarChartCanvas'),
    goalDonutChartCanvas: document.getElementById('goalDonutChartCanvas'),
    donutTotalSessionsText: document.getElementById('donutTotalSessionsText'),
    goalDonutLegend: document.getElementById('goalDonutLegend'),
    timeHeatmapCanvas: document.getElementById('timeHeatmapCanvas'),
    heatmapInsightText: document.getElementById('heatmapInsightText'),

    // 个人信息页
    profileCardAvatar: document.getElementById('profileCardAvatar'),
    profileCardName: document.getElementById('profileCardName'),
    profileCardRole: document.getElementById('profileCardRole'),
    profileCardBio: document.getElementById('profileCardBio'),
    profTotalStudyText: document.getElementById('profTotalStudyText'),
    profSessionsCountText: document.getElementById('profSessionsCountText'),
    profDailyGoalText: document.getElementById('profDailyGoalText'),
    profDishCountText: document.getElementById('profDishCountText'),
    profBestMemory: document.getElementById('profBestMemory'),
    profBest2048: document.getElementById('profBest2048'),
    profBestSnake: document.getElementById('profBestSnake'),
    exportProfileJsonBtn: document.getElementById('exportProfileJsonBtn'),
    importProfileJsonInput: document.getElementById('importProfileJsonInput'),
    profileEditForm: document.getElementById('profileEditForm'),
    avatarPickerContainer: document.getElementById('avatarPickerContainer'),
    profInputNickname: document.getElementById('profInputNickname'),
    profInputRole: document.getElementById('profInputRole'),
    profInputBio: document.getElementById('profInputBio'),
    profInputDailyGoal: document.getElementById('profInputDailyGoal'),
    profInputFavFood: document.getElementById('profInputFavFood'),
    profileAllergensGrid: document.getElementById('profileAllergensGrid')
  };

  function toast(msg) {
    if (window.EatModule && window.EatModule.showToast) {
      window.EatModule.showToast(msg);
    }
  }

  // =====================================================
  // 连接真实 Python + SQLite 后端接口
  // =====================================================
  async function apiFetch(url, options = {}) {
    const resp = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options
    });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }
    return resp.json();
  }

  async function bootstrapFromBackend() {
    try {
      const data = await apiFetch('/api/bootstrap', { method: 'GET' });
      if (data && data.backend) {
        hubState.backendOnline = true;
        hubState.profile = data.profile || hubState.profile;
        hubState.goals = Array.isArray(data.goals) && data.goals.length > 0 ? data.goals : hubState.goals;
        hubState.sessions = Array.isArray(data.sessions) ? data.sessions : hubState.sessions;
        hubState.friends = Array.isArray(data.friends) && data.friends.length > 0 ? data.friends : hubState.friends;
        hubState.gameRecords = data.gameRecords || hubState.gameRecords;
        hubState.likedDishesCount = data.likedDishesCount || 0;
        hubState.activeGoalId = hubState.goals[0] ? hubState.goals[0].id : '';

        // 同步缓存一份到本地作镜像备份
        safeSaveJSON(KEY_PROFILE, hubState.profile);
        safeSaveJSON(KEY_GOALS, hubState.goals);
        safeSaveJSON(KEY_SESSIONS, hubState.sessions);
        safeSaveJSON(KEY_FRIENDS, hubState.friends);
        safeSaveJSON(KEY_GAME_RECORDS, hubState.gameRecords);
      }
    } catch {
      hubState.backendOnline = false;
    }

    if (els.backendStatusPill && els.backendStatusText) {
      els.backendStatusPill.classList.toggle('offline', !hubState.backendOnline);
      els.backendStatusText.textContent = hubState.backendOnline ? 'SQLite 实时数据' : '本地静态模式';
    }

    syncProfileToTopNavAndGreeting();
    renderGoalsList();
    renderTimerControlsAndDigits();
    renderTimerRing();
    renderAllStudyCharts();
    renderLobbyState();
    renderProfileCardAndForm();
  }

  // =====================================================
  // 主页大厅与子视图切换
  // =====================================================
  function switchModule(modId, options = {}) {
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

    updateNavLiveTimerVisibility();

    if (!options.scrollToCharts) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    if (modId === 'lobby') {
      renderLobbyState();
    } else if (modId === 'study') {
      renderAllStudyCharts();
      renderTimerRing();
      if (options.scrollToCharts && els.studyAnalyticsSection) {
        setTimeout(() => {
          els.studyAnalyticsSection.scrollIntoView({ behavior: 'smooth' });
        }, 60);
      }
    } else if (modId === 'eat') {
      if (window.EatFeed && window.EatFeed.ensureLoaded) {
        window.EatFeed.ensureLoaded();
      }
    } else if (modId === 'profile') {
      renderProfileCardAndForm();
    }

    if (window.WeatherFX && window.WeatherFX.notifyLayoutShift) {
      window.WeatherFX.notifyLayoutShift();
    }
  }

  function updateNavLiveTimerVisibility() {
    const showPill = hubState.isRunning && hubState.activeModule !== 'study';
    els.navLiveTimerBtn.classList.toggle('hidden', !showPill);
  }

  // =====================================================
  // 主页：左侧自习好友栏、中央问候与右侧微缩统计预览
  // =====================================================
  function getActiveDeskMate() {
    if (!hubState.deskMateId) return null;
    return hubState.friends.find((f) => f.id === hubState.deskMateId) || null;
  }

  function renderLobbyFriends() {
    if (!els.lobbyFriendsList) return;
    const onlineCount = hubState.friends.filter((f) => f.stateType !== 'idle').length;
    if (els.friendsOnlineBadge) {
      els.friendsOnlineBadge.textContent = `${onlineCount} 在线`;
    }

    els.lobbyFriendsList.innerHTML = '';
    hubState.friends.forEach((friend) => {
      const isMate = hubState.deskMateId === friend.id;
      const card = document.createElement('div');
      card.className = `friend-card${isMate ? ' is-deskmate' : ''}`;

      const left = document.createElement('div');
      left.className = 'friend-left';

      const avBox = document.createElement('div');
      avBox.className = 'friend-avatar-box';
      avBox.textContent = friend.avatar;
      const dot = document.createElement('span');
      dot.className = `friend-dot ${friend.stateType}`;
      avBox.appendChild(dot);

      const txt = document.createElement('div');
      txt.className = 'friend-text';

      const nameRow = document.createElement('div');
      nameRow.className = 'friend-name-row';
      const nameSpan = document.createElement('span');
      nameSpan.className = 'friend-name';
      nameSpan.textContent = friend.name;
      const tierSpan = document.createElement('span');
      tierSpan.className = 'friend-tier';
      tierSpan.textContent = friend.level;
      nameRow.appendChild(nameSpan);
      nameRow.appendChild(tierSpan);

      const actSpan = document.createElement('span');
      actSpan.className = 'friend-activity';
      actSpan.textContent = isMate ? '正在陪你一起学习' : friend.activity;

      txt.appendChild(nameRow);
      txt.appendChild(actSpan);
      left.appendChild(avBox);
      left.appendChild(txt);

      const actions = document.createElement('div');
      actions.className = 'friend-actions';

      const pokeBtn = document.createElement('button');
      pokeBtn.type = 'button';
      pokeBtn.className = 'friend-act-btn';
      pokeBtn.textContent = '戳一戳';
      pokeBtn.addEventListener('click', () => {
        if (els.companionStatusFooter) {
          els.companionStatusFooter.textContent = friend.pokeReply;
        }
        toast(friend.pokeReply);
      });

      const mateBtn = document.createElement('button');
      mateBtn.type = 'button';
      mateBtn.className = 'friend-act-btn';
      mateBtn.textContent = isMate ? '陪学中' : '一起学';
      mateBtn.addEventListener('click', () => {
        if (hubState.deskMateId === friend.id) {
          hubState.deskMateId = '';
          toast(`已结束和 ${friend.name} 的陪学`);
        } else {
          hubState.deskMateId = friend.id;
          toast(`已邀请「${friend.name}」一起学！点中间「学一会」开始吧`);
        }
        renderLobbyState();
        syncProfileToTopNavAndGreeting();
      });

      actions.appendChild(pokeBtn);
      actions.appendChild(mateBtn);
      card.appendChild(left);
      card.appendChild(actions);
      els.lobbyFriendsList.appendChild(card);
    });
  }

  function renderLobbyCenterAndSparkline() {
    const p = hubState.profile;
    const activeGoal = getActiveGoal();
    const mate = getActiveDeskMate();
    const m = computeWeeklyMetrics();

    const hour = new Date().getHours();
    let periodTag = '夜色静好 · 状态在线';
    let headline = `${p.nickname}，先学一会还是吃点东西？`;
    if (hour >= 5 && hour < 11) {
      periodTag = '清晨元气 · 专注好时光';
      headline = `早安 ${p.nickname}，今天先学一会吧`;
    } else if (hour >= 11 && hour < 14) {
      periodTag = '午间饭点 · 补充能量';
      headline = `饭点到啦 ${p.nickname}，去刷刷今天吃什么？`;
    } else if (hour >= 14 && hour < 18) {
      periodTag = '午后沉浸 · 稳步推进';
      headline = `下午好 ${p.nickname}，学一会还是歇口气？`;
    }

    if (els.lobbySeasonTag) els.lobbySeasonTag.textContent = periodTag;
    if (els.lobbyHeroTitle) els.lobbyHeroTitle.textContent = headline;
    if (els.lobbyHeroSubtitle) {
      els.lobbyHeroSubtitle.textContent = `当前目标：「${activeGoal.title}」 · 本周已累计学习 ${formatDurationHuman(m.weekTotalMins)}`;
    }

    if (els.heroStudyBtnSub) {
      els.heroStudyBtnSub.textContent = hubState.isRunning
        ? `正在专注中 · ${els.navLiveTimerText.textContent}`
        : `目标：${activeGoal.title}`;
    }

    if (els.activeDeskMatePill) {
      if (mate) {
        els.activeDeskMatePill.classList.remove('hidden');
        els.activeDeskMateText.textContent = `${mate.avatar} ${mate.name} 正在陪你一起学习`;
      } else {
        els.activeDeskMatePill.classList.add('hidden');
      }
    }

    if (els.lobbyChartMiniStat) {
      els.lobbyChartMiniStat.textContent = `本周 ${formatDurationHuman(m.weekTotalMins)} · 今日完成 ${m.todayPct}%`;
    }

    drawLobbyMiniSparkline(m);
  }

  function drawLobbyMiniSparkline(m) {
    const canvas = els.lobbyMiniSparkCanvas;
    if (!canvas) return;
    const w = canvas.clientWidth || 220;
    const h = 42;
    const ctx = setupHiDPICanvas(canvas, w, h);
    ctx.clearRect(0, 0, w, h);

    const padX = 12;
    const bottomY = h - 7;
    const chartH = h - 15;
    const maxVal = Math.max(m.dailyTarget, ...m.dailyMins, 60);
    const step = (w - padX * 2) / 7;
    const barW = Math.min(13, step * 0.54);

    for (let i = 0; i < 7; i += 1) {
      const val = m.dailyMins[i];
      const cx = padX + step * i + step / 2;
      const bh = val > 0 ? Math.max(4, (val / maxVal) * chartH) : 3;
      const by = bottomY - bh;

      ctx.fillStyle =
        val === 0
          ? 'rgba(255, 255, 255, 0.14)'
          : i === m.todayIdx
            ? '#e6c78b'
            : '#64d2c8';
      drawRoundedRect(ctx, cx - barW / 2, by, barW, bh, 3);
      ctx.fill();
    }
  }

  function renderLobbyState() {
    renderLobbyFriends();
    renderLobbyCenterAndSparkline();
  }

  // =====================================================
  // 计时器与实时入库
  // =====================================================
  function playGentleChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const start = ctx.currentTime + i * 0.14;
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.08, start + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.6);
      });
    } catch {
      // ignore
    }
  }

  function getActiveGoal() {
    return (
      hubState.goals.find((g) => g.id === hubState.activeGoalId) ||
      hubState.goals[0] ||
      { id: 'g-free', title: '自由专注', targetMins: 60, color: '#e6c78b' }
    );
  }

  function formatSecondsClock(totalSec) {
    const s = Math.max(0, Math.floor(totalSec));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    const mm = String(mins).padStart(2, '0');
    const ss = String(secs).padStart(2, '0');
    if (hrs > 0) return `${String(hrs).padStart(2, '0')}:${mm}:${ss}`;
    return `${mm}:${ss}`;
  }

  function formatDurationHuman(totalMins) {
    if (totalMins <= 0) return '0 分钟';
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    if (h === 0) return `${m} 分钟`;
    return m > 0 ? `${h}h ${m}m` : `${h} 小时`;
  }

  function setTimerMode(nextMode) {
    if (nextMode === hubState.timerMode) return;
    pauseTimer();
    hubState.timerMode = nextMode;
    hubState.sessionAccumulatedSec = 0;
    if (nextMode === 'countdown') hubState.remainingSec = hubState.countdownTotalSec;
    else hubState.stopwatchSec = 0;
    renderTimerControlsAndDigits();
    renderTimerRing();
  }

  function setCountdownMinutes(mins) {
    const clamped = clampInt(mins, 1, 240, 25);
    pauseTimer();
    hubState.countdownTotalSec = clamped * 60;
    hubState.remainingSec = clamped * 60;
    hubState.sessionAccumulatedSec = 0;

    els.presetChips.forEach((chip) => {
      chip.classList.toggle('active', parseInt(chip.dataset.mins, 10) === clamped);
    });
    renderTimerControlsAndDigits();
    renderTimerRing();
  }

  function startTimer() {
    if (hubState.isRunning) return;
    if (hubState.timerMode === 'countdown' && hubState.remainingSec <= 0) {
      hubState.remainingSec = hubState.countdownTotalSec;
      hubState.sessionAccumulatedSec = 0;
    }
    hubState.isRunning = true;
    hubState.lastTickMs = Date.now();
    hubState.tickIntervalId = window.setInterval(onTimerTick, 250);
    renderTimerControlsAndDigits();
    renderTimerRing();
    updateNavLiveTimerVisibility();
  }

  function pauseTimer() {
    if (!hubState.isRunning) return;
    onTimerTick();
    hubState.isRunning = false;
    if (hubState.tickIntervalId) {
      clearInterval(hubState.tickIntervalId);
      hubState.tickIntervalId = null;
    }
    renderTimerControlsAndDigits();
    renderTimerRing();
    updateNavLiveTimerVisibility();
  }

  function resetTimer() {
    pauseTimer();
    hubState.sessionAccumulatedSec = 0;
    if (hubState.timerMode === 'countdown') hubState.remainingSec = hubState.countdownTotalSec;
    else hubState.stopwatchSec = 0;
    renderTimerControlsAndDigits();
    renderTimerRing();
  }

  function onTimerTick() {
    if (!hubState.isRunning) return;
    const now = Date.now();
    const deltaSec = (now - hubState.lastTickMs) / 1000;
    if (deltaSec < 0.2) return;
    hubState.lastTickMs = now;

    if (hubState.timerMode === 'countdown') {
      hubState.remainingSec -= deltaSec;
      hubState.sessionAccumulatedSec += deltaSec;
      if (hubState.remainingSec <= 0) {
        hubState.remainingSec = 0;
        pauseTimer();
        const earnedMins = Math.max(1, Math.round(hubState.countdownTotalSec / 60));
        hubState.sessionAccumulatedSec = 0;
        hubState.remainingSec = hubState.countdownTotalSec;
        recordStudySession(earnedMins);
        playGentleChime();
        toast(`专注完成！已写入数据库 ${earnedMins} 分钟`);
      }
    } else {
      hubState.stopwatchSec += deltaSec;
    }

    renderTimerControlsAndDigits();
    if (hubState.activeModule === 'study') {
      renderTimerRing();
    } else if (hubState.activeModule === 'lobby' && els.heroStudyBtnSub) {
      els.heroStudyBtnSub.textContent = `正在专注中 · ${els.navLiveTimerText.textContent}`;
    }
  }

  function finishAndSavePartialSession() {
    pauseTimer();
    const rawSec =
      hubState.timerMode === 'countdown'
        ? hubState.sessionAccumulatedSec
        : hubState.stopwatchSec;
    if (rawSec < 10) {
      toast('专注满 10 秒即可结算保存到数据库');
      return;
    }
    const earnedMins = Math.max(1, Math.round(rawSec / 60));
    recordStudySession(earnedMins);
    hubState.sessionAccumulatedSec = 0;
    if (hubState.timerMode === 'countdown') hubState.remainingSec = hubState.countdownTotalSec;
    else hubState.stopwatchSec = 0;
    playGentleChime();
    renderTimerControlsAndDigits();
    renderTimerRing();
    toast(`已保存 ${earnedMins} 分钟专注记录！`);
  }

  async function recordStudySession(mins, customOpts = null) {
    const now = new Date();
    const activeGoal = getActiveGoal();
    const weekKeys = getCurrentWeekDateKeys();
    const dayIdx = customOpts ? customOpts.dayIdx : getMondayDayIndex(now);
    const slotIdx = customOpts ? customOpts.slotIdx : getTimeSlotIndex(now);
    const dateKey = customOpts ? weekKeys[dayIdx] : formatDateKey(now);
    const goalObj =
      (customOpts && hubState.goals.find((g) => g.id === customOpts.goalId)) || activeGoal;

    const payload = {
      dateKey,
      dayIdx,
      slotIdx,
      mins: clampInt(mins, 1, 600, 25),
      goalId: goalObj.id,
      goalTitle: goalObj.title
    };

    try {
      const saved = await apiFetch('/api/sessions', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      hubState.sessions.push(saved);
    } catch {
      hubState.sessions.push({ ts: Date.now(), ...payload });
    }

    safeSaveJSON(KEY_SESSIONS, hubState.sessions);
    syncProfileToTopNavAndGreeting();
    renderGoalsList();
    renderAllStudyCharts();
    renderLobbyState();
    renderProfileCardAndForm();
  }

  function renderTimerControlsAndDigits() {
    const isCountdown = hubState.timerMode === 'countdown';
    els.modeCountdownBtn.classList.toggle('active', isCountdown);
    els.modeStopwatchBtn.classList.toggle('active', !isCountdown);
    els.countdownConfigBar.classList.toggle('hidden', !isCountdown);

    const activeGoal = getActiveGoal();
    els.timerCurrentGoalBadge.textContent = `当前目标：${activeGoal.title}`;

    const displaySec = isCountdown ? Math.ceil(hubState.remainingSec) : Math.floor(hubState.stopwatchSec);
    const clockStr = formatSecondsClock(displaySec);
    els.timerDisplayDigits.textContent = clockStr;
    els.navLiveTimerText.textContent = clockStr;

    if (hubState.isRunning) {
      els.timerStartPauseBtn.textContent = '暂停专注';
      els.timerStateCaption.textContent = isCountdown ? '沉浸倒计时中…' : '正向累计专注中…';
    } else {
      const hasProgress = isCountdown
        ? hubState.sessionAccumulatedSec > 1
        : hubState.stopwatchSec > 1;
      els.timerStartPauseBtn.textContent = hasProgress ? '继续专注' : '开始专注';
      els.timerStateCaption.textContent = isCountdown ? '倒计时准备就绪' : '正向计时准备就绪';
    }

    const activeSec = isCountdown ? hubState.sessionAccumulatedSec : hubState.stopwatchSec;
    els.timerFinishSaveBtn.classList.toggle('hidden', activeSec < 10);
    els.timerTargetHint.textContent = isCountdown
      ? `本轮设定 ${Math.round(hubState.countdownTotalSec / 60)} 分钟`
      : '自由正向计时，结束后点击保存记入统计';
  }

  function setupHiDPICanvas(canvas, cssWidth, cssHeight) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(cssWidth * dpr);
    canvas.height = Math.floor(cssHeight * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  // 深色青墨面板上的流光泥金计时圆环
  function renderTimerRing() {
    const canvas = els.timerRingCanvas;
    if (!canvas) return;
    const size = 256;
    const ctx = setupHiDPICanvas(canvas, size, size);
    const cx = size / 2;
    const cy = size / 2;
    const r = 112;

    ctx.clearRect(0, 0, size, size);

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(212, 176, 114, 0.16)';
    ctx.lineWidth = 7;
    ctx.stroke();

    let progress = 0;
    if (hubState.timerMode === 'countdown') {
      progress =
        hubState.countdownTotalSec > 0
          ? 1 - hubState.remainingSec / hubState.countdownTotalSec
          : 0;
    } else {
      progress = (hubState.stopwatchSec % 3600) / 3600;
    }
    progress = Math.max(0, Math.min(1, progress));

    if (progress > 0.002 || hubState.isRunning) {
      const startAngle = -Math.PI / 2;
      const endAngle = startAngle + Math.max(0.025, progress) * Math.PI * 2;
      const activeGoal = getActiveGoal();
      ctx.beginPath();
      ctx.arc(cx, cy, r, startAngle, endAngle);
      ctx.strokeStyle = activeGoal.color || '#e6c78b';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  // =====================================================
  // 学习目标列表渲染与后端持久化
  // =====================================================
  function renderGoalsList() {
    const weekKeys = new Set(getCurrentWeekDateKeys());
    const minsByGoal = {};
    hubState.sessions.forEach((s) => {
      if (weekKeys.has(s.dateKey)) {
        minsByGoal[s.goalId] = (minsByGoal[s.goalId] || 0) + s.mins;
      }
    });

    els.studyGoalsList.innerHTML = '';
    els.manualLogGoalSelect.innerHTML = '';

    hubState.goals.forEach((goal, idx) => {
      const gColor = goal.color && goal.color !== '#1d1d1f' ? goal.color : GOAL_PALETTE[idx % GOAL_PALETTE.length];
      goal.color = gColor;

      const opt = document.createElement('option');
      opt.value = goal.id;
      opt.textContent = goal.title;
      els.manualLogGoalSelect.appendChild(opt);

      const row = document.createElement('div');
      const isFocus = goal.id === getActiveGoal().id;
      row.className = `goal-row${isFocus ? ' active-focus' : ''}${goal.completed ? ' completed' : ''}`;

      const left = document.createElement('div');
      left.className = 'goal-left';

      const checkBtn = document.createElement('button');
      checkBtn.type = 'button';
      checkBtn.className = 'goal-check-btn';
      checkBtn.textContent = goal.completed ? '✓' : '';
      checkBtn.addEventListener('click', async () => {
        goal.completed = !goal.completed;
        safeSaveJSON(KEY_GOALS, hubState.goals);
        renderGoalsList();
        try {
          await apiFetch('/api/goals', {
            method: 'PATCH',
            body: JSON.stringify({ id: goal.id, completed: goal.completed })
          });
        } catch {
          // offline fallback ok
        }
      });

      const dotSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      dotSvg.setAttribute('width', '8');
      dotSvg.setAttribute('height', '8');
      dotSvg.setAttribute('aria-hidden', 'true');
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', '4');
      circle.setAttribute('cy', '4');
      circle.setAttribute('r', '4');
      circle.setAttribute('fill', gColor);
      dotSvg.appendChild(circle);

      const titleBtn = document.createElement('button');
      titleBtn.type = 'button';
      titleBtn.className = 'goal-title-btn';
      titleBtn.textContent = goal.title;
      titleBtn.addEventListener('click', () => {
        hubState.activeGoalId = goal.id;
        renderGoalsList();
        renderTimerControlsAndDigits();
        renderTimerRing();
        renderLobbyCenterAndSparkline();
      });

      left.appendChild(checkBtn);
      left.appendChild(dotSvg);
      left.appendChild(titleBtn);

      const doneMins = minsByGoal[goal.id] || 0;
      const progTag = document.createElement('span');
      progTag.className = 'goal-progress-tag';
      progTag.textContent = `${doneMins}/${goal.targetMins}分`;

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'goal-del-btn';
      delBtn.textContent = '×';
      delBtn.addEventListener('click', async () => {
        if (hubState.goals.length <= 1) {
          toast('至少保留一个学习目标');
          return;
        }
        hubState.goals = hubState.goals.filter((g) => g.id !== goal.id);
        if (hubState.activeGoalId === goal.id) {
          hubState.activeGoalId = hubState.goals[0].id;
        }
        safeSaveJSON(KEY_GOALS, hubState.goals);
        renderGoalsList();
        renderTimerControlsAndDigits();
        renderAllStudyCharts();
        try {
          await apiFetch(`/api/goals?id=${encodeURIComponent(goal.id)}`, { method: 'DELETE' });
        } catch {
          // ignore
        }
      });

      row.appendChild(left);
      row.appendChild(progTag);
      row.appendChild(delBtn);
      els.studyGoalsList.appendChild(row);
    });
  }

  // =====================================================
  // 深色青墨流光主题下的四重可视化统计图表
  // =====================================================
  function computeWeeklyMetrics() {
    const dataset = hubState.sessions;
    const weekKeys = getCurrentWeekDateKeys();
    const weekKeyIndex = new Map(weekKeys.map((k, idx) => [k, idx]));
    const todayIdx = getMondayDayIndex(new Date());
    const dailyMins = [0, 0, 0, 0, 0, 0, 0];
    const matrix = [
      [0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0]
    ];
    const goalTotals = new Map();
    let weekSessionsCount = 0;

    dataset.forEach((s) => {
      const dIdx = weekKeyIndex.has(s.dateKey) ? weekKeyIndex.get(s.dateKey) : s.dayIdx;
      if (dIdx === undefined || dIdx < 0 || dIdx > 6) return;

      weekSessionsCount += 1;
      dailyMins[dIdx] += s.mins;
      const slot = clampInt(s.slotIdx, 0, 3, 1);
      matrix[slot][dIdx] += s.mins;

      const prev = goalTotals.get(s.goalTitle) || { title: s.goalTitle, mins: 0, goalId: s.goalId };
      prev.mins += s.mins;
      goalTotals.set(s.goalTitle, prev);
    });

    const weekTotalMins = dailyMins.reduce((a, b) => a + b, 0);
    const activeDays = Math.max(1, dailyMins.filter((v) => v > 0).length || (todayIdx + 1));
    const dailyAvgMins = Math.round(weekTotalMins / activeDays);
    const todayMins = dailyMins[todayIdx];
    const dailyTarget = hubState.profile.dailyGoalMins || 120;
    const todayPct = Math.round((todayMins / dailyTarget) * 100);

    const dateSet = new Set(dataset.filter((s) => s.mins > 0).map((s) => s.dateKey));
    let streak = 0;
    const now = new Date();
    for (let offset = 0; offset < 365; offset += 1) {
      const checkDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
      const key = formatDateKey(checkDate);
      if (dateSet.has(key)) streak += 1;
      else if (offset === 0) continue;
      else break;
    }

    return {
      dailyMins,
      matrix,
      goalBreakdown: Array.from(goalTotals.values()).sort((a, b) => b.mins - a.mins),
      weekTotalMins,
      dailyAvgMins,
      todayMins,
      todayIdx,
      dailyTarget,
      todayPct,
      streak,
      weekSessionsCount
    };
  }

  function renderAllStudyCharts() {
    const m = computeWeeklyMetrics();

    if (els.hudTodayMinutesText) {
      els.hudTodayMinutesText.textContent = `今日 ${m.todayMins}m`;
    }

    els.analyticsDataBadge.textContent = hubState.backendOnline
      ? `数据源：后端 SQLite 数据库实时聚合（每日目标 ${m.dailyTarget} 分钟）`
      : `实时统计本周专注记录（每日目标 ${m.dailyTarget} 分钟）`;

    els.thumbSummaryLine.textContent = `今日 ${m.todayMins} 分钟 · 本周累计 ${formatDurationHuman(m.weekTotalMins)}`;
    els.thumbTodayGoalRate.textContent = `今日目标达成 ${m.todayPct}%`;
    els.thumbStreakText.textContent = `连续专注 ${m.streak} 天`;

    els.kpiWeekTotal.textContent = formatDurationHuman(m.weekTotalMins);
    els.kpiDailyAvg.textContent = `${m.dailyAvgMins} 分钟`;
    els.kpiTodayPct.textContent = `${m.todayPct}%`;

    let maxDayVal = 0;
    let maxDayIdx = -1;
    m.dailyMins.forEach((v, idx) => {
      if (v > maxDayVal) {
        maxDayVal = v;
        maxDayIdx = idx;
      }
    });
    els.kpiBestDay.textContent = maxDayIdx >= 0 ? `${DAY_LABELS[maxDayIdx]} (${maxDayVal}分)` : '暂无记录';
    els.donutTotalSessionsText.textContent = `本周 ${m.weekSessionsCount} 次专注`;

    drawWeeklyThumbnail(m);
    drawWeeklyBarAndTrendChart(m);
    drawGoalDonutChart(m);
    drawTimeSlotHeatmap(m);
    drawLobbyMiniSparkline(m);
  }

  function drawWeeklyThumbnail(m) {
    const canvas = els.weeklyThumbCanvas;
    if (!canvas) return;
    const w = canvas.clientWidth || 300;
    const h = 88;
    const ctx = setupHiDPICanvas(canvas, w, h);
    ctx.clearRect(0, 0, w, h);

    const padX = 16;
    const topY = 14;
    const bottomY = h - 22;
    const chartH = bottomY - topY;
    const maxVal = Math.max(m.dailyTarget * 1.15, ...m.dailyMins, 60);

    const targetY = bottomY - (m.dailyTarget / maxVal) * chartH;
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = 'rgba(224, 122, 95, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, targetY);
    ctx.lineTo(w - padX, targetY);
    ctx.stroke();
    ctx.restore();

    const step = (w - padX * 2) / 7;
    const barW = Math.min(18, step * 0.52);

    ctx.font = '500 10px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.textAlign = 'center';

    for (let i = 0; i < 7; i += 1) {
      const val = m.dailyMins[i];
      const cx = padX + step * i + step / 2;
      const bh = val > 0 ? Math.max(4, (val / maxVal) * chartH) : 3;
      const by = bottomY - bh;

      ctx.fillStyle =
        val === 0
          ? 'rgba(255, 255, 255, 0.12)'
          : i === m.todayIdx
            ? '#e6c78b'
            : val >= m.dailyTarget
              ? '#64d2c8'
              : 'rgba(130, 186, 200, 0.68)';

      drawRoundedRect(ctx, cx - barW / 2, by, barW, bh, 3.5);
      ctx.fill();

      ctx.fillStyle = i === m.todayIdx ? '#f8e4bc' : 'rgba(220, 214, 200, 0.65)';
      ctx.fillText(DAY_LABELS[i].replace('周', ''), cx, h - 7);
    }
  }

  function drawWeeklyBarAndTrendChart(m) {
    const canvas = els.weeklyBarChartCanvas;
    if (!canvas) return;
    const w = canvas.clientWidth || 500;
    const h = 230;
    const ctx = setupHiDPICanvas(canvas, w, h);
    ctx.clearRect(0, 0, w, h);

    const padL = 40;
    const padR = 16;
    const padT = 24;
    const padB = 30;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const maxVal = Math.max(m.dailyTarget * 1.25, ...m.dailyMins, 90);

    ctx.font = '11px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let t = 0; t <= 3; t += 1) {
      const ratio = t / 3;
      const y = padT + plotH - ratio * plotH;
      const labelVal = Math.round(maxVal * ratio);
      ctx.strokeStyle = 'rgba(212, 176, 114, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();

      ctx.fillStyle = 'rgba(222, 214, 198, 0.65)';
      ctx.fillText(`${labelVal}m`, padL - 6, y);
    }

    const targetY = padT + plotH - (m.dailyTarget / maxVal) * plotH;
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = '#e07a5f';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(padL, targetY);
    ctx.lineTo(w - padR, targetY);
    ctx.stroke();
    ctx.restore();

    const step = plotW / 7;
    const barW = Math.min(28, step * 0.46);
    const points = [];

    ctx.textAlign = 'center';
    for (let i = 0; i < 7; i += 1) {
      const val = m.dailyMins[i];
      const cx = padL + step * i + step / 2;
      const bh = val > 0 ? Math.max(4, (val / maxVal) * plotH) : 2;
      const by = padT + plotH - bh;
      points.push({ x: cx, y: val > 0 ? by : padT + plotH });

      ctx.fillStyle =
        val === 0
          ? 'rgba(255, 255, 255, 0.1)'
          : i === m.todayIdx
            ? '#e6c78b'
            : val >= m.dailyTarget
              ? '#64d2c8'
              : '#4a8e99';
      drawRoundedRect(ctx, cx - barW / 2, by, barW, bh, 5);
      ctx.fill();

      if (val > 0) {
        ctx.fillStyle = '#f8ebd0';
        ctx.font = '600 10.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.fillText(`${val}`, cx, by - 9);
      }

      ctx.fillStyle = i === m.todayIdx ? '#f8e4bc' : 'rgba(222, 214, 198, 0.72)';
      ctx.font = '11px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.fillText(DAY_LABELS[i], cx, h - 11);
    }

    if (m.weekTotalMins > 0) {
      ctx.beginPath();
      points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.strokeStyle = 'rgba(246, 224, 178, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      points.forEach((pt) => {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2.8, 0, Math.PI * 2);
        ctx.fillStyle = '#0d1d25';
        ctx.fill();
        ctx.strokeStyle = '#f6dfb2';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });
    }
  }

  function drawGoalDonutChart(m) {
    const canvas = els.goalDonutChartCanvas;
    if (!canvas) return;
    const size = 168;
    const ctx = setupHiDPICanvas(canvas, size, size);
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const r = 64;
    const lineW = 18;

    els.goalDonutLegend.innerHTML = '';

    if (m.goalBreakdown.length === 0 || m.weekTotalMins === 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = lineW;
      ctx.stroke();

      ctx.fillStyle = 'rgba(222, 214, 198, 0.7)';
      ctx.font = '12px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('暂无记录', cx, cy);
      return;
    }

    let angle = -Math.PI / 2;
    m.goalBreakdown.slice(0, 6).forEach((item, idx) => {
      const matchedGoal = hubState.goals.find((g) => g.id === item.goalId || g.title === item.title);
      const color = (matchedGoal && matchedGoal.color) || GOAL_PALETTE[idx % GOAL_PALETTE.length];
      const slice = (item.mins / m.weekTotalMins) * Math.PI * 2;

      ctx.beginPath();
      ctx.arc(cx, cy, r, angle, angle + Math.max(0.03, slice - 0.03));
      ctx.strokeStyle = color;
      ctx.lineWidth = lineW;
      ctx.stroke();
      angle += slice;

      const pct = Math.round((item.mins / m.weekTotalMins) * 100);
      const row = document.createElement('div');
      row.className = 'donut-legend-item';

      const leftWrap = document.createElement('span');
      leftWrap.className = 'donut-legend-name';
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('width', '10');
      svg.setAttribute('height', '10');
      svg.setAttribute('aria-hidden', 'true');
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('cx', '4');
      c.setAttribute('cy', '5');
      c.setAttribute('r', '4');
      c.setAttribute('fill', color);
      svg.appendChild(c);
      leftWrap.appendChild(svg);
      leftWrap.appendChild(document.createTextNode(` ${item.title}`));

      const valSpan = document.createElement('span');
      valSpan.className = 'donut-legend-val';
      valSpan.textContent = `${pct}% (${item.mins}m)`;

      row.appendChild(leftWrap);
      row.appendChild(valSpan);
      els.goalDonutLegend.appendChild(row);
    });

    ctx.fillStyle = '#fbf2de';
    ctx.font = '700 14px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(formatDurationHuman(m.weekTotalMins), cx, cy - 6);
    ctx.fillStyle = 'rgba(222, 214, 198, 0.68)';
    ctx.font = '10.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('本周合计', cx, cy + 12);
  }

  function drawTimeSlotHeatmap(m) {
    const canvas = els.timeHeatmapCanvas;
    if (!canvas) return;
    const w = canvas.clientWidth || 840;
    const h = 168;
    const ctx = setupHiDPICanvas(canvas, w, h);
    ctx.clearRect(0, 0, w, h);

    const padL = 48;
    const padR = 14;
    const padT = 10;
    const padB = 26;
    const gridW = w - padL - padR;
    const gridH = h - padT - padB;
    const cols = 7;
    const rows = 4;
    const gap = 6;
    const cellW = (gridW - gap * (cols - 1)) / cols;
    const cellH = (gridH - gap * (rows - 1)) / rows;

    let maxCell = 45;
    let bestSlot = -1;
    let bestDay = -1;
    let bestVal = 0;

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const v = m.matrix[r][c];
        if (v > maxCell) maxCell = v;
        if (v > bestVal) {
          bestVal = v;
          bestSlot = r;
          bestDay = c;
        }
      }
    }

    if (bestVal > 0) {
      els.heatmapInsightText.textContent = `本周黄金专注峰值出现在：${DAY_LABELS[bestDay]}${SLOT_LABELS[bestSlot]}（单时段投入 ${bestVal} 分钟）`;
    }

    ctx.font = '11px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    for (let r = 0; r < rows; r += 1) {
      const y = padT + r * (cellH + gap);
      ctx.fillStyle = 'rgba(222, 214, 198, 0.72)';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(SLOT_LABELS[r], padL - 10, y + cellH / 2);

      for (let c = 0; c < cols; c += 1) {
        const x = padL + c * (cellW + gap);
        const val = m.matrix[r][c];
        if (val <= 0) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        } else {
          const intensity = Math.min(1, val / maxCell);
          if (intensity < 0.36) ctx.fillStyle = 'rgba(64, 146, 156, 0.45)';
          else if (intensity < 0.72) ctx.fillStyle = 'rgba(100, 210, 200, 0.78)';
          else ctx.fillStyle = '#e6c78b';
        }
        drawRoundedRect(ctx, x, y, cellW, cellH, 6);
        ctx.fill();

        if (val > 0 && cellW > 46) {
          ctx.fillStyle = val / maxCell >= 0.72 ? '#1a1205' : '#fbf6eb';
          ctx.textAlign = 'center';
          ctx.font = '600 10.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
          ctx.fillText(`${val}m`, x + cellW / 2, y + cellH / 2);
        }
      }
    }

    ctx.textAlign = 'center';
    ctx.font = '11px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    for (let c = 0; c < cols; c += 1) {
      const cx = padL + c * (cellW + gap) + cellW / 2;
      ctx.fillStyle = c === m.todayIdx ? '#f8e4bc' : 'rgba(222, 214, 198, 0.7)';
      ctx.fillText(DAY_LABELS[c], cx, h - 9);
    }
  }

  function drawRoundedRect(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
  }

  // =====================================================
  // 个人信息与数据库同步
  // =====================================================
  function syncProfileToTopNavAndGreeting() {
    const p = hubState.profile;
    const realTotalMins = hubState.sessions.reduce((sum, s) => sum + s.mins, 0);
    const level = 1 + Math.floor(realTotalMins / 60);
    const mate = getActiveDeskMate();

    els.navUserAvatar.textContent = p.avatar;
    els.navUserName.textContent = p.nickname;
    if (els.navUserLevel) els.navUserLevel.textContent = `Lv.${level}`;
    if (els.navUserRoleSub) els.navUserRoleSub.textContent = p.role;

    const hour = new Date().getHours();
    let timeGreet = '你好';
    if (hour >= 5 && hour < 12) timeGreet = '早安';
    else if (hour >= 12 && hour < 18) timeGreet = '下午好';
    else timeGreet = '晚上好';

    els.studyGreetingTitle.textContent = `${timeGreet}，${p.nickname}`;
    els.studyGreetingSub.textContent = mate
      ? `正在与「${mate.avatar} ${mate.name}」一起专注 · ${p.bio}`
      : `${p.role} · ${p.bio}`;

    if (window.EatModule && window.EatModule.syncProfileAllergens) {
      window.EatModule.syncProfileAllergens(p.allergens || []);
    }
  }

  function renderProfileCardAndForm() {
    const p = hubState.profile;
    const realTotalMins = hubState.sessions.reduce((sum, s) => sum + s.mins, 0);

    els.profileCardAvatar.textContent = p.avatar;
    els.profileCardName.textContent = p.nickname;
    els.profileCardRole.textContent = p.role;
    els.profileCardBio.textContent = p.favFood ? `${p.bio}（偏爱：${p.favFood}）` : p.bio;

    els.profTotalStudyText.textContent = formatDurationHuman(realTotalMins);
    els.profSessionsCountText.textContent = `${hubState.sessions.length} 次`;
    els.profDailyGoalText.textContent = `${p.dailyGoalMins} 分钟`;
    els.profDishCountText.textContent = `${hubState.likedDishesCount || 0} 道`;

    const gr = hubState.gameRecords;
    els.profBestMemory.textContent = gr.memoryBestMoves ? `翻牌最佳：${gr.memoryBestMoves} 步` : '翻牌最佳：—';
    els.profBest2048.textContent = `2048 最高：${gr.best2048 || 0}`;
    els.profBestSnake.textContent = `贪吃蛇最高：${gr.bestSnake || 0}`;

    els.profInputNickname.value = p.nickname;
    els.profInputRole.value = p.role;
    els.profInputBio.value = p.bio;
    els.profInputDailyGoal.value = String(p.dailyGoalMins);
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
      goals: hubState.goals,
      friends: hubState.friends,
      sessions: hubState.sessions,
      gameRecords: hubState.gameRecords
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `study-eat-backup-${formatDateKey(new Date())}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast('个人数据备份已导出');
  }

  function importUserDataJSON(file) {
    if (!file || file.size > MAX_BYTES * 2) {
      toast('备份文件过大或格式无效');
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
        syncProfileToTopNavAndGreeting();
        renderProfileCardAndForm();
        toast('个人数据已恢复！');
      } catch {
        toast('无法解析该备份文件');
      }
    };
    reader.readAsText(file);
  }

  async function updateGameRecord(key, value) {
    const gr = hubState.gameRecords;
    if (key === 'memoryBestMoves' && (!gr.memoryBestMoves || value < gr.memoryBestMoves)) {
      gr.memoryBestMoves = value;
    } else if (key === 'best2048' && value > (gr.best2048 || 0)) {
      gr.best2048 = value;
    } else if (key === 'bestSnake' && value > (gr.bestSnake || 0)) {
      gr.bestSnake = value;
    }
    safeSaveJSON(KEY_GAME_RECORDS, gr);
    try {
      const updated = await apiFetch('/api/games/record', {
        method: 'POST',
        body: JSON.stringify({ key, value })
      });
      hubState.gameRecords = updated;
    } catch {
      // ignore offline
    }
    return hubState.gameRecords;
  }

  // =====================================================
  // 事件绑定
  // =====================================================
  function bindHubEvents() {
    els.brandHomeBtn.addEventListener('click', () => switchModule('lobby'));
    if (els.backToLobbyBtn) {
      els.backToLobbyBtn.addEventListener('click', () => switchModule('lobby'));
    }
    els.navLiveTimerBtn.addEventListener('click', () => switchModule('study'));
    els.navProfileChipBtn.addEventListener('click', () => switchModule('profile'));
    if (els.hudTodayEnergyBtn) {
      els.hudTodayEnergyBtn.addEventListener('click', () => {
        switchModule('study', { scrollToCharts: true });
      });
    }

    if (els.heroCoreStudyBtn) {
      els.heroCoreStudyBtn.addEventListener('click', () => switchModule('study'));
    }
    if (els.heroCoreEatBtn) {
      els.heroCoreEatBtn.addEventListener('click', () => {
        if (window.EatModule && window.EatModule.openSubPage) {
          window.EatModule.openSubPage('feed');
        }
        switchModule('eat');
      });
    }

    if (els.exploreAnalyticsBtn) {
      els.exploreAnalyticsBtn.addEventListener('click', () => {
        switchModule('study', { scrollToCharts: true });
      });
    }
    if (els.exploreGamesBtn) {
      els.exploreGamesBtn.addEventListener('click', () => switchModule('games'));
    }
    if (els.exploreAtlasBtn) {
      els.exploreAtlasBtn.addEventListener('click', () => {
        if (window.EatModule && window.EatModule.openSubPage) {
          window.EatModule.openSubPage('atlas');
        }
        switchModule('eat');
      });
    }
    if (els.exploreSceneBtn) {
      els.exploreSceneBtn.addEventListener('click', () => {
        if (window.EatModule && window.EatModule.openSubPage) {
          window.EatModule.openSubPage('scene');
        }
        switchModule('eat');
      });
    }
    if (els.exploreProfileBtn) {
      els.exploreProfileBtn.addEventListener('click', () => switchModule('profile'));
    }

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
          toast('请填写好友昵称');
          return;
        }
        const activity = els.newFriendStatusInput.value.trim().slice(0, 20) || '正在安静自习中';
        const avatar = AVATAR_OPTIONS[hubState.friends.length % AVATAR_OPTIONS.length];
        try {
          const created = await apiFetch('/api/friends', {
            method: 'POST',
            body: JSON.stringify({ name, activity, avatar })
          });
          hubState.friends.unshift(created);
        } catch {
          hubState.friends.unshift({
            id: `f-${Date.now()}`,
            avatar,
            name,
            level: 'Lv.6',
            stateType: 'online',
            activity,
            pokeReply: `${name}向你挥了挥手：「一起加油，学完去刷美食！」`
          });
        }
        safeSaveJSON(KEY_FRIENDS, hubState.friends);
        els.newFriendNameInput.value = '';
        els.newFriendStatusInput.value = '';
        els.addFriendForm.classList.add('hidden');
        renderLobbyFriends();
        toast(`已添加好友「${name}」`);
      });
    }

    if (els.clearDeskMateBtn) {
      els.clearDeskMateBtn.addEventListener('click', () => {
        hubState.deskMateId = '';
        renderLobbyState();
        syncProfileToTopNavAndGreeting();
      });
    }

    els.studyToEatBtn.addEventListener('click', () => {
      if (window.EatModule && window.EatModule.applyStudyBreakPreset) {
        window.EatModule.applyStudyBreakPreset();
      }
      switchModule('eat');
    });

    els.studyToGameBtn.addEventListener('click', () => switchModule('games'));

    els.modeCountdownBtn.addEventListener('click', () => setTimerMode('countdown'));
    els.modeStopwatchBtn.addEventListener('click', () => setTimerMode('stopwatch'));

    els.presetChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        setCountdownMinutes(parseInt(chip.dataset.mins, 10));
      });
    });

    els.applyCustomMinutesBtn.addEventListener('click', () => {
      const val = parseInt(els.customMinutesInput.value, 10);
      if (Number.isNaN(val) || val < 1 || val > 240) {
        toast('请输入 1–240 之间的分钟数');
        return;
      }
      setCountdownMinutes(val);
      toast(`已设定倒计时 ${val} 分钟`);
    });

    els.timerStartPauseBtn.addEventListener('click', () => {
      if (hubState.isRunning) pauseTimer();
      else startTimer();
    });

    els.timerFinishSaveBtn.addEventListener('click', finishAndSavePartialSession);
    els.timerResetBtn.addEventListener('click', resetTimer);

    els.scrollToChartsBtn.addEventListener('click', () => {
      els.studyAnalyticsSection.scrollIntoView({ behavior: 'smooth' });
    });

    els.addGoalForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = els.newGoalTitleInput.value.trim().slice(0, 28);
      if (!title) {
        toast('请先输入学习目标名称');
        return;
      }
      const targetMins = clampInt(els.newGoalTargetInput.value, 10, 1200, 60);
      const color = GOAL_PALETTE[hubState.goals.length % GOAL_PALETTE.length];

      try {
        const created = await apiFetch('/api/goals', {
          method: 'POST',
          body: JSON.stringify({ title, targetMins, color })
        });
        hubState.goals.unshift(created);
        hubState.activeGoalId = created.id;
      } catch {
        const fallbackGoal = { id: `g-${Date.now()}`, title, targetMins, completed: false, color };
        hubState.goals.unshift(fallbackGoal);
        hubState.activeGoalId = fallbackGoal.id;
      }

      safeSaveJSON(KEY_GOALS, hubState.goals);
      els.newGoalTitleInput.value = '';
      renderGoalsList();
      renderTimerControlsAndDigits();
      renderTimerRing();
      renderLobbyCenterAndSparkline();
      toast(`已添加目标「${title}」`);
    });

    els.toggleManualLogBtn.addEventListener('click', () => {
      els.manualLogForm.classList.toggle('hidden');
      els.manualLogDaySelect.value = String(getMondayDayIndex(new Date()));
      els.manualLogSlotSelect.value = String(getTimeSlotIndex(new Date()));
    });

    els.manualLogForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const mins = clampInt(els.manualLogMinsInput.value, 5, 360, 45);
      recordStudySession(mins, {
        goalId: els.manualLogGoalSelect.value,
        dayIdx: clampInt(els.manualLogDaySelect.value, 0, 6, 0),
        slotIdx: clampInt(els.manualLogSlotSelect.value, 0, 3, 1)
      });
      els.manualLogForm.classList.add('hidden');
      toast(`已保存 ${mins} 分钟学习记录`);
    });

    els.profileEditForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nextProfile = {
        avatar: draftSelectedAvatar,
        nickname: els.profInputNickname.value.trim().slice(0, 18) || '小橘同学',
        role: els.profInputRole.value.trim().slice(0, 16) || '专注充电中',
        bio: els.profInputBio.value.trim().slice(0, 60) || DEFAULT_PROFILE.bio,
        dailyGoalMins: clampInt(els.profInputDailyGoal.value, 15, 720, 120),
        favFood: els.profInputFavFood.value.trim().slice(0, 24),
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
      syncProfileToTopNavAndGreeting();
      renderProfileCardAndForm();
      renderAllStudyCharts();
      renderLobbyCenterAndSparkline();
      toast(`已保存「${hubState.profile.nickname}」的个人信息`);
    });

    els.exportProfileJsonBtn.addEventListener('click', exportUserDataJSON);
    els.importProfileJsonInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) importUserDataJSON(file);
      e.target.value = '';
    });

    window.addEventListener(
      'resize',
      () => {
        if (hubState.activeModule === 'study') renderAllStudyCharts();
        else if (hubState.activeModule === 'lobby') renderLobbyCenterAndSparkline();
      },
      { passive: true }
    );
  }

  function initHub() {
    bindHubEvents();
    syncProfileToTopNavAndGreeting();
    renderGoalsList();
    renderTimerControlsAndDigits();
    renderTimerRing();
    renderAllStudyCharts();
    renderLobbyState();
    renderProfileCardAndForm();
    bootstrapFromBackend();
  }

  window.StudyHub = Object.freeze({
    switchModule,
    updateGameRecord,
    setLikedDishesCount: (cnt) => {
      hubState.likedDishesCount = cnt;
    },
    getProfileSnapshot: () => ({ ...hubState.profile }),
    getGameRecords: () => ({ ...hubState.gameRecords }),
    getActiveModule: () => hubState.activeModule
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHub);
  } else {
    initHub();
  }
})();
