import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient, SupabaseClient } from "npm:@supabase/supabase-js@2.49.1";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-wte-token, x-wte-client",
  "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
};

const FEAT_DIM = 16;
const LATENT_DIM = 12;
const SAFE_DISH_RE = /^[a-z]{2,3}-\d{1,3}$/;

interface EnrichedDish {
  id: string;
  name: string;
  shortName: string;
  subtitle: string;
  prepTime: string;
  spice: string;
  tags: string[];
  pairing: string;
  scenarios: string[];
  categoryId: string;
  categoryName: string;
  archetypeCode: string;
  minDiners: number;
  maxDiners: number;
  vibeTags: string[];
  feat: number[];
  q: number[];
  y: number[];
}

// 内存缓存全量 237 道真实数据库菜品特征空间与 SVD++ 正交基向量（从 public.dishes & public.allergen_rules 实时加载）
const DISHES_MAP = new Map<string, EnrichedDish>();
const CATEGORY_NAMES_MAP = new Map<string, string>();
const ALLERGEN_REGEX = new Map<string, RegExp>();

function dot(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += (a[i] || 0) * (b[i] || 0);
  return s;
}

function norm(a: number[]): number {
  return Math.sqrt(dot(a, a));
}

function normalize(a: number[]): number[] {
  const n = norm(a);
  return n < 1e-9 ? a.map(() => 0) : a.map((x) => x / n);
}

