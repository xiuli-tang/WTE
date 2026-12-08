(() => {
  'use strict';

  const SESSION_ID = `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

  const QUICK_CLUE_SHORTCUTS = [
    { dim: 'weather', id: 'snowy', icon: '🌨️', label: '下雪天' },
    { dim: 'weather', id: 'freezing', icon: '❄️', label: '降温天冷' },
    { dim: 'weather', id: 'drizzle', icon: '🌦️', label: '阴雨微潮' },
    { dim: 'mood', id: 'relieved', icon: '😮‍💨', label: '刚忙完松口气' },
    { dim: 'mood', id: 'stressed', icon: '🌀', label: '想吃点解压的' },
    { dim: 'mood', id: 'treat', icon: '🎁', label: '犒劳自己' },
    { dim: 'bodyState', id: 'starving', icon: '🍚', label: '饿得不行' },
    { dim: 'bodyState', id: 'cold_hands', icon: '🔥', label: '想吃口热乎' },
    { dim: 'flavor', id: 'spicy_lover', icon: '🌶️', label: '想吃香辣' },
    { dim: 'flavor', id: 'no_spicy', icon: '🥛', label: '今天不吃辣' },
    { dim: 'flavor', id: 'rich_gravy', icon: '🍛', label: '浓汁拌饭' },
    { dim: 'flavor', id: 'umami_soup', icon: '🍲', label: '鲜美热汤' },
    { dim: 'flavor', id: 'crispy_bite', icon: '🥟', label: '焦香酥脆' }
  ];

  const feedState = {
    initialized: false,
    loading: false,
    cards: [],
    currentIndex: 0,
    seenIds: [],
    suppressedCategories: [],
    lastFeedbackNote: '',
    lastWheelMs: 0,
    activeComments: []
  };

  const els = {
    feedContextSummaryTag: document.getElementById('feedContextSummaryTag'),
    telemetrySuppressedText: document.getElementById('telemetrySuppressedText'),
    feedQuickCluesBox: document.getElementById('feedQuickCluesBox'),

    douyinCardShell: document.getElementById('douyinCardShell'),
    douyinMediaArea: document.getElementById('douyinMediaArea'),
    feedDishImg: document.getElementById('feedDishImg'),
    doubleTapHeart: document.getElementById('doubleTapHeart'),
    feedPrevCardBtn: document.getElementById('feedPrevCardBtn'),

    feedDishCatHandle: document.getElementById('feedDishCatHandle'),
    feedDishMetaPill: document.getElementById('feedDishMetaPill'),
    feedDishTitle: document.getElementById('feedDishTitle'),
    feedDishSubtitle: document.getElementById('feedDishSubtitle'),
    feedAlgoReasonLine: document.getElementById('feedAlgoReasonLine'),

    feedSkipBtn: document.getElementById('feedSkipBtn'),
    feedLikeBtn: document.getElementById('feedLikeBtn'),
    feedLikeIcon: document.getElementById('feedLikeIcon'),
    feedLikeLabel: document.getElementById('feedLikeLabel'),
    feedLikeCount: document.getElementById('feedLikeCount'),
    feedDecideBtn: document.getElementById('feedDecideBtn'),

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
      scenarioId: 'quick-lunch',
      scenarioLabel: '赶时间午餐',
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

  function buildHumanHighlight(card) {
    if (card.pairing) {
      return `💡 吃法小贴士：${card.pairing}`;
    }
    const tags = Array.isArray(card.tags) && card.tags.length > 0 ? card.tags.join(' · ') : '地道好滋味';
    return `💡 口味亮点：${tags}，出餐约 ${card.prepTime || '10分钟'}。`;
  }

  function buildHonestOfflineBatch(batchSize = 10) {
    const data = window.WHAT_TO_EAT_DATA;
    if (!data || !Array.isArray(data.categories)) return [];
    const pool = [];
    let lastCat = '';
    data.categories.forEach((cat) => {
      (cat.dishes || []).forEach((d) => {
        pool.push({ cat, dish: d });
      });
    });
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
        archetypeCode: (item.cat.archetype && item.cat.archetype.code) || '好胃口',
        image: `assets/dishes/${item.dish.id}.jpg`,
        likesCount: 0,
        dislikesCount: 0,
        commentsCount: 0,
        viewerLiked: Boolean(window.FoodieHub && window.FoodieHub.isDishLiked && window.FoodieHub.isDishLiked(item.dish.id)),
        viewerDisliked: false
      });
    }
    return picked;
  }

  async function fetchRecommendationBatch({ replaceStream = false } = {}) {
    if (feedState.loading) return;
    feedState.loading = true;
    const ctx = getContext();

    try {
      if (!window.SupabaseLive) throw new Error('offline');
      const payload = await window.SupabaseLive.fetchFeed({
        sessionId: SESSION_ID,
        stageMode: 'auto',
        diners: ctx.diners,
        scenarioId: ctx.scenarioId,
        vibes: ctx.vibes,
        excludeIds: replaceStream ? [] : feedState.seenIds.slice(-30),
        batchSize: 10
      });

      const newCards = Array.isArray(payload.cards) ? payload.cards : [];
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
      const fallbackCards = buildHonestOfflineBatch(10);
      if (replaceStream || feedState.cards.length === 0) {
        feedState.cards = fallbackCards;
        feedState.currentIndex = 0;
      } else {
        feedState.cards.push(...fallbackCards);
      }
    } finally {
      feedState.loading = false;
    }

    renderQuickCluesAndMemory();
    renderActiveFeedCard('next');
  }

  function renderQuickCluesAndMemory() {
    const ctx = getContext();
    if (els.feedContextSummaryTag) {
      els.feedContextSummaryTag.textContent = `${ctx.diners}人 · ${ctx.scenarioLabel}`;
    }
    if (els.telemetrySuppressedText) {
      if (feedState.lastFeedbackNote) {
        els.telemetrySuppressedText.textContent = feedState.lastFeedbackNote;
      } else if (feedState.suppressedCategories.length > 0) {
        els.telemetrySuppressedText.textContent = `👌 这顿已少推：${feedState.suppressedCategories.join('、')}，多换些别的风味给你看`;
      } else {
        els.telemetrySuppressedText.textContent = '勾几项眼下胃口，或点卡片下方的「换一道」，越挑越合你心意。';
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
        feedState.lastFeedbackNote = active
          ? `已取消「${item.label}」，重新为你挑菜`
          : `👌 已记下「${item.label}」，马上换一批更对味的`;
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

  function syncLikeButtonUI(card) {
    if (!els.feedLikeBtn || !card) return;
    const liked = Boolean(card.viewerLiked);
    els.feedLikeBtn.classList.toggle('liked', liked);
    if (els.feedLikeIcon) els.feedLikeIcon.textContent = liked ? '❤️' : '🤍';
    if (els.feedLikeLabel) els.feedLikeLabel.textContent = liked ? '已在想吃' : '加入想吃';
    if (els.feedLikeCount) {
      els.feedLikeCount.textContent = card.likesCount > 0 ? `(${card.likesCount})` : '';
    }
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

    if (window.FoodieHub && window.FoodieHub.isDishLiked && window.FoodieHub.isDishLiked(card.id)) {
      card.viewerLiked = true;
    }

    const searchWord = card.shortName || card.name;

    els.feedDishImg.onerror = () => {
      els.feedDishImg.onerror = null;
      els.feedDishImg.src = 'assets/hero-portal.jpg';
    };
    els.feedDishImg.src = card.image;
    els.feedDishImg.alt = card.name;

    els.feedDishCatHandle.textContent = `${card.categoryName} · ${card.archetypeCode}`;
    const tagStr = (card.tags || []).slice(0, 2).join(' · ');
    els.feedDishMetaPill.textContent = `约 ${card.prepTime} · ${card.spice}${tagStr ? ` · ${tagStr}` : ''}`;

    if (els.feedPrevCardBtn) {
      els.feedPrevCardBtn.classList.toggle('hidden', feedState.currentIndex <= 0);
    }

    els.feedDishTitle.textContent = card.name;
    els.feedDishSubtitle.textContent = card.subtitle;
    els.feedAlgoReasonLine.textContent = buildHumanHighlight(card);

    syncLikeButtonUI(card);

    if (window.SupabaseLive && window.FoodieHub && window.FoodieHub.getActiveModule() === 'eat') {
      window.SupabaseLive.updatePresenceActivity({
        statusText: `在看「${searchWord}」`,
        dishId: card.id,
        dishName: searchWord
      });
    }

    loadCommentsForDish(card.id);

    if (feedState.currentIndex >= feedState.cards.length - 3 && !feedState.loading) {
      fetchRecommendationBatch({ replaceStream: false });
    }
  }

  function stepCard(delta) {
    if (feedState.cards.length === 0) return;
    const nextIdx = feedState.currentIndex + delta;
    if (nextIdx < 0) {
      toast('已经是第一道啦');
      return;
    }
    if (nextIdx >= feedState.cards.length) {
      fetchRecommendationBatch({ replaceStream: false });
      return;
    }
    feedState.currentIndex = nextIdx;
    renderActiveFeedCard(delta > 0 ? 'next' : 'prev');
  }

  async function sendInteraction(action, forceLikeOnly = false) {
    const card = getCurrentCard();
    if (!card) return;
    if (forceLikeOnly && card.viewerLiked) {
      popHeartAnimation();
      return;
    }

    const ctx = getContext();
    const shortLabel = card.shortName || card.name;

    if (action === 'like' && !card.viewerLiked) {
      popHeartAnimation();
    }

    if (action === 'like') {
      if (window.FoodieHub && window.FoodieHub.toggleFavoriteDish) {
        const res = await window.FoodieHub.toggleFavoriteDish(card.id, ctx.vibes);
        if (res) {
          card.viewerLiked = res.viewerLiked;
          card.likesCount = res.likesCount;
        } else {
          card.viewerLiked = !card.viewerLiked;
        }
      }
      syncLikeButtonUI(card);
      feedState.lastFeedbackNote = card.viewerLiked
        ? `❤️ 已把「${shortLabel}」存入想吃清单，多给你挑几道同路子的好菜`
        : `已从想吃清单移除「${shortLabel}」`;
      renderQuickCluesAndMemory();
      return;
    }

    if (action === 'reroll') {
      feedState.lastFeedbackNote = `👌 已记下这顿不太想吃「${card.categoryName}」，换别的口味给你看看`;
      renderQuickCluesAndMemory();
      try {
        if (window.SupabaseLive) {
          await window.SupabaseLive.sendInteraction({
            dishId: card.id,
            action: 'reroll',
            sessionId: SESSION_ID,
            vibes: ctx.vibes
          });
        }
      } catch {
        // offline graceful continue
      }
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

  async function loadCommentsForDish(dishId) {
    if (!els.feedCommentsList) return;
    try {
      if (!window.SupabaseLive) throw new Error('offline');
      const comments = await window.SupabaseLive.fetchDishComments(dishId);
      feedState.activeComments = comments;
      renderCommentsList(dishId, comments);
    } catch {
      feedState.activeComments = [];
      renderCommentsList(dishId, []);
    }
  }

  function renderCommentsList(dishId, comments) {
    const card = getCurrentCard();
    if (!card || card.id !== dishId) return;

    card.commentsCount = comments.length;
    if (els.commentsDrawerTitle) {
      els.commentsDrawerTitle.textContent = `吃法与评价 (${comments.length})`;
    }

    els.feedCommentsList.innerHTML = '';
    if (comments.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'quiet-note';
      empty.textContent = '还没有人留吃法，吃过这道菜的话分享个加料小窍门吧～';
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
      const displayAuthor = /^食客[0-9A-F]{4}$/i.test(c.authorName || '') ? '热心食客' : (c.authorName || '食客');
      userSpan.textContent = `${c.authorAvatar || '🐱'} ${displayAuthor}`;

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
      toast('先写两句吃法心得再发布吧');
      return;
    }

    els.feedCommentInput.value = '';
    try {
      if (!window.SupabaseLive) throw new Error('offline');
      const res = await window.SupabaseLive.postComment({
        dishId: card.id,
        content: text,
        sessionId: SESSION_ID
      });
      if (res && res.comment) {
        const exists = feedState.activeComments.some((c) => c.id === res.comment.id);
        if (!exists) {
          feedState.activeComments.unshift(res.comment);
        }
        renderCommentsList(card.id, feedState.activeComments);
      } else {
        await loadCommentsForDish(card.id);
      }
      if (window.FoodieHub && window.FoodieHub.incrementCommentStat) {
        window.FoodieHub.incrementCommentStat();
      }
      toast('吃法心得已发布！');
    } catch {
      toast('发布失败，请检查网络连接');
    }
  }

  function openCurrentCardDecide() {
    const card = getCurrentCard();
    if (!card) return;
    if (window.FoodieHub && window.FoodieHub.openDecideSheet) {
      window.FoodieHub.openDecideSheet(card, card.categoryName);
    }
  }

  function bindRealtimeFeedUpdates() {
    if (!window.SupabaseLive) return;

    window.SupabaseLive.onStatsChange(({ dishId, likesCount, dislikesCount, commentsCount }) => {
      feedState.cards.forEach((c) => {
        if (c.id === dishId) {
          c.likesCount = likesCount;
          c.dislikesCount = dislikesCount;
          c.commentsCount = commentsCount;
        }
      });
      const current = getCurrentCard();
      if (current && current.id === dishId) {
        syncLikeButtonUI(current);
        if (els.commentsDrawerTitle) {
          els.commentsDrawerTitle.textContent = `吃法与评价 (${commentsCount})`;
        }
      }
    });

    window.SupabaseLive.onCommentInsert((newComment) => {
      const current = getCurrentCard();
      if (!current || current.id !== newComment.dishId) return;
      const exists = feedState.activeComments.some((c) => c.id === newComment.id);
      if (!exists) {
        feedState.activeComments.unshift(newComment);
        renderCommentsList(current.id, feedState.activeComments);
      }
    });
  }

  function bindFeedEvents() {
    if (!els.douyinCardShell) return;

    if (els.feedPrevCardBtn) {
      els.feedPrevCardBtn.addEventListener('click', () => stepCard(-1));
    }
    if (els.feedSkipBtn) {
      els.feedSkipBtn.addEventListener('click', () => sendInteraction('reroll'));
    }
    if (els.feedLikeBtn) {
      els.feedLikeBtn.addEventListener('click', () => sendInteraction('like'));
    }
    if (els.feedDecideBtn) {
      els.feedDecideBtn.addEventListener('click', openCurrentCardDecide);
    }

    if (els.feedCommentForm) {
      els.feedCommentForm.addEventListener('submit', submitDishComment);
    }

    if (els.douyinMediaArea) {
      els.douyinMediaArea.addEventListener('dblclick', () => {
        sendInteraction('like', true);
      });
    }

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
      renderQuickCluesAndMemory();
      const card = getCurrentCard();
      if (card) syncLikeButtonUI(card);
    }
  }

  async function openSpecificDish(dishId) {
    if (!feedState.initialized) {
      feedState.initialized = true;
      await fetchRecommendationBatch({ replaceStream: true });
    }
    try {
      if (window.SupabaseLive) {
        const payload = await window.SupabaseLive.fetchDishCard(dishId);
        if (payload && payload.card) {
          const existingIdx = feedState.cards.findIndex((c) => c.id === dishId);
          if (existingIdx >= 0) {
            feedState.cards[existingIdx] = payload.card;
            feedState.currentIndex = existingIdx;
          } else {
            feedState.cards.splice(feedState.currentIndex, 0, payload.card);
          }
          renderActiveFeedCard('next');
          return;
        }
      }
    } catch {
      // fallback to local catalog
    }

    const existingIdx = feedState.cards.findIndex((c) => c.id === dishId);
    if (existingIdx >= 0) {
      feedState.currentIndex = existingIdx;
      renderActiveFeedCard('next');
      return;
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
            archetypeCode: (cat.archetype && cat.archetype.code) || '好胃口',
            image: `assets/dishes/${found.id}.jpg`,
            likesCount: 0,
            dislikesCount: 0,
            commentsCount: 0,
            viewerLiked: Boolean(window.FoodieHub && window.FoodieHub.isDishLiked && window.FoodieHub.isDishLiked(found.id)),
            viewerDisliked: false
          });
          renderActiveFeedCard('next');
          break;
        }
      }
    }
  }

  bindFeedEvents();
  bindRealtimeFeedUpdates();

  window.EatFeed = Object.freeze({
    ensureLoaded,
    openSpecificDish,
    syncCardLikedState: (dishId, isLiked, likesCount) => {
      feedState.cards.forEach((c) => {
        if (c.id === dishId) {
          c.viewerLiked = isLiked;
          if (typeof likesCount === 'number') c.likesCount = likesCount;
        }
      });
      const cur = getCurrentCard();
      if (cur && cur.id === dishId) syncLikeButtonUI(cur);
    },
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
