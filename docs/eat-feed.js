(() => {
  'use strict';

  // 当前浏览器会话唯一 Session ID（用于毫秒级 Re-roll 隐式负反馈特征压制）
  const SESSION_ID = `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

  const QUICK_CLUE_SHORTCUTS = [
    { dim: 'weather', id: 'snowy', icon: '🌨️', label: '下雪天' },
    { dim: 'weather', id: 'freezing', icon: '❄️', label: '冻手冻脚' },
    { dim: 'weather', id: 'drizzle', icon: '🌦️', label: '下小雨' },
    { dim: 'mood', id: 'relieved', icon: '😮‍💨', label: '刚忙完松口气' },
    { dim: 'mood', id: 'stressed', icon: '🌀', label: '想解压' },
    { dim: 'mood', id: 'treat', icon: '🎁', label: '吃顿好的' },
    { dim: 'bodyState', id: 'brain_drained', icon: '🧠', label: '用脑过度' },
    { dim: 'bodyState', id: 'starving', icon: '🍚', label: '饿扁了' },
    { dim: 'bodyState', id: 'cold_hands', icon: '🔥', label: '想喝热乎' },
    { dim: 'flavor', id: 'spicy_lover', icon: '🌶️', label: '无辣不欢' },
    { dim: 'flavor', id: 'no_spicy', icon: '🥛', label: '不吃辣' },
    { dim: 'flavor', id: 'rich_gravy', icon: '🍛', label: '浓汁拌饭' },
    { dim: 'flavor', id: 'umami_soup', icon: '🍲', label: '鲜美热汤' },
    { dim: 'flavor', id: 'crispy_bite', icon: '🥟', label: '酥脆焦香' }
  ];

  const feedState = {
    initialized: false,
    loading: false,
    stageMode: 'auto', // 'auto' | 'cold_start' | 'growth' | 'mature'
    cards: [],
    currentIndex: 0,
    seenIds: [],
    totalInteractions: 0,
    sessionRerolls: 0,
    suppressedCategories: [],
    stageName: '冷启动 · LinUCB+SVD++',
    lastWheelMs: 0,
    localCommentsFallback: {}
  };

  const els = {
    recStageModeSelect: document.getElementById('recStageModeSelect'),
    feedContextSummaryTag: document.getElementById('feedContextSummaryTag'),
    telemetryStageName: document.getElementById('telemetryStageName'),
    telemetryCounts: document.getElementById('telemetryCounts'),
    telemetrySuppressedText: document.getElementById('telemetrySuppressedText'),
    feedQuickCluesBox: document.getElementById('feedQuickCluesBox'),

    douyinCardShell: document.getElementById('douyinCardShell'),
    feedAlgoMatchPill: document.getElementById('feedAlgoMatchPill'),
    feedAlgoStageBadge: document.getElementById('feedAlgoStageBadge'),
    douyinMediaArea: document.getElementById('douyinMediaArea'),
    feedDishImg: document.getElementById('feedDishImg'),
    doubleTapHeart: document.getElementById('doubleTapHeart'),
    feedPrevCardBtn: document.getElementById('feedPrevCardBtn'),
    feedNextCardBtn: document.getElementById('feedNextCardBtn'),

    feedDishCatHandle: document.getElementById('feedDishCatHandle'),
    feedDishMetaPill: document.getElementById('feedDishMetaPill'),
    feedDishTitle: document.getElementById('feedDishTitle'),
    feedDishSubtitle: document.getElementById('feedDishSubtitle'),
    feedAlgoReasonLine: document.getElementById('feedAlgoReasonLine'),
    feedCopyDeliveryBtn: document.getElementById('feedCopyDeliveryBtn'),
    feedRerollBottomBtn: document.getElementById('feedRerollBottomBtn'),

    feedLikeBtn: document.getElementById('feedLikeBtn'),
    feedLikeIcon: document.getElementById('feedLikeIcon'),
    feedLikeCount: document.getElementById('feedLikeCount'),
    feedDislikeBtn: document.getElementById('feedDislikeBtn'),
    feedDislikeLabel: document.getElementById('feedDislikeLabel'),
    feedCommentToggleBtn: document.getElementById('feedCommentToggleBtn'),
    feedCommentCount: document.getElementById('feedCommentCount'),
    feedRerollSideBtn: document.getElementById('feedRerollSideBtn'),

    feedCommentsDrawer: document.getElementById('feedCommentsDrawer'),
    commentsDrawerTitle: document.getElementById('commentsDrawerTitle'),
    feedCommentsList: document.getElementById('feedCommentsList'),
    feedCommentForm: document.getElementById('feedCommentForm'),
    feedCommentInput: document.getElementById('feedCommentInput')
  };

  function toast(msg) {
    if (window.EatModule && window.EatModule.showToast) {
      window.EatModule.showToast(msg);
    }
  }

  function getContext() {
    if (window.EatModule && window.EatModule.getContextSnapshot) {
      return window.EatModule.getContextSnapshot();
    }
    return {
      diners: 1,
      scenarioId: 'after-school',
      scenarioLabel: '放学/下班后',
      vibes: { weather: [], mood: [], bodyState: [], flavor: [], allergens: [] }
    };
  }

  function formatRelativeTime(ms) {
    const diffSec = Math.max(1, Math.floor((Date.now() - ms) / 1000));
    if (diffSec < 60) return '刚刚';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)} 分钟前`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} 小时前`;
    return `${Math.floor(diffSec / 86400)} 天前`;
  }

  // 静态托管离线回退生成器（仅当未运行 Python 后端时兜底使用）
  function buildOfflineFallbackBatch(batchSize = 10) {
    const data = window.WHAT_TO_EAT_DATA;
    if (!data || !Array.isArray(data.categories)) return [];
    const pool = [];
    let lastCat = '';
    data.categories.forEach((cat) => {
      (cat.dishes || []).forEach((d) => {
        pool.push({ cat, dish: d });
      });
    });
    // 简单打乱 + 异类优先模拟 DPP
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    const picked = [];
    for (let i = 0; i < pool.length && picked.length < batchSize; i += 1) {
      const item = pool[i];
      if (item.cat.id === lastCat && i < pool.length - 5) continue;
      lastCat = item.cat.id;
      picked.push({
        id: item.dish.id,
        name: item.dish.name,
        shortName: item.dish.shortName || item.dish.name,
        subtitle: item.dish.subtitle,
        prepTime: item.dish.prepTime,
        spice: item.dish.spice,
        tags: item.dish.tags || [],
        pairing: item.dish.pairing || '',
        categoryId: item.cat.id,
        categoryName: item.cat.name,
        archetypeCode: (item.cat.archetype && item.cat.archetype.code) || '食神派',
        image: `assets/dishes/${item.dish.id}.jpg`,
        likesCount: 68 + (i * 17) % 120,
        dislikesCount: 2,
        commentsCount: 2,
        viewerLiked: false,
        viewerDisliked: false,
        algo: {
          stageBadge: 'DPP 多样性推荐',
          matchPct: 92,
          reason: '跨品类去重探索 · 贴合当前用餐时段'
        }
      });
    }
    return picked;
  }

  // =====================================================
  // 向 Python 三阶段推荐引擎请求下一批推荐美食卡片流
  // =====================================================
  async function fetchRecommendationBatch({ replaceStream = false } = {}) {
    if (feedState.loading) return;
    feedState.loading = true;
    const ctx = getContext();

    try {
      const resp = await fetch('/api/recommend/feed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: SESSION_ID,
          stageMode: feedState.stageMode,
          diners: ctx.diners,
          scenarioId: ctx.scenarioId,
          vibes: ctx.vibes,
          excludeIds: replaceStream ? [] : feedState.seenIds.slice(-30),
          batchSize: 10
        })
      });

      if (!resp.ok) throw new Error('offline');
      const payload = await resp.json();
      const newCards = Array.isArray(payload.cards) ? payload.cards : [];

      feedState.stageName = (payload.stage && payload.stage.badge) || '智能推荐引擎';
      feedState.totalInteractions = payload.totalInteractions || 0;
      feedState.sessionRerolls = payload.sessionRerolls || 0;
      feedState.suppressedCategories = payload.suppressedCategories || [];

      if (replaceStream) {
        feedState.cards = newCards;
        feedState.currentIndex = 0;
      } else {
        const existingIds = new Set(feedState.cards.map((c) => c.id));
        newCards.forEach((c) => {
          if (!existingIds.has(c.id)) feedState.cards.push(c);
        });
        if (feedState.cards.length === 0) {
          feedState.cards = newCards;
        }
      }
    } catch {
      const fallbackCards = buildOfflineFallbackBatch(10);
      if (replaceStream || feedState.cards.length === 0) {
        feedState.cards = fallbackCards;
        feedState.currentIndex = 0;
      } else {
        feedState.cards.push(...fallbackCards);
      }
    } finally {
      feedState.loading = false;
    }

    renderQuickCluesAndTelemetry();
    renderActiveFeedCard('next');
  }

  function renderQuickCluesAndTelemetry() {
    const ctx = getContext();
    if (els.feedContextSummaryTag) {
      els.feedContextSummaryTag.textContent = `${ctx.diners}人 · ${ctx.scenarioLabel}`;
    }
    if (els.telemetryStageName) {
      els.telemetryStageName.textContent = feedState.stageName;
    }
    if (els.telemetryCounts) {
      els.telemetryCounts.textContent = `${feedState.totalInteractions} 条样本 / ${feedState.sessionRerolls} 次负反馈`;
    }
    if (els.telemetrySuppressedText) {
      if (feedState.suppressedCategories.length > 0) {
        els.telemetrySuppressedText.textContent = `实时负反馈已压制：${feedState.suppressedCategories.join('、')}（DPP 自动为你跨品类重排）`;
      } else {
        els.telemetrySuppressedText.textContent = '每点一次「换一张」或「不喜欢」，实时喂入负样本并毫秒级调整后续卡片';
      }
    }

    if (!els.feedQuickCluesBox) return;
    els.feedQuickCluesBox.innerHTML = '';
    QUICK_CLUE_SHORTCUTS.forEach((item) => {
      const selectedList = (ctx.vibes && ctx.vibes[item.dim]) || [];
      const active = selectedList.includes(item.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `vibe-pill${active ? ' selected' : ''}`;
      btn.textContent = `${item.icon} ${item.label}`;
      btn.addEventListener('click', () => {
        if (window.EatModule && window.EatModule.toggleClueFromFeed) {
          window.EatModule.toggleClueFromFeed(item.dim, item.id);
        }
      });
      els.feedQuickCluesBox.appendChild(btn);
    });
  }

  function getCurrentCard() {
    if (!feedState.cards || feedState.cards.length === 0) return null;
    return feedState.cards[feedState.currentIndex] || feedState.cards[0];
  }

  function renderActiveFeedCard(animDir = '') {
    const card = getCurrentCard();
    if (!card || !els.douyinCardShell) return;

    if (!feedState.seenIds.includes(card.id)) {
      feedState.seenIds.push(card.id);
    }

    if (animDir === 'next' || animDir === 'prev') {
      els.douyinCardShell.classList.remove('slide-next', 'slide-prev');
      void els.douyinCardShell.offsetWidth;
      els.douyinCardShell.classList.add(animDir === 'next' ? 'slide-next' : 'slide-prev');
    }

    const concise = window.EatModule && window.EatModule.isConciseMode ? window.EatModule.isConciseMode() : false;
    const displayTitle = concise ? (card.shortName || card.name) : card.name;
    const searchWord = card.shortName || card.name;

    els.feedAlgoMatchPill.textContent = `🎯 ${card.algo.matchPct || 93}% 契合度`;
    els.feedAlgoStageBadge.textContent = card.algo.stageBadge || feedState.stageName;

    els.feedDishImg.onerror = () => {
      els.feedDishImg.onerror = null;
      els.feedDishImg.src = 'assets/hero-portal.jpg';
    };
    els.feedDishImg.src = card.image;
    els.feedDishImg.alt = displayTitle;

    els.feedDishCatHandle.textContent = `@${card.categoryName} · ${card.archetypeCode}`;
    const tagStr = (card.tags || []).slice(0, 2).join(' · ');
    els.feedDishMetaPill.textContent = `约 ${card.prepTime} · ${card.spice}${tagStr ? ` · ${tagStr}` : ''}`;

    els.feedDishTitle.textContent = displayTitle;
    els.feedDishSubtitle.textContent = card.pairing
      ? `${card.subtitle}（吃法小贴士：${card.pairing}）`
      : card.subtitle;
    els.feedAlgoReasonLine.textContent = `💡 推荐算法：${card.algo.reason}`;
    els.feedCopyDeliveryBtn.textContent = `📋 复制「${searchWord}」搜外卖`;

    // 右侧点赞/不喜欢/评论状态同步
    els.feedLikeBtn.classList.toggle('liked', Boolean(card.viewerLiked));
    els.feedLikeIcon.textContent = card.viewerLiked ? '❤️' : '🤍';
    els.feedLikeCount.textContent = String(card.likesCount || 0);

    els.feedDislikeBtn.classList.toggle('disliked', Boolean(card.viewerDisliked));
    els.feedDislikeLabel.textContent = card.viewerDisliked ? '已踩' : '不喜欢';
    els.feedCommentCount.textContent = String(card.commentsCount || 0);

    loadCommentsForDish(card.id);

    // 接近末尾时预加载下一批推荐流
    if (feedState.currentIndex >= feedState.cards.length - 3 && !feedState.loading) {
      fetchRecommendationBatch({ replaceStream: false });
    }
  }

  function stepCard(delta) {
    if (feedState.cards.length === 0) return;
    const nextIdx = feedState.currentIndex + delta;
    if (nextIdx < 0) {
      toast('已经是第一张美食卡啦');
      return;
    }
    if (nextIdx >= feedState.cards.length) {
      fetchRecommendationBatch({ replaceStream: false });
      return;
    }
    feedState.currentIndex = nextIdx;
    renderActiveFeedCard(delta > 0 ? 'next' : 'prev');
  }

  // =====================================================
  // 点赞 (Like) / 不感兴趣 (Dislike) / 换一张 (Re-roll 实时负样本重排)
  // =====================================================
  async function sendInteraction(action, forceLikeOnly = false) {
    const card = getCurrentCard();
    if (!card) return;
    if (forceLikeOnly && card.viewerLiked) {
      popHeartAnimation();
      return;
    }

    const ctx = getContext();

    if (action === 'like' && !card.viewerLiked) {
      popHeartAnimation();
    }

    try {
      const res = await fetch('/api/dishes/interact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dishId: card.id,
          action,
          sessionId: SESSION_ID,
          vibes: ctx.vibes
        })
      });
      if (!res.ok) throw new Error('offline');
      const data = await res.json();

      card.likesCount = data.likesCount;
      card.dislikesCount = data.dislikesCount;
      card.commentsCount = data.commentsCount;
      card.viewerLiked = data.viewerLiked;
      card.viewerDisliked = data.viewerDisliked;
      feedState.sessionRerolls = data.sessionRerolls || feedState.sessionRerolls;
      feedState.totalInteractions = data.totalInteractions || feedState.totalInteractions;

      if (window.FoodieHub && window.FoodieHub.onInteractionUpdated) {
        window.FoodieHub.onInteractionUpdated({
          favorites: data.favorites,
          totalInteractions: data.totalInteractions
        });
      }
    } catch {
      // 静态离线优雅回退
      if (action === 'like') {
        card.viewerLiked = !card.viewerLiked;
        card.likesCount += card.viewerLiked ? 1 : -1;
      } else if (action === 'dislike') {
        card.viewerDisliked = !card.viewerDisliked;
      } else if (action === 'reroll') {
        feedState.sessionRerolls += 1;
      }
    }

    if (action === 'like') {
      els.feedLikeBtn.classList.toggle('liked', Boolean(card.viewerLiked));
      els.feedLikeIcon.textContent = card.viewerLiked ? '❤️' : '🤍';
      els.feedLikeCount.textContent = String(card.likesCount);
      renderQuickCluesAndTelemetry();
      if (card.viewerLiked) toast(`已喜欢「${card.shortName}」，后续将多推同好风味`);
    } else if (action === 'dislike') {
      toast(`已标记不喜欢「${card.categoryName}」风味，推荐流已实时重排`);
      // 强负反馈触发后续未看卡片即时重算重排！
      const upcomingStart = feedState.currentIndex + 1;
      feedState.cards = feedState.cards.slice(0, upcomingStart);
      await fetchRecommendationBatch({ replaceStream: false });
      stepCard(1);
    } else if (action === 'reroll') {
      // 「换一张」核心隐式负样本：立刻重排后续候选池并切下一张！
      const upcomingStart = feedState.currentIndex + 1;
      feedState.cards = feedState.cards.slice(0, upcomingStart);
      await fetchRecommendationBatch({ replaceStream: false });
      stepCard(1);
    }
  }

  function popHeartAnimation() {
    if (!els.doubleTapHeart) return;
    els.doubleTapHeart.classList.add('hidden');
    void els.doubleTapHeart.offsetWidth;
    els.doubleTapHeart.classList.remove('hidden');
    setTimeout(() => {
      els.doubleTapHeart.classList.add('hidden');
    }, 680);
  }

  // =====================================================
  // 真实 SQLite 食客评论加载与发表
  // =====================================================
  async function loadCommentsForDish(dishId) {
    if (!els.feedCommentsList) return;
    try {
      const resp = await fetch(`/api/dishes/comments?dishId=${encodeURIComponent(dishId)}`);
      if (!resp.ok) throw new Error('offline');
      const data = await resp.json();
      renderCommentsList(dishId, data.comments || []);
    } catch {
      const localList = feedState.localCommentsFallback[dishId] || [
        { authorName: '阿树', authorAvatar: '🦊', content: '学完两小时点一份热乎的，第一口真的太治愈了！', createdAt: Date.now() - 3600000 },
        { authorName: '林小满', authorAvatar: '🐱', content: '分量扎实还不踩雷，强烈推荐按小贴士加配菜～', createdAt: Date.now() - 7200000 }
      ];
      renderCommentsList(dishId, localList);
    }
  }

  function renderCommentsList(dishId, comments) {
    const card = getCurrentCard();
    if (!card || card.id !== dishId) return;

    card.commentsCount = comments.length;
    els.feedCommentCount.textContent = String(comments.length);
    els.commentsDrawerTitle.textContent = `食客评论 (${comments.length})`;

    els.feedCommentsList.innerHTML = '';
    if (comments.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'quiet-note';
      empty.textContent = '还没有人评论这道菜，快来抢沙发吧～';
      els.feedCommentsList.appendChild(empty);
      return;
    }

    comments.forEach((c) => {
      const item = document.createElement('div');
      item.className = 'dy-comment-item';

      const head = document.createElement('div');
      head.className = 'dy-comment-head';

      const userSpan = document.createElement('span');
      userSpan.className = 'dy-comment-user';
      userSpan.textContent = `${c.authorAvatar || '🐱'} ${c.authorName || '食客'}`;

      const timeSpan = document.createElement('span');
      timeSpan.className = 'dy-comment-time';
      timeSpan.textContent = formatRelativeTime(c.createdAt || Date.now());

      head.appendChild(userSpan);
      head.appendChild(timeSpan);

      const bodyP = document.createElement('p');
      bodyP.className = 'dy-comment-body';
      bodyP.textContent = c.content;

      item.appendChild(head);
      item.appendChild(bodyP);
      els.feedCommentsList.appendChild(item);
    });
  }

  async function submitDishComment(e) {
    e.preventDefault();
    const card = getCurrentCard();
    if (!card) return;
    const text = els.feedCommentInput.value.trim().slice(0, 180);
    if (!text) {
      toast('先写两句评论再发送吧');
      return;
    }

    els.feedCommentInput.value = '';
    try {
      const resp = await fetch('/api/dishes/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dishId: card.id,
          content: text,
          sessionId: SESSION_ID
        })
      });
      if (!resp.ok) throw new Error('offline');
      await loadCommentsForDish(card.id);
      if (window.FoodieHub && window.FoodieHub.incrementCommentStat) {
        window.FoodieHub.incrementCommentStat();
      }
      toast('评论已发布并存入数据库！');
    } catch {
      const prof = window.FoodieHub && window.FoodieHub.getProfileSnapshot
        ? window.FoodieHub.getProfileSnapshot()
        : { nickname: '小橘', avatar: '🐱' };
      if (!feedState.localCommentsFallback[card.id]) {
        feedState.localCommentsFallback[card.id] = [];
      }
      feedState.localCommentsFallback[card.id].unshift({
        authorName: prof.nickname,
        authorAvatar: prof.avatar,
        content: text,
        createdAt: Date.now()
      });
      renderCommentsList(card.id, feedState.localCommentsFallback[card.id]);
      toast('评论已发布！');
    }
  }

  async function copyCurrentFeedDish() {
    const card = getCurrentCard();
    if (!card) return;
    const keyword = card.shortName || card.name;
    try {
      await navigator.clipboard.writeText(keyword);
    } catch {
      // ignore
    }
    toast(`已复制「${keyword}」，快去外卖搜搜看！`);
    sendInteraction('copy');
  }

  // =====================================================
  // 事件绑定（滚轮刷卡、触屏上下滑、双击点赞、键盘上下键）
  // =====================================================
  function bindFeedEvents() {
    if (!els.douyinCardShell) return;

    if (els.recStageModeSelect) {
      els.recStageModeSelect.addEventListener('change', () => {
        feedState.stageMode = els.recStageModeSelect.value;
        fetchRecommendationBatch({ replaceStream: true });
      });
    }

    els.feedPrevCardBtn.addEventListener('click', () => stepCard(-1));
    els.feedNextCardBtn.addEventListener('click', () => stepCard(1));

    els.feedLikeBtn.addEventListener('click', () => sendInteraction('like'));
    els.feedDislikeBtn.addEventListener('click', () => sendInteraction('dislike'));
    els.feedRerollSideBtn.addEventListener('click', () => sendInteraction('reroll'));
    els.feedRerollBottomBtn.addEventListener('click', () => sendInteraction('reroll'));
    els.feedCopyDeliveryBtn.addEventListener('click', copyCurrentFeedDish);

    els.feedCommentToggleBtn.addEventListener('click', () => {
      els.feedCommentInput.focus();
      els.feedCommentsDrawer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    els.feedCommentForm.addEventListener('submit', submitDishComment);

    // 双击美食图片触发抖音式爱心点赞
    els.douyinMediaArea.addEventListener('dblclick', () => {
      sendInteraction('like', true);
    });

    // 鼠标滚轮上下刷美食卡片
    els.douyinCardShell.addEventListener(
      'wheel',
      (e) => {
        if (Math.abs(e.deltaY) < 22) return;
        e.preventDefault();
        const now = Date.now();
        if (now - feedState.lastWheelMs < 420) return;
        feedState.lastWheelMs = now;
        stepCard(e.deltaY > 0 ? 1 : -1);
      },
      { passive: false }
    );

    // 触屏上下滑动手势
    let touchStartY = 0;
    els.douyinCardShell.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length > 0) touchStartY = e.touches[0].clientY;
      },
      { passive: true }
    );
    els.douyinCardShell.addEventListener(
      'touchend',
      (e) => {
        if (e.changedTouches.length === 0) return;
        const dy = touchStartY - e.changedTouches[0].clientY;
        if (Math.abs(dy) < 36) return;
        stepCard(dy > 0 ? 1 : -1);
      },
      { passive: true }
    );

    // 键盘 ↑ / ↓ 刷美食卡片
    document.addEventListener('keydown', (e) => {
      if (!window.FoodieHub || window.FoodieHub.getActiveModule() !== 'eat') return;
      const feedPane = document.getElementById('page-feed');
      if (!feedPane || feedPane.hidden || !feedPane.classList.contains('active')) return;
      const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.code === 'ArrowDown') {
        e.preventDefault();
        stepCard(1);
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        stepCard(-1);
      }
    });
  }

  function ensureLoaded() {
    if (!feedState.initialized) {
      feedState.initialized = true;
      fetchRecommendationBatch({ replaceStream: true });
    } else {
      renderQuickCluesAndTelemetry();
    }
  }

  async function openSpecificDish(dishId) {
    if (!feedState.initialized) {
      feedState.initialized = true;
      await fetchRecommendationBatch({ replaceStream: true });
    }
    const existingIdx = feedState.cards.findIndex((c) => c.id === dishId);
    if (existingIdx >= 0) {
      feedState.currentIndex = existingIdx;
      renderActiveFeedCard('next');
      return;
    }
    try {
      const resp = await fetch(`/api/dishes/card?dishId=${encodeURIComponent(dishId)}`);
      if (resp.ok) {
        const payload = await resp.json();
        if (payload.card) {
          feedState.cards.splice(feedState.currentIndex, 0, payload.card);
          renderActiveFeedCard('next');
          return;
        }
      }
    } catch {
      // fallback lookup from static catalog
    }
    const data = window.WHAT_TO_EAT_DATA;
    if (data && Array.isArray(data.categories)) {
      for (const cat of data.categories) {
        const found = (cat.dishes || []).find((d) => d.id === dishId);
        if (found) {
          feedState.cards.splice(feedState.currentIndex, 0, {
            id: found.id,
            name: found.name,
            shortName: found.shortName || found.name,
            subtitle: found.subtitle,
            prepTime: found.prepTime,
            spice: found.spice,
            tags: found.tags || [],
            pairing: found.pairing || '',
            categoryId: cat.id,
            categoryName: cat.name,
            archetypeCode: (cat.archetype && cat.archetype.code) || '食神派',
            image: `assets/dishes/${found.id}.jpg`,
            likesCount: 96,
            dislikesCount: 1,
            commentsCount: 2,
            viewerLiked: false,
            viewerDisliked: false,
            algo: { stageBadge: '精选直达', matchPct: 98, reason: '来自饭搭子安利或菜单精选直达' }
          });
          renderActiveFeedCard('next');
          break;
        }
      }
    }
  }

  bindFeedEvents();

  window.EatFeed = Object.freeze({
    ensureLoaded,
    openSpecificDish,
    onContextChanged: () => {
      if (feedState.initialized) {
        fetchRecommendationBatch({ replaceStream: true });
      }
    },
    refreshCardLabels: () => {
      if (feedState.initialized) renderActiveFeedCard('');
    }
  });
})();