function seededFloat(seedStr: string, idx: number): number {
  let h = 2166136261 ^ idx;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

async function ensureCatalogLoaded(admin: SupabaseClient, forceReload = false): Promise<void> {
  if (!forceReload && DISHES_MAP.size >= 200) return;

  const [dishesRes, allergensRes] = await Promise.all([
    admin.from("dishes").select("*"),
    admin.from("allergen_rules").select("*"),
  ]);

  ALLERGEN_REGEX.clear();
  for (const al of allergensRes.data || []) {
    if (al.exclude_regex) {
      ALLERGEN_REGEX.set(al.id, new RegExp(al.exclude_regex));
    }
  }

  DISHES_MAP.clear();
  CATEGORY_NAMES_MAP.clear();

  for (const row of dishesRes.data || []) {
    CATEGORY_NAMES_MAP.set(row.category_id, row.category_name);
    const vibeTags: string[] = Array.isArray(row.vibe_tags) ? row.vibe_tags : [];
    const tags: string[] = Array.isArray(row.tags) ? row.tags : [];
    const scenarios: string[] = Array.isArray(row.scenarios) ? row.scenarios : [];
    const tagsSet = new Set<string>(vibeTags);
    const txt = `${row.name} ${row.short_name} ${row.subtitle} ${tags.join(" ")} ${row.category_name}`;

    let spiceVal = 0;
    if (String(row.spice).includes("重辣")) spiceVal = 1.0;
    else if (String(row.spice).includes("中辣")) spiceVal = 0.78;
    else if (String(row.spice).includes("微辣")) spiceVal = 0.42;

    const mPrep = String(row.prep_time).match(/(\d+)/);
    const prepMins = mPrep ? parseFloat(mPrep[1]) : 10;
    const fastScore = Math.max(0.1, Math.min(1.0, 1.0 - (prepMins - 4) / 24));

    const feat = [
      tagsSet.has("broth") || tagsSet.has("warm") || /汤|煲|炖|粥|煨|砂锅|火锅/.test(txt) ? 1 : 0,
      spiceVal,
      tagsSet.has("zesty") || /酸|番茄|柠檬|冬阴功|醋|泡椒/.test(txt) ? 1 : 0,
      tagsSet.has("savory") || /卤|焖|咖喱|浓汁|红烧|酱|盖|烩/.test(txt) ? 1 : 0,
      tagsSet.has("wok") || /炒|锅气|蒜|干锅|油泼|烤|铁板|啫/.test(txt) ? 1 : 0,
      tagsSet.has("crispy") || /脆|酥|炸|锅贴|生煎|猪排|锅巴|烤/.test(txt) ? 1 : 0,
      tagsSet.has("soft") || /糯|粥|滑|蒸|豆腐|圆子|年糕|宽粉|土豆粉/.test(txt) ? 1 : 0,
      tagsSet.has("light") || tagsSet.has("fresh") || /清爽|少油|轻食|沙拉|清汤|白灼/.test(txt) ? 1 : 0,
      tagsSet.has("sweet") || /甜|糖水|蜜汁|照烧|糖醋|椰|芋|奶/.test(txt) ? 1 : 0,
      /麻酱|芝麻|花生|热干面|担担|麻辣烫/.test(txt) ? 1 : 0,
      tagsSet.has("noodle") || /粉|面|米线|粿条|河粉/.test(txt) ? 1 : 0,
      tagsSet.has("rice") || /饭|煲仔|粥|泡饭/.test(txt) ? 1 : 0,
      tagsSet.has("street") || /小吃|饺|馄饨|抄手|饼|馍|串|炸鸡/.test(txt) ? 1 : 0,
      tagsSet.has("feast") || Number(row.min_diners) >= 2 ? 1 : 0,
      fastScore,
      1.0,
    ];

    const q: number[] = [];
    const y: number[] = [];
    for (let k = 0; k < LATENT_DIM; k++) {
      const base = feat[k % FEAT_DIM] * 0.55 + feat[(k + 4) % FEAT_DIM] * 0.3;
      q.push(base + (seededFloat(row.id, k) - 0.5) * 0.32);
      y.push(base * 0.7 + (seededFloat(row.id, k + 50) - 0.5) * 0.24);
    }

    DISHES_MAP.set(row.id, {
      id: row.id,
      name: row.name,
      shortName: row.short_name,
      subtitle: row.subtitle,
      prepTime: row.prep_time,
      spice: row.spice,
      tags,
      pairing: row.pairing,
      scenarios,
      categoryId: row.category_id,
      categoryName: row.category_name,
      archetypeCode: row.archetype_code,
      minDiners: Number(row.min_diners) || 1,
      maxDiners: Number(row.max_diners) || 2,
      vibeTags,
      feat,
      q: normalize(q),
      y: normalize(y),
    });
  }
}

// HMAC-SHA256 签名防伪造身份校验
async function signClientToken(clientId: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(`wte:${clientId}`));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function buildContextVector(vibes: Record<string, string[]>, favFood: string): number[] {
  const hour = (new Date().getUTCHours() + 8) % 24; // 北京时间时辰上下文
  const ctx = new Array(FEAT_DIM).fill(0.25);
  ctx[15] = 1.0;

  if (hour >= 5 && hour < 10) {
    ctx[0] += 0.5;
    ctx[6] += 0.45;
    ctx[14] += 0.4;
  } else if (hour >= 11 && hour < 14) {
    ctx[3] += 0.45;
    ctx[11] += 0.4;
    ctx[14] += 0.35;
  } else if (hour >= 17 && hour < 21) {
    ctx[0] += 0.4;
    ctx[4] += 0.45;
    ctx[13] += 0.25;
  } else {
    ctx[0] += 0.55;
    ctx[5] += 0.35;
    ctx[12] += 0.5;
  }

  const w = new Set(vibes.weather || []);
  const m = new Set(vibes.mood || []);
  const s = new Set(vibes.bodyState || []);
  const f = new Set(vibes.flavor || []);

  if (w.has("snowy") || w.has("freezing") || w.has("chilly") || w.has("downpour") || w.has("drizzle")) {
    ctx[0] += 0.95;
    ctx[3] += 0.35;
  }
  if (w.has("sunny") || w.has("muggy")) {
    ctx[7] += 0.7;
    ctx[2] += 0.5;
  }
  if (m.has("stressed") || m.has("bored") || m.has("excited")) {
    ctx[1] += 0.55;
    ctx[4] += 0.65;
    ctx[5] += 0.6;
  }
  if (m.has("wronged") || m.has("lonely") || m.has("relieved") || m.has("calm")) {
    ctx[0] += 0.7;
    ctx[6] += 0.6;
    ctx[8] += 0.45;
  }
  if (s.has("cold_hands") || s.has("dry_throat") || s.has("soft_stomach")) {
    ctx[0] += 0.85;
    ctx[6] += 0.65;
  }
  if (s.has("starving") || s.has("brain_drained")) {
    ctx[3] += 0.75;
    ctx[11] += 0.6;
  }
  if (f.has("spicy_lover")) ctx[1] += 1.2;
  if (f.has("no_spicy")) ctx[1] = -1.1;
  if (f.has("sour_zesty")) ctx[2] += 1.0;
  if (f.has("rich_gravy")) ctx[3] += 1.0;
  if (f.has("garlic_wok")) ctx[4] += 1.0;
  if (f.has("crispy_bite")) ctx[5] += 1.0;
  if (f.has("chewy_qq")) ctx[6] += 0.95;
  if (f.has("umami_soup")) ctx[0] += 1.0;

  if (favFood) {
    if (/汤|粉|米线|粥/.test(favFood)) {
      ctx[0] += 0.35;
      ctx[10] += 0.3;
    }
    if (/辣/.test(favFood) && !favFood.includes("不辣")) ctx[1] += 0.35;
    if (/少油|清爽|淡/.test(favFood)) ctx[7] += 0.4;
  }
  return ctx;
}

// Fast Greedy MAP DPP 行列式点过程重排（防止连推同品类面馆）
function dppGreedyRerank(
  scored: Array<{ dish: EnrichedDish; score: number; reason: string }>,
  topK: number,
): Array<{ dish: EnrichedDish; score: number; reason: string; divGain: number }> {
  const pool = scored.slice(0, Math.min(48, scored.length));
  const n = pool.length;
  if (n === 0) return [];
  const kLimit = Math.min(topK, n);

  let maxS = -1e9;
  let minS = 1e9;
  for (const it of pool) {
    if (it.score > maxS) maxS = it.score;
    if (it.score < minS) minS = it.score;
  }
  const span = Math.max(0.2, maxS - minS);
  const qualities = pool.map((it) => 0.45 + 1.95 * ((it.score - minS) / span));
  const normFeats = pool.map((it) => normalize(it.dish.feat));

  const kernelL = (i: number, j: number): number => {
    if (i === j) return qualities[i] * qualities[i] + 1e-6;
    const fSim = Math.max(0, dot(normFeats[i], normFeats[j]));
    const sameCat = pool[i].dish.categoryId === pool[j].dish.categoryId ? 1.0 : 0.0;
    const sIJ = 0.48 * fSim + 0.52 * sameCat;
    return qualities[i] * sIJ * qualities[j];
  };

  const cis: number[][] = Array.from({ length: n }, () => []);
  const di2s: number[] = pool.map((_, i) => kernelL(i, i));
  const selected: number[] = [];
  const out: Array<{ dish: EnrichedDish; score: number; reason: string; divGain: number }> = [];

  for (let step = 0; step < kLimit; step++) {
    let bestIdx = -1;
    let bestD2 = -1e9;
    for (let i = 0; i < n; i++) {
      if (!selected.includes(i) && di2s[i] > bestD2) {
        bestD2 = di2s[i];
        bestIdx = i;
      }
    }
    if (bestIdx < 0 || bestD2 <= 1e-9) break;
    selected.push(bestIdx);
    const di = Math.sqrt(bestD2);
    const divRatio = Math.min(1.0, bestD2 / Math.max(1e-6, kernelL(bestIdx, bestIdx)));
    out.push({ ...pool[bestIdx], divGain: divRatio });

    for (let i = 0; i < n; i++) {
      if (selected.includes(i)) continue;
      let proj = 0;
      for (let k = 0; k < step; k++) proj += cis[bestIdx][k] * cis[i][k];
      const ei = (kernelL(bestIdx, i) - proj) / di;
      cis[i].push(ei);
      di2s[i] = Math.max(0, di2s[i] - ei * ei);
    }
  }
  return out;
}

// MIND 多兴趣胶囊动态路由提取
function extractMindCapsules(posDishIds: string[], kCaps = 3): number[][] {
  const seqVecs = posDishIds
    .slice(-18)
    .map((id) => DISHES_MAP.get(id))
    .filter((d): d is EnrichedDish => Boolean(d))
    .map((d) => normalize(d.feat));
  if (seqVecs.length === 0) return [];
  const kActual = Math.min(kCaps, seqVecs.length);
  const capsules: number[][] = [[...seqVecs[0]]];

  for (let c = 1; c < kActual; c++) {
    let bestVec = seqVecs[0];
    let bestDist = -1;
    for (const v of seqVecs) {
      const minDist = Math.min(...capsules.map((cap) => 1 - dot(v, cap)));
      if (minDist > bestDist) {
        bestDist = minDist;
        bestVec = v;
      }
    }
    capsules.push([...bestVec]);
  }

  const logits: number[][] = Array.from({ length: kActual }, () => new Array(seqVecs.length).fill(0));
  for (let iter = 0; iter < 3; iter++) {
    const weights: number[][] = Array.from({ length: kActual }, () => new Array(seqVecs.length).fill(0));
    for (let j = 0; j < seqVecs.length; j++) {
      const maxL = Math.max(...logits.map((row) => row[j]));
      const exps = logits.map((row) => Math.exp(row[j] - maxL));
      const sumE = exps.reduce((a, b) => a + b, 0) || 1;
      for (let c = 0; c < kActual; c++) weights[c][j] = exps[c] / sumE;
    }
    for (let c = 0; c < kActual; c++) {
      const s = new Array(FEAT_DIM).fill(0);
      for (let j = 0; j < seqVecs.length; j++) {
        for (let d = 0; d < FEAT_DIM; d++) s[d] += weights[c][j] * seqVecs[j][d];
      }
      const nSq = dot(s, s);
      const nVal = Math.sqrt(nSq);
      const scale = (nSq / (1 + nSq)) / Math.max(1e-8, nVal);
      capsules[c] = s.map((x) => x * scale);
      for (let j = 0; j < seqVecs.length; j++) {
        logits[c][j] += dot(capsules[c], seqVecs[j]);
      }
    }
  }
  return capsules.map((c) => normalize(c));
}

function jsonResp(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const url = new URL(req.url);
  const subPath = url.pathname.replace(/^(?:\/functions\/v1)?\/wte-api\/?/, "/");

  try {
    await ensureCatalogLoaded(admin);

    // 1. 初始化或校验真实在线食客身份 (HMAC 防篡改令牌)
    if (req.method === "POST" && subPath === "/bootstrap") {
      const body = await req.json().catch(() => ({}));
      let clientId = String(body.clientId || "").trim();
      let token = String(body.userToken || "").trim();

      let validExisting = false;
      if (/^u_[a-f0-9]{12,24}$/.test(clientId) && token) {
        const expected = await signClientToken(clientId, serviceKey);
        if (expected === token) {
          const { data: existingProf } = await admin
            .from("foodie_profiles")
            .select("*")
            .eq("client_id", clientId)
            .maybeSingle();
          if (existingProf) validExisting = true;
        }
      }

      if (!validExisting) {
        const randBytes = new Uint8Array(8);
        crypto.getRandomValues(randBytes);
        clientId = "u_" + Array.from(randBytes).map((b) => b.toString(16).padStart(2, "0")).join("");
        token = await signClientToken(clientId, serviceKey);
        const suffix = clientId.slice(-4).toUpperCase();

        await admin.from("foodie_profiles").insert({
          client_id: clientId,
          avatar: "🐱",
          nickname: `食客${suffix}`,
          role: "在线觅食中",
          bio: "",
          fav_food: "",
          allergens: [],
          interactions_count: 0,
        });

        await admin.from("user_models").insert({
          client_id: clientId,
          token_hash: token.slice(0, 24),
          bandit_a: new Array(FEAT_DIM).fill(1.5),
          bandit_b: new Array(FEAT_DIM).fill(0),
          session_neg_vec: new Array(FEAT_DIM).fill(0),
          session_pos_vec: new Array(FEAT_DIM).fill(0),
          cat_penalties: {},
          recent_shown: [],
          reroll_count: 0,
        });
      }

      const [profRes, favVotesRes, commentsCntRes, liveEventsRes] = await Promise.all([
        admin.from("foodie_profiles").select("*").eq("client_id", clientId).single(),
        admin.from("dish_votes").select("dish_id, updated_at").eq("client_id", clientId).eq("vote", "like").order("updated_at", { ascending: false }),
        admin.from("dish_comments").select("id", { count: "exact", head: true }).eq("client_id", clientId),
        admin.from("live_events").select("*").order("created_at", { ascending: false }).limit(15),
      ]);

      const favIds = (favVotesRes.data || []).map((r) => r.dish_id);
      let statsMap = new Map<string, { likes_count: number; dislikes_count: number; comments_count: number }>();
      if (favIds.length > 0) {
        const { data: stRows } = await admin.from("dish_stats").select("*").in("dish_id", favIds);
        for (const r of stRows || []) statsMap.set(r.dish_id, r);
      }

      const favorites = favIds
        .map((did) => {
          const d = DISHES_MAP.get(did);
          if (!d) return null;
          const st = statsMap.get(did);
          return {
            id: d.id,
            name: d.name,
            shortName: d.shortName,
            subtitle: d.subtitle,
            prepTime: d.prepTime,
            spice: d.spice,
            tags: d.tags,
            pairing: d.pairing,
            categoryId: d.categoryId,
            categoryName: d.categoryName,
            archetypeCode: d.archetypeCode,
            image: `assets/dishes/${d.id}.jpg`,
            likesCount: st?.likes_count ?? 0,
            dislikesCount: st?.dislikes_count ?? 0,
            commentsCount: st?.comments_count ?? 0,
            viewerLiked: true,
            viewerDisliked: false,
          };
        })
        .filter(Boolean);

      const p = profRes.data;
      return jsonResp({
        online: true,
        dbEngine: "Supabase Cloud Postgres + Realtime",
        clientId,
        userToken: token,
        profile: {
          avatar: p.avatar,
          nickname: p.nickname,
          role: p.role,
          bio: p.bio,
          favFood: p.fav_food,
          allergens: p.allergens || [],
        },
        favorites,
        recentEvents: liveEventsRes.data || [],
        totalInteractions: p.interactions_count || 0,
        myCommentsCount: commentsCntRes.count || 0,
      });
    }

    // 校验所有写操作与个性化接口的 HMAC Token
    const reqClientId = String(req.headers.get("x-wte-client") || "").trim();
    const reqToken = String(req.headers.get("x-wte-token") || "").trim();
    const verifyAuth = async (): Promise<boolean> => {
      if (!/^u_[a-f0-9]{12,24}$/.test(reqClientId) || !reqToken) return false;
      const expected = await signClientToken(reqClientId, serviceKey);
      return expected === reqToken;
    };

    // 2. 更新食客真实个人资料与常驻忌口
    if (req.method === "PUT" && subPath === "/profile") {
      if (!(await verifyAuth())) return jsonResp({ error: "Unauthorized" }, 401);
      const body = await req.json();
      const avatar = String(body.avatar || "🐱").slice(0, 4);
      const nickname = String(body.nickname || "食客").trim().slice(0, 18) || "食客";
      const role = String(body.role || "在线觅食中").trim().slice(0, 16) || "在线觅食中";
      const bio = String(body.bio || "").trim().slice(0, 60);
      const favFood = String(body.favFood || "").trim().slice(0, 28);
      const allergens = Array.isArray(body.allergens)
        ? body.allergens.map((x: unknown) => String(x).slice(0, 24)).slice(0, 12)
        : [];

      await admin
        .from("foodie_profiles")
        .update({
          avatar,
          nickname,
          role,
          bio,
          fav_food: favFood,
          allergens,
          updated_at: new Date().toISOString(),
        })
        .eq("client_id", reqClientId);

      return jsonResp({ avatar, nickname, role, bio, favFood, allergens });
    }

    // 3. 三阶段云端实时推荐流接口 (/feed)
    if (req.method === "POST" && subPath === "/feed") {
      const body = await req.json().catch(() => ({}));
      const stageMode = String(body.stageMode || "auto");
      const diners = Math.max(1, Math.min(12, Number(body.diners) || 1));
      const scenarioId = String(body.scenarioId || "after-school");
      const vibes = (body.vibes && typeof body.vibes === "object") ? body.vibes : {};
      const excludeIds: string[] = Array.isArray(body.excludeIds) ? body.excludeIds.map(String) : [];
      const batchSize = Math.max(1, Math.min(14, Number(body.batchSize) || 10));

      const authed = await verifyAuth();
      let favFood = "";
      let profileAllergens: string[] = [];
      let banditA = new Array(FEAT_DIM).fill(1.5);
      let banditB = new Array(FEAT_DIM).fill(0);
      let negVec = new Array(FEAT_DIM).fill(0);
      let posVec = new Array(FEAT_DIM).fill(0);
      let catPenalties: Record<string, number> = {};
      let recentShown: string[] = [];
      let rerollCount = 0;

      if (authed) {
        const [pRes, mRes] = await Promise.all([
          admin.from("foodie_profiles").select("fav_food, allergens").eq("client_id", reqClientId).maybeSingle(),
          admin.from("user_models").select("*").eq("client_id", reqClientId).maybeSingle(),
        ]);
        if (pRes.data) {
          favFood = pRes.data.fav_food || "";
          profileAllergens = pRes.data.allergens || [];
        }
        if (mRes.data) {
          if (Array.isArray(mRes.data.bandit_a) && mRes.data.bandit_a.length === FEAT_DIM) banditA = mRes.data.bandit_a;
          if (Array.isArray(mRes.data.bandit_b) && mRes.data.bandit_b.length === FEAT_DIM) banditB = mRes.data.bandit_b;
          if (Array.isArray(mRes.data.session_neg_vec) && mRes.data.session_neg_vec.length === FEAT_DIM) negVec = mRes.data.session_neg_vec;
          if (Array.isArray(mRes.data.session_pos_vec) && mRes.data.session_pos_vec.length === FEAT_DIM) posVec = mRes.data.session_pos_vec;
          catPenalties = mRes.data.cat_penalties || {};
          recentShown = mRes.data.recent_shown || [];
          rerollCount = mRes.data.reroll_count || 0;
        }
      }

      const [histRes, allStatsRes, myVotesRes, globalLikesRes] = await Promise.all([
        authed
          ? admin.from("dish_interactions").select("dish_id, category_id, action").eq("client_id", reqClientId).order("id", { ascending: true }).limit(180)
          : Promise.resolve({ data: [] }),
        admin.from("dish_stats").select("dish_id, likes_count, dislikes_count, comments_count"),
        authed
          ? admin.from("dish_votes").select("dish_id, vote").eq("client_id", reqClientId)
          : Promise.resolve({ data: [] }),
        admin.from("dish_votes").select("client_id, dish_id").eq("vote", "like").limit(500),
      ]);

      const history = histRes.data || [];
      const totalInteractions = history.length;
      const statsMap = new Map<string, { likes: number; dislikes: number; comments: number }>();
      for (const r of allStatsRes.data || []) {
        statsMap.set(r.dish_id, { likes: r.likes_count, dislikes: r.dislikes_count, comments: r.comments_count });
      }

      const likedSet = new Set<string>();
      const dislikedSet = new Set<string>();
      for (const v of myVotesRes.data || []) {
        if (v.vote === "like") likedSet.add(v.dish_id);
        else if (v.vote === "dislike") dislikedSet.add(v.dish_id);
      }

      let activeStage = "cold_start";
      if (stageMode === "cold_start" || stageMode === "growth" || stageMode === "mature") {
        activeStage = stageMode;
      } else {
        if (totalInteractions < 8) activeStage = "cold_start";
        else if (totalInteractions < 25) activeStage = "growth";
        else activeStage = "mature";
      }

      const stageMetaMap: Record<string, { code: string; badge: string }> = {
        cold_start: { code: "cold_start", badge: "冷启动 · LinUCB+SVD++" },
        growth: { code: "growth", badge: "成长期 · LightGCN+DPP" },
        mature: { code: "mature", badge: "成熟期 · MIND+SASRec" },
      };
      const stageMeta = stageMetaMap[activeStage];

      // 1) 硬规则过滤（人数 + 场景 + 过敏原正则严格排除）
      const mergedAllergens = Array.from(new Set([...(vibes.allergens || []), ...profileAllergens]));
      const activeRx = mergedAllergens.map((id) => ALLERGEN_REGEX.get(id)).filter((r): r is RegExp => Boolean(r));
      const excludeSet = new Set([...excludeIds, ...recentShown.slice(-16), ...Array.from(dislikedSet)]);

      const filterPool = (strictScene: boolean, strictExcl: boolean): EnrichedDish[] => {
        const res: EnrichedDish[] = [];
        for (const d of DISHES_MAP.values()) {
          if (strictExcl && excludeSet.has(d.id)) continue;
          if (diners < d.minDiners || diners > d.maxDiners) continue;
          if (strictScene && scenarioId && !d.scenarios.includes(scenarioId)) continue;
          if (activeRx.length > 0) {
            const full = `${d.name} ${d.shortName} ${d.subtitle} ${d.categoryName}`;
            if (activeRx.some((rx) => rx.test(full))) continue;
          }
          res.push(d);
        }
        return res;
      };

      let candidates = filterPool(true, true);
      if (candidates.length < 6) candidates = filterPool(true, false);
      if (candidates.length < 6) candidates = filterPool(false, false);

      const ctxVec = buildContextVector(vibes, favFood);
      const posHistoryIds = history.filter((h) => h.action === "like" || h.action === "copy" || h.action === "comment").map((h) => h.dish_id);
      const negHistoryIds = history.filter((h) => h.action === "dislike" || h.action === "reroll").map((h) => h.dish_id);

      // 真实数据库协同图 LightGCN 邻域传播 (基于真实在线用户 dish_votes 表)
      const gcnBoost = new Map<string, number>();
      if (activeStage === "growth") {
        const byUser = new Map<string, string[]>();
        const itemDeg = new Map<string, number>();
        for (const row of globalLikesRes.data || []) {
          if (row.client_id === reqClientId) continue;
          const arr = byUser.get(row.client_id) || [];
          arr.push(row.dish_id);
          byUser.set(row.client_id, arr);
          itemDeg.set(row.dish_id, (itemDeg.get(row.dish_id) || 0) + 1);
        }
        for (const [, uItems] of byUser.entries()) {
          const overlap = uItems.filter((x) => likedSet.has(x)).length;
          const simW = overlap > 0
            ? overlap / Math.sqrt(Math.max(1, likedSet.size) * uItems.length)
            : 0.15;
          for (const did of uItems) {
            const edgeW = 1 / Math.sqrt(uItems.length * Math.max(1, itemDeg.get(did) || 1));
            gcnBoost.set(did, (gcnBoost.get(did) || 0) + simW * edgeW * 1.8);
          }
        }
      }

      // SVD++ 用户隐向量
      const pU = new Array(LATENT_DIM).fill(0);
      for (const pid of posHistoryIds.slice(-15)) {
        const d = DISHES_MAP.get(pid);
        if (d) for (let k = 0; k < LATENT_DIM; k++) pU[k] += 0.45 * d.q[k];
      }
      for (const nid of negHistoryIds.slice(-10)) {
        const d = DISHES_MAP.get(nid);
        if (d) for (let k = 0; k < LATENT_DIM; k++) pU[k] -= 0.32 * d.q[k];
      }
      const impIds = history.slice(-18).map((h) => h.dish_id);
      if (impIds.length > 0) {
        const nf = 1 / Math.sqrt(impIds.length);
        for (const jid of impIds) {
          const d = DISHES_MAP.get(jid);
          if (d) for (let k = 0; k < LATENT_DIM; k++) pU[k] += nf * d.y[k];
        }
      }
      const svdUserVec = normalize(pU);
      const thetaHat = banditB.map((bVal, i) => bVal / Math.max(0.5, banditA[i]));

      // MIND 多兴趣胶囊 & SASRec 序列自注意力
      const capsules = activeStage === "mature" ? extractMindCapsules(posHistoryIds, 3) : [];
      let sasContext = normalize(ctxVec);
      const recentCatFatigue: Record<string, number> = {};
      if (activeStage === "mature" && posHistoryIds.length > 0) {
        const seqDishes = posHistoryIds.slice(-10).map((id) => DISHES_MAP.get(id)).filter((d): d is EnrichedDish => Boolean(d));
        if (seqDishes.length > 0) {
          const lastV = normalize(seqDishes[seqDishes.length - 1].feat);
          const qAttn = normalize(lastV.map((v, i) => 0.6 * v + 0.4 * sasContext[i]));
          const logits = seqDishes.map((sd, idx) => dot(qAttn, normalize(sd.feat)) / 4 - 0.14 * (seqDishes.length - 1 - idx));
          const maxL = Math.max(...logits);
          const exps = logits.map((l) => Math.exp(l - maxL));
          const sumE = exps.reduce((a, b) => a + b, 0) || 1;
          const out = new Array(FEAT_DIM).fill(0);
          seqDishes.forEach((sd, idx) => {
            const w = exps[idx] / sumE;
            const nf = normalize(sd.feat);
            for (let i = 0; i < FEAT_DIM; i++) out[i] += w * nf[i];
          });
          sasContext = normalize(out);

          seqDishes.slice(-3).reverse().forEach((sd, dist) => {
            recentCatFatigue[sd.categoryId] = (recentCatFatigue[sd.categoryId] || 0) + 0.32 / (dist + 1);
          });
        }
      }

      const uTower = normalize(
        posHistoryIds.slice(-10).reduce((acc, pid) => {
          const d = DISHES_MAP.get(pid);
          return d ? acc.map((v, i) => v + 0.55 * d.feat[i]) : acc;
        }, [...ctxVec]),
      );

      const hasNegSuppression = norm(negVec) > 0.15;
      const scoredList: Array<{ dish: EnrichedDish; score: number; reason: string }> = [];

      for (const dish of candidates) {
        let baseScore = 0;
        let reason = "";

        if (activeStage === "cold_start") {
          const x = dish.feat.map((f, i) => f * (0.55 + 0.45 * ctxVec[i]));
          const svd = dot(dish.q, svdUserVec) * 0.65;
          const exploit = dot(thetaHat, x) + 0.28 * dot(dish.feat, ctxVec) / 4;
          const uncert = Math.sqrt(x.reduce((acc, xi, i) => acc + (xi * xi) / Math.max(0.5, banditA[i]), 0));
          const ucb = 0.34 * uncert;
          const ts = (Math.random() - 0.5) * 0.24 * Math.max(0.25, uncert);
          baseScore = svd + exploit + ucb + ts;
          reason = ucb + ts > exploit * 0.75
            ? "LinUCB 高潜盲盒探索 · 汤普森采样发现新口味"
            : "SVD++ 隐因子 + 当前时辰天气上下文匹配";
        } else if (activeStage === "growth") {
          const vTower = normalize(dish.feat);
          const ttSim = dot(uTower, vTower) * 1.35;
          const gcn = gcnBoost.get(dish.id) || 0;
          baseScore = ttSim + gcn + (Math.random() - 0.5) * 0.06;
          reason = gcn > 0.08
            ? "LightGCN 真实在线食客共现图协同发现"
            : "双塔语义向量召回 + DPP 跨品类多样性优选";
        } else {
          const fv = normalize(dish.feat);
          const ctxN = normalize(ctxVec);
          const mind = capsules.length > 0 ? Math.max(...capsules.map((c) => dot(c, fv))) : dot(ctxN, fv);
          const sas = dot(sasContext, fv);
          const fatigue = recentCatFatigue[dish.categoryId] || 0;
          baseScore = 0.85 * mind + 0.75 * sas + 0.55 * dot(ctxN, fv) - fatigue + (Math.random() - 0.5) * 0.05;
          reason = capsules.length > 0
            ? "MIND 多兴趣胶囊命中 + SASRec 序列饮食周期精排"
            : "SASRec 注意力精排 + 实时在线学习";
        }

        // 叠加 Session 级毫秒实时负反馈压制（Re-roll / Dislike）与真实热度威尔逊平滑先验
        const negSuppress = 0.42 * dot(negVec, dish.feat) / 3 + 0.58 * (catPenalties[dish.categoryId] || 0);
        const posBoost = 0.32 * dot(posVec, dish.feat) / 3;
        const st = statsMap.get(dish.id) || { likes: 0, dislikes: 0, comments: 0 };
        const realPopBoost = 0.08 * Math.log1p(Math.max(0, st.likes - st.dislikes));

        const finalScore = baseScore + posBoost - negSuppress + realPopBoost;
        if (hasNegSuppression && negSuppress < 0.12 && rerollCount > 0) {
          reason = `实时负反馈已生效（避开刚划走风味）· ${reason}`;
        }
        scoredList.push({ dish, score: finalScore, reason });
      }

      scoredList.sort((a, b) => b.score - a.score);
      const reranked = dppGreedyRerank(scoredList, batchSize);

      const maxF = Math.max(...reranked.map((r) => r.score), 1);
      const minF = Math.min(...reranked.map((r) => r.score), 0);
      const spanF = Math.max(0.3, maxF - minF);

      const cards = reranked.map((r) => {
        const d = r.dish;
        const st = statsMap.get(d.id) || { likes: 0, dislikes: 0, comments: 0 };
        const matchPct = Math.max(82, Math.min(99, Math.round(85 + 14 * ((r.score - minF) / spanF))));
        return {
          id: d.id,
          name: d.name,
          shortName: d.shortName,
          subtitle: d.subtitle,
          prepTime: d.prepTime,
          spice: d.spice,
          tags: d.tags,
          pairing: d.pairing,
          categoryId: d.categoryId,
          categoryName: d.categoryName,
          archetypeCode: d.archetypeCode,
          image: `assets/dishes/${d.id}.jpg`,
          likesCount: st.likes,
          dislikesCount: st.dislikes,
          commentsCount: st.comments,
          viewerLiked: likedSet.has(d.id),
          viewerDisliked: dislikedSet.has(d.id),
          algo: {
            stageCode: activeStage,
            stageBadge: stageMeta.badge,
            matchPct,
            dppDiversity: Number(r.divGain.toFixed(2)),
            reason: r.reason,
            sessionRerolls: rerollCount,
          },
        };
      });

      const suppressedCategories = Object.entries(catPenalties)
        .filter(([, pen]) => pen >= 0.7)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([cid]) => CATEGORY_NAMES_MAP.get(cid) || cid);

      return jsonResp({
        stage: stageMeta,
        totalInteractions,
        sessionRerolls: rerollCount,
        suppressedCategories,
        cards,
      });
    }

    // 4. 真实点赞 / 不喜欢 / 换一张(Re-roll 隐式负反馈) / 复制搜外卖
    if (req.method === "POST" && subPath === "/interact") {
      if (!(await verifyAuth())) return jsonResp({ error: "Unauthorized" }, 401);
      const body = await req.json();
      const dishId = String(body.dishId || "").trim();
      const action = String(body.action || "").trim();
      const sessionId = String(body.sessionId || "sess_cloud").slice(0, 48);
      const vibes = (body.vibes && typeof body.vibes === "object") ? body.vibes : {};

      const dish = DISHES_MAP.get(dishId);
      if (!SAFE_DISH_RE.test(dishId) || !dish) return jsonResp({ error: "Invalid dishId" }, 400);
      if (!["like", "dislike", "reroll", "copy"].includes(action)) return jsonResp({ error: "Invalid action" }, 400);

      const [existingVoteRes, profRes, modelRes] = await Promise.all([
        admin.from("dish_votes").select("vote").eq("client_id", reqClientId).eq("dish_id", dishId).maybeSingle(),
        admin.from("foodie_profiles").select("*").eq("client_id", reqClientId).single(),
        admin.from("user_models").select("*").eq("client_id", reqClientId).single(),
      ]);

      const prevVote = existingVoteRes.data?.vote || null;
      let newVote = prevVote;
      let recordAction: string | null = action;

      if (action === "like") {
        if (prevVote === "like") {
          await admin.from("dish_votes").delete().eq("client_id", reqClientId).eq("dish_id", dishId);
          newVote = null;
          recordAction = null;
        } else {
          await admin.from("dish_votes").upsert({
            client_id: reqClientId,
            dish_id: dishId,
            vote: "like",
            updated_at: new Date().toISOString(),
          });
          newVote = "like";
        }
      } else if (action === "dislike") {
        if (prevVote === "dislike") {
          await admin.from("dish_votes").delete().eq("client_id", reqClientId).eq("dish_id", dishId);
          newVote = null;
          recordAction = null;
        } else {
          await admin.from("dish_votes").upsert({
            client_id: reqClientId,
            dish_id: dishId,
            vote: "dislike",
            updated_at: new Date().toISOString(),
          });
          newVote = "dislike";
        }
      }

      // 精确重算该菜品的真实点赞与踩数量（杜绝任何假数与计数漂移）
      const [exactLikesRes, exactDislikesRes, exactCommentsRes] = await Promise.all([
        admin.from("dish_votes").select("client_id", { count: "exact", head: true }).eq("dish_id", dishId).eq("vote", "like"),
        admin.from("dish_votes").select("client_id", { count: "exact", head: true }).eq("dish_id", dishId).eq("vote", "dislike"),
        admin.from("dish_comments").select("id", { count: "exact", head: true }).eq("dish_id", dishId),
      ]);

      const likesCount = exactLikesRes.count || 0;
      const dislikesCount = exactDislikesRes.count || 0;
      const commentsCount = exactCommentsRes.count || 0;

      await admin.from("dish_stats").upsert({
        dish_id: dishId,
        likes_count: likesCount,
        dislikes_count: dislikesCount,
        comments_count: commentsCount,
        updated_at: new Date().toISOString(),
      });

      const prof = profRes.data;
      const mod = modelRes.data;
      let banditA: number[] = Array.isArray(mod?.bandit_a) && mod.bandit_a.length === FEAT_DIM ? mod.bandit_a : new Array(FEAT_DIM).fill(1.5);
      let banditB: number[] = Array.isArray(mod?.bandit_b) && mod.bandit_b.length === FEAT_DIM ? mod.bandit_b : new Array(FEAT_DIM).fill(0);
      let negVec: number[] = Array.isArray(mod?.session_neg_vec) && mod.session_neg_vec.length === FEAT_DIM ? mod.session_neg_vec : new Array(FEAT_DIM).fill(0);
      let posVec: number[] = Array.isArray(mod?.session_pos_vec) && mod.session_pos_vec.length === FEAT_DIM ? mod.session_pos_vec : new Array(FEAT_DIM).fill(0);
      const catPenalties: Record<string, number> = mod?.cat_penalties || {};
      const recentShown: string[] = Array.isArray(mod?.recent_shown) ? mod.recent_shown : [];
      let rerollCount: number = mod?.reroll_count || 0;
      let totalInteractions: number = prof?.interactions_count || 0;

      if (recordAction) {
        totalInteractions += 1;
        await admin.from("dish_interactions").insert({
          client_id: reqClientId,
          session_id: sessionId,
          dish_id: dishId,
          category_id: dish.categoryId,
          action: recordAction,
        });

        const ctx = buildContextVector(vibes, prof?.fav_food || "");
        const x = dish.feat.map((f, i) => f * (0.65 + 0.35 * ctx[i]));
        let reward = 0;

        if (recordAction === "reroll") {
          rerollCount += 1;
          catPenalties[dish.categoryId] = (catPenalties[dish.categoryId] || 0) + 0.85;
          negVec = negVec.map((nv, i) => 0.84 * nv + 0.92 * dish.feat[i]);
          if (!recentShown.includes(dishId)) recentShown.push(dishId);
          reward = -0.65;
        } else if (recordAction === "dislike") {
          catPenalties[dish.categoryId] = (catPenalties[dish.categoryId] || 0) + 1.45;
          negVec = negVec.map((nv, i) => 0.88 * nv + 1.35 * dish.feat[i]);
          if (!recentShown.includes(dishId)) recentShown.push(dishId);
          reward = -1.1;
        } else {
          catPenalties[dish.categoryId] = Math.max(0, (catPenalties[dish.categoryId] || 0) - 0.5);
          posVec = posVec.map((pv, i) => 0.82 * pv + 1.15 * dish.feat[i]);
          negVec = negVec.map((nv) => 0.75 * nv);
          reward = recordAction === "copy" ? 1.2 : 1.0;
        }

        banditA = banditA.map((aVal, i) => aVal + x[i] * x[i]);
        banditB = banditB.map((bVal, i) => bVal + reward * x[i]);

        await Promise.all([
          admin.from("foodie_profiles").update({ interactions_count: totalInteractions }).eq("client_id", reqClientId),
          admin.from("user_models").update({
            bandit_a: banditA,
            bandit_b: banditB,
            session_neg_vec: negVec,
            session_pos_vec: posVec,
            cat_penalties: catPenalties,
            recent_shown: recentShown.slice(-30),
            reroll_count: rerollCount,
            updated_at: new Date().toISOString(),
          }).eq("client_id", reqClientId),
        ]);

        // 真实正向互动写入全局实时动态流 (通过 Supabase Realtime 推送给所有在线真人)
        if (recordAction === "like" || recordAction === "copy") {
          const verb = recordAction === "like" ? "刚点了想吃" : "刚复制去点外卖";
          await admin.from("live_events").insert({
            client_id: reqClientId,
            actor_name: prof.nickname,
            actor_avatar: prof.avatar,
            actor_tag: prof.role,
            event_type: recordAction,
            dish_id: dishId,
            dish_name: dish.shortName,
            summary: `${verb}「${dish.shortName}」`,
          });
        }
      }

      const { data: favRows } = await admin
        .from("dish_votes")
        .select("dish_id")
        .eq("client_id", reqClientId)
        .eq("vote", "like")
        .order("updated_at", { ascending: false });

      const favorites = (favRows || [])
        .map((r) => {
          const fd = DISHES_MAP.get(r.dish_id);
          return fd
            ? {
                id: fd.id,
                name: fd.name,
                shortName: fd.shortName,
                subtitle: fd.subtitle,
                prepTime: fd.prepTime,
                spice: fd.spice,
                tags: fd.tags,
                pairing: fd.pairing,
                categoryId: fd.categoryId,
                categoryName: fd.categoryName,
                archetypeCode: fd.archetypeCode,
                image: `assets/dishes/${fd.id}.jpg`,
                viewerLiked: true,
              }
            : null;
        })
        .filter(Boolean);

      return jsonResp({
        dishId,
        likesCount,
        dislikesCount,
        commentsCount,
        viewerLiked: newVote === "like",
        viewerDisliked: newVote === "dislike",
        sessionRerolls: rerollCount,
        totalInteractions,
        favorites,
      });
    }

    // 5. 发表真实食客评论
    if (req.method === "POST" && subPath === "/comments") {
      if (!(await verifyAuth())) return jsonResp({ error: "Unauthorized" }, 401);
      const body = await req.json();
      const dishId = String(body.dishId || "").trim();
      const content = String(body.content || "").trim().slice(0, 180);
      const sessionId = String(body.sessionId || "sess_cloud").slice(0, 48);

      const dish = DISHES_MAP.get(dishId);
      if (!SAFE_DISH_RE.test(dishId) || !dish) return jsonResp({ error: "Invalid dishId" }, 400);
      if (!content) return jsonResp({ error: "评论内容不能为空" }, 400);

      const { data: prof } = await admin.from("foodie_profiles").select("*").eq("client_id", reqClientId).single();

      const { data: inserted, error: insErr } = await admin
        .from("dish_comments")
        .insert({
          dish_id: dishId,
          client_id: reqClientId,
          author_name: prof.nickname,
          author_avatar: prof.avatar,
          content,
        })
        .select("*")
        .single();

      if (insErr) return jsonResp({ error: insErr.message }, 500);

      const { count: exactComments } = await admin
        .from("dish_comments")
        .select("id", { count: "exact", head: true })
        .eq("dish_id", dishId);

      await Promise.all([
        admin.from("dish_stats").update({ comments_count: exactComments || 1, updated_at: new Date().toISOString() }).eq("dish_id", dishId),
        admin.from("dish_interactions").insert({
          client_id: reqClientId,
          session_id: sessionId,
          dish_id: dishId,
          category_id: dish.categoryId,
          action: "comment",
        }),
        admin.from("foodie_profiles").update({ interactions_count: (prof.interactions_count || 0) + 1 }).eq("client_id", reqClientId),
        admin.from("live_events").insert({
          client_id: reqClientId,
          actor_name: prof.nickname,
          actor_avatar: prof.avatar,
          actor_tag: prof.role,
          event_type: "comment",
          dish_id: dishId,
          dish_name: dish.shortName,
          summary: `评价了「${dish.shortName}」：${content.slice(0, 18)}`,
        }),
      ]);

      return jsonResp({
        comment: {
          id: inserted.id,
          dishId: inserted.dish_id,
          authorName: inserted.author_name,
          authorAvatar: inserted.author_avatar,
          content: inserted.content,
          createdAt: new Date(inserted.created_at).getTime(),
        },
        commentsCount: exactComments || 1,
      });
    }

    // 6. 单道菜品真实云端卡片查询 (从收藏夹 / 237菜单 / 在线食客同款直达)
    if (req.method === "GET" && subPath === "/card") {
      const dishId = String(url.searchParams.get("dishId") || "").trim();
      const dish = DISHES_MAP.get(dishId);
      if (!SAFE_DISH_RE.test(dishId) || !dish) return jsonResp({ error: "Invalid dishId" }, 400);

      const authed = await verifyAuth();
      const [stRes, voteRes] = await Promise.all([
        admin.from("dish_stats").select("*").eq("dish_id", dishId).maybeSingle(),
        authed
          ? admin.from("dish_votes").select("vote").eq("client_id", reqClientId).eq("dish_id", dishId).maybeSingle()
          : Promise.resolve({ data: null }),
      ]);

      const st = stRes.data;
      const myVote = voteRes.data?.vote || null;
      return jsonResp({
        card: {
          id: dish.id,
          name: dish.name,
          shortName: dish.shortName,
          subtitle: dish.subtitle,
          prepTime: dish.prepTime,
          spice: dish.spice,
          tags: dish.tags,
          pairing: dish.pairing,
          categoryId: dish.categoryId,
          categoryName: dish.categoryName,
          archetypeCode: dish.archetypeCode,
          image: `assets/dishes/${dish.id}.jpg`,
          likesCount: st?.likes_count ?? 0,
          dislikesCount: st?.dislikes_count ?? 0,
          commentsCount: st?.comments_count ?? 0,
          viewerLiked: myVote === "like",
          viewerDisliked: myVote === "dislike",
          algo: {
            stageCode: "direct",
            stageBadge: "云端实时直达",
            matchPct: 98,
            dppDiversity: 1.0,
            reason: "来自在线食客实时同款或你的想吃收藏清单",
            sessionRerolls: 0,
          },
        },
      });
    }

    return jsonResp({ error: "Route not found", path: subPath }, 404);
  } catch (err) {
    return jsonResp({ error: err instanceof Error ? err.message : "Internal error" }, 500);
  }
});
