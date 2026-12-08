(() => {
  'use strict';

  const SUPABASE_URL = 'https://nbazcywpcsumvalztagp.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_4ReJLCyH4gsiC41_uMSCiw_seA91Lo7';
  const EDGE_API_BASE = `${SUPABASE_URL}/functions/v1/wte-api`;
  const STORAGE_AUTH_KEY = 'wteCloud.v1.auth';
  const PUBLIC_SHARE_URL = 'https://xiuli-tang.github.io/WTE/';

  function loadStoredAuth() {
    try {
      const raw = localStorage.getItem(STORAGE_AUTH_KEY);
      if (!raw) return { clientId: '', userToken: '' };
      const parsed = JSON.parse(raw);
      return {
        clientId: String((parsed && parsed.clientId) || '').trim(),
        userToken: String((parsed && parsed.userToken) || '').trim()
      };
    } catch {
      return { clientId: '', userToken: '' };
    }
  }

  function saveStoredAuth(clientId, userToken) {
    try {
      localStorage.setItem(STORAGE_AUTH_KEY, JSON.stringify({ clientId, userToken }));
    } catch {
      // ignore storage quota errors
    }
  }

  const liveState = {
    sbClient: null,
    channel: null,
    bootstrapped: false,
    bootPromise: null,
    cloudOnline: false,
    realtimeConnected: false,
    auth: loadStoredAuth(),
    profile: {
      avatar: '🐱',
      nickname: '食客',
      role: '在线觅食中'
    },
    currentActivity: {
      statusText: '正在主页看今天吃啥',
      dishId: '',
      dishName: ''
    },
    onlineUsers: [],
    lastTrackMs: 0,
    pendingTrackTimer: null
  };

  const listeners = {
    presence: new Set(),
    liveEvent: new Set(),
    commentInsert: new Set(),
    statsChange: new Set(),
    connection: new Set()
  };

  function ensureSupabaseClient() {
    if (liveState.sbClient) return liveState.sbClient;
    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
      return null;
    }
    liveState.sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      },
      realtime: {
        params: {
          eventsPerSecond: 8
        }
      }
    });
    return liveState.sbClient;
  }

  function emitConnection() {
    const snap = {
      cloudOnline: liveState.cloudOnline,
      realtimeConnected: liveState.realtimeConnected,
      onlineCount: liveState.onlineUsers.length,
      clientId: liveState.auth.clientId
    };
    listeners.connection.forEach((fn) => {
      try {
        fn(snap);
      } catch {
        // ignore listener errors
      }
    });
  }

  function emitPresence() {
    const list = liveState.onlineUsers.slice();
    listeners.presence.forEach((fn) => {
      try {
        fn(list, liveState.auth.clientId);
      } catch {
        // ignore listener errors
      }
    });
    emitConnection();
  }

  async function edgeFetch(subPath, { method = 'GET', body = null } = {}) {
    const headers = {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      'Content-Type': 'application/json'
    };
    if (liveState.auth.clientId && liveState.auth.userToken) {
      headers['x-wte-client'] = liveState.auth.clientId;
      headers['x-wte-token'] = liveState.auth.userToken;
    }

    const opts = { method, headers };
    if (body !== null && method !== 'GET') {
      opts.body = JSON.stringify(body);
    }

    const resp = await fetch(`${EDGE_API_BASE}${subPath}`, opts);
    if (!resp.ok) {
      const errBody = await resp.json().catch(() => ({}));
      throw new Error(errBody.error || `HTTP ${resp.status}`);
    }
    return resp.json();
  }

  function buildPresencePayload() {
    return {
      clientId: liveState.auth.clientId,
      nickname: liveState.profile.nickname || '食客',
      avatar: liveState.profile.avatar || '🐱',
      role: liveState.profile.role || '在线觅食中',
      statusText: liveState.currentActivity.statusText || '正在在线选餐',
      activeDishId: liveState.currentActivity.dishId || '',
      activeDishName: liveState.currentActivity.dishName || '',
      updatedAt: Date.now()
    };
  }

  function schedulePresenceTrack(immediate = false) {
    if (!liveState.channel || !liveState.realtimeConnected) return;
    const now = Date.now();
    const elapsed = now - liveState.lastTrackMs;

    if (immediate || elapsed >= 1100) {
      if (liveState.pendingTrackTimer) {
        clearTimeout(liveState.pendingTrackTimer);
        liveState.pendingTrackTimer = null;
      }
      liveState.lastTrackMs = now;
      liveState.channel.track(buildPresencePayload()).catch(() => {});
      return;
    }

    if (!liveState.pendingTrackTimer) {
      liveState.pendingTrackTimer = setTimeout(() => {
        liveState.pendingTrackTimer = null;
        liveState.lastTrackMs = Date.now();
        if (liveState.channel && liveState.realtimeConnected) {
          liveState.channel.track(buildPresencePayload()).catch(() => {});
        }
      }, 1150 - elapsed);
    }
  }

  function syncPresenceState() {
    if (!liveState.channel) return;
    const rawState = liveState.channel.presenceState() || {};
    const byClient = new Map();

    Object.entries(rawState).forEach(([key, presences]) => {
      if (!Array.isArray(presences) || presences.length === 0) return;
      presences.forEach((p) => {
        const cid = String(p.clientId || key || '').trim();
        if (!cid) return;
        const prev = byClient.get(cid);
        if (!prev || (p.updatedAt || 0) >= (prev.updatedAt || 0)) {
          byClient.set(cid, {
            clientId: cid,
            isSelf: cid === liveState.auth.clientId,
            nickname: String(p.nickname || '在线食客').slice(0, 18),
            avatar: String(p.avatar || '🐱').slice(0, 4),
            role: String(p.role || '在线觅食中').slice(0, 16),
            statusText: String(p.statusText || '正在挑今天吃啥').slice(0, 40),
            activeDishId: String(p.activeDishId || '').trim(),
            activeDishName: String(p.activeDishName || '').slice(0, 24),
            updatedAt: Number(p.updatedAt) || Date.now()
          });
        }
      });
    });

    const list = Array.from(byClient.values()).sort((a, b) => {
      if (a.isSelf !== b.isSelf) return a.isSelf ? -1 : 1;
      return b.updatedAt - a.updatedAt;
    });

    liveState.onlineUsers = list;
    emitPresence();
  }

  function startRealtimeChannel() {
    const sb = ensureSupabaseClient();
    if (!sb || liveState.channel || !liveState.auth.clientId) return;

    const ch = sb.channel('wte_online_hall', {
      config: {
        presence: {
          key: liveState.auth.clientId
        }
      }
    });

    ch.on('presence', { event: 'sync' }, () => {
      syncPresenceState();
    });

    ch.on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'live_events' },
      (payload) => {
        if (!payload || !payload.new) return;
        listeners.liveEvent.forEach((fn) => {
          try {
            fn(payload.new);
          } catch {
            // ignore
          }
        });
      }
    );

    ch.on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'dish_comments' },
      (payload) => {
        if (!payload || !payload.new) return;
        const r = payload.new;
        const formatted = {
          id: r.id,
          dishId: r.dish_id,
          clientId: r.client_id,
          authorName: r.author_name,
          authorAvatar: r.author_avatar,
          content: r.content,
          createdAt: r.created_at ? new Date(r.created_at).getTime() : Date.now()
        };
        listeners.commentInsert.forEach((fn) => {
          try {
            fn(formatted);
          } catch {
            // ignore
          }
        });
      }
    );

    ch.on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'dish_stats' },
      (payload) => {
        if (!payload || !payload.new) return;
        const r = payload.new;
        listeners.statsChange.forEach((fn) => {
          try {
            fn({
              dishId: r.dish_id,
              likesCount: r.likes_count || 0,
              dislikesCount: r.dislikes_count || 0,
              commentsCount: r.comments_count || 0
            });
          } catch {
            // ignore
          }
        });
      }
    );

    ch.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        liveState.realtimeConnected = true;
        schedulePresenceTrack(true);
        emitConnection();
      } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        liveState.realtimeConnected = false;
        emitConnection();
      }
    });

    liveState.channel = ch;
  }

  async function bootstrap() {
    if (liveState.bootPromise) return liveState.bootPromise;

    liveState.bootPromise = (async () => {
      const data = await edgeFetch('/bootstrap', {
        method: 'POST',
        body: {
          clientId: liveState.auth.clientId,
          userToken: liveState.auth.userToken
        }
      });

      if (data && data.clientId && data.userToken) {
        liveState.auth = {
          clientId: data.clientId,
          userToken: data.userToken
        };
        saveStoredAuth(data.clientId, data.userToken);
      }

      if (data && data.profile) {
        liveState.profile = {
          avatar: data.profile.avatar || '🐱',
          nickname: data.profile.nickname || '食客',
          role: data.profile.role || '在线觅食中'
        };
      }

      liveState.cloudOnline = true;
      liveState.bootstrapped = true;
      startRealtimeChannel();
      emitConnection();
      return data;
    })();

    try {
      return await liveState.bootPromise;
    } catch (err) {
      liveState.bootPromise = null;
      liveState.cloudOnline = false;
      emitConnection();
      throw err;
    }
  }

  async function ensureBootstrapped() {
    if (liveState.bootstrapped) return;
    await bootstrap();
  }

  async function updateProfile(nextProfile) {
    await ensureBootstrapped();
    const saved = await edgeFetch('/profile', {
      method: 'PUT',
      body: nextProfile
    });
    liveState.profile = {
      avatar: saved.avatar,
      nickname: saved.nickname,
      role: saved.role
    };
    schedulePresenceTrack(true);
    return saved;
  }

  async function fetchFeed(params) {
    await ensureBootstrapped().catch(() => {});
    return edgeFetch('/feed', {
      method: 'POST',
      body: params
    });
  }

  async function sendInteraction(params) {
    await ensureBootstrapped();
    return edgeFetch('/interact', {
      method: 'POST',
      body: params
    });
  }

  async function postComment(params) {
    await ensureBootstrapped();
    return edgeFetch('/comments', {
      method: 'POST',
      body: params
    });
  }

  async function fetchDishCard(dishId) {
    await ensureBootstrapped().catch(() => {});
    return edgeFetch(`/card?dishId=${encodeURIComponent(dishId)}`, {
      method: 'GET'
    });
  }

  async function fetchDishComments(dishId) {
    const sb = ensureSupabaseClient();
    if (!sb) throw new Error('Supabase SDK unavailable');
    const { data, error } = await sb
      .from('dish_comments')
      .select('id, dish_id, client_id, author_name, author_avatar, content, created_at')
      .eq('dish_id', dishId)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) throw error;
    return (data || []).map((r) => ({
      id: r.id,
      dishId: r.dish_id,
      clientId: r.client_id,
      authorName: r.author_name,
      authorAvatar: r.author_avatar,
      content: r.content,
      createdAt: r.created_at ? new Date(r.created_at).getTime() : Date.now()
    }));
  }

  // 真实热门：只返回真的被点过赞的菜（没有就返回空数组，绝不编造）
  async function fetchTopDishes(limit = 3) {
    const sb = ensureSupabaseClient();
    if (!sb) return [];
    const { data, error } = await sb
      .from('dish_stats')
      .select('dish_id, likes_count, comments_count')
      .gt('likes_count', 0)
      .order('likes_count', { ascending: false })
      .limit(limit);
    if (error) return [];
    return (data || []).map((r) => ({
      dishId: r.dish_id,
      likesCount: r.likes_count || 0,
      commentsCount: r.comments_count || 0
    }));
  }

  function updatePresenceActivity({ statusText, dishId = '', dishName = '' }) {
    if (statusText) liveState.currentActivity.statusText = statusText;
    liveState.currentActivity.dishId = dishId || '';
    liveState.currentActivity.dishName = dishName || '';
    schedulePresenceTrack(false);
  }

  window.SupabaseLive = Object.freeze({
    PUBLIC_SHARE_URL,
    bootstrap,
    ensureBootstrapped,
    updateProfile,
    fetchFeed,
    sendInteraction,
    postComment,
    fetchDishCard,
    fetchDishComments,
    fetchTopDishes,
    updatePresenceActivity,
    getClientId: () => liveState.auth.clientId,
    getOnlineUsers: () => liveState.onlineUsers.slice(),
    isOnline: () => liveState.cloudOnline,
    isRealtimeConnected: () => liveState.realtimeConnected,
    onPresenceChange: (fn) => {
      listeners.presence.add(fn);
      return () => listeners.presence.delete(fn);
    },
    onLiveEvent: (fn) => {
      listeners.liveEvent.add(fn);
      return () => listeners.liveEvent.delete(fn);
    },
    onCommentInsert: (fn) => {
      listeners.commentInsert.add(fn);
      return () => listeners.commentInsert.delete(fn);
    },
    onStatsChange: (fn) => {
      listeners.statsChange.add(fn);
      return () => listeners.statsChange.delete(fn);
    },
    onConnectionChange: (fn) => {
      listeners.connection.add(fn);
      return () => listeners.connection.delete(fn);
    }
  });
})();
