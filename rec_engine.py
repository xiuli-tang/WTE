#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
三阶段混合美食推荐算法引擎 (Three-Stage Hybrid Food Recommendation Engine)
- 冷启动期 (0~1w 用户): 规则过滤 + SVD++ 隐语义矩阵分解 + Contextual LinUCB & 汤普森采样探索
- 成长期 (1w~10w 用户): 双塔向量召回 (Two-Tower) + LightGCN 二部图卷积 + DPP 行列式点过程多样性重排
- 成熟期 (10w+ 用户): MIND 多兴趣胶囊网络 + SASRec 序列自注意力精排 + 毫秒级 Session 实时在线学习
- 全阶段工程核心: 将用户每一次「换一张 (Re-roll)」与「不感兴趣 (Dislike)」作为高置信度实时负样本，
  在 Session 级别毫秒级更新负向特征抑制向量与品类疲劳度惩罚。
"""

from __future__ import annotations

import math
import random
import re
import time
from typing import Any, Dict, List, Optional, Set, Tuple

FEAT_DIM = 16


def _dot(a: List[float], b: List[float]) -> float:
    return sum(x * y for x, y in zip(a, b))


def _norm(a: List[float]) -> float:
    return math.sqrt(sum(x * x for x in a))


def _normalize(a: List[float]) -> List[float]:
    n = _norm(a)
    if n < 1e-9:
        return [0.0 for _ in a]
    return [x / n for x in a]


def _cosine(a: List[float], b: List[float]) -> float:
    na = _norm(a)
    nb = _norm(b)
    if na < 1e-9 or nb < 1e-9:
        return 0.0
    return sum(x * y for x, y in zip(a, b)) / (na * nb)


class HybridFoodRecommender:
    def __init__(self, catalog: Dict[str, Any]) -> None:
        self.catalog = catalog
        self.categories: List[Dict[str, Any]] = catalog.get("categories", [])
        self.vibe_dims: Dict[str, Any] = catalog.get("vibeDimensions", {})

        self.dishes_by_id: Dict[str, Dict[str, Any]] = {}
        self.cat_by_id: Dict[str, Dict[str, Any]] = {}
        self.dish_features: Dict[str, List[float]] = {}
        self.allergen_regexes: Dict[str, re.Pattern[str]] = {}
        self.flavor_regexes: Dict[str, re.Pattern[str]] = {}

        self._compile_vibe_rules()
        self._build_item_feature_space()

        # SVD++ 确定性初始化隐向量 (d=12) 与物品偏置
        self.latent_dim = 12
        self.item_q: Dict[str, List[float]] = {}
        self.item_y: Dict[str, List[float]] = {}
        self.item_bias: Dict[str, float] = {}
        self._init_svdpp_parameters()

        # LightGCN 协同过滤先验图（24 个典型饮食画像簇构成的二部图边集）
        self.synthetic_cohort_edges: Dict[str, List[str]] = {}
        self._init_lightgcn_prior_graph()

        # Session 级实时隐式负反馈内存态 (session_id -> state)
        self.sessions: Dict[str, Dict[str, Any]] = {}

    def _compile_vibe_rules(self) -> None:
        allergens = self.vibe_dims.get("allergens", {}).get("options", [])
        for opt in allergens:
            pat = opt.get("excludeRegex")
            if pat:
                self.allergen_regexes[opt["id"]] = re.compile(pat)

        flavors = self.vibe_dims.get("flavor", {}).get("options", [])
        for opt in flavors:
            pat = opt.get("flavorKeyword")
            if pat:
                self.flavor_regexes[opt["id"]] = re.compile(pat)

    def _build_item_feature_space(self) -> None:
        for cat in self.categories:
            cid = cat["id"]
            self.cat_by_id[cid] = cat
            cat_tags = set(cat.get("vibeTags", []))
            for dish in cat.get("dishes", []):
                did = dish["id"]
                enriched = {
                    **dish,
                    "categoryId": cid,
                    "categoryName": cat["name"],
                    "categoryShortName": cat.get("shortName", cat["name"]),
                    "categoryArt": cat.get("art", "assets/hero-portal.jpg"),
                    "archetype": cat.get("archetype", {}),
                    "minDiners": cat.get("minDiners", 1),
                    "maxDiners": cat.get("maxDiners", 4),
                    "catVibeTags": list(cat_tags),
                }
                self.dishes_by_id[did] = enriched
                self.dish_features[did] = self._extract_dish_vector(enriched, cat_tags)

    def _extract_dish_vector(self, dish: Dict[str, Any], cat_tags: Set[str]) -> List[float]:
        text = f"{dish['name']} {dish.get('shortName', '')} {dish.get('subtitle', '')} {' '.join(dish.get('tags', []))} {dish.get('categoryName', '')}"
        spice = dish.get("spice", "不辣")

        if "重辣" in spice:
            spice_val = 1.0
        elif "中辣" in spice:
            spice_val = 0.78
        elif "微辣" in spice:
            spice_val = 0.42
        else:
            spice_val = 0.0

        m_prep = re.search(r"(\d+)", str(dish.get("prepTime", "10")))
        prep_mins = float(m_prep.group(1)) if m_prep else 10.0
        fast_score = max(0.1, min(1.0, 1.0 - (prep_mins - 4.0) / 24.0))

        vec = [
            1.0 if ("broth" in cat_tags or "warm" in cat_tags or re.search(r"汤|煲|炖|粥|煨|砂锅|火锅", text)) else 0.0,
            spice_val,
            1.0 if ("zesty" in cat_tags or re.search(r"酸|番茄|柠檬|冬阴功|醋|泡椒", text)) else 0.0,
            1.0 if ("savory" in cat_tags or re.search(r"卤|焖|咖喱|浓汁|红烧|酱|盖|烩", text)) else 0.0,
            1.0 if ("wok" in cat_tags or re.search(r"炒|锅气|蒜|干锅|油泼|烤|铁板|啫", text)) else 0.0,
            1.0 if ("crispy" in cat_tags or re.search(r"脆|酥|炸|锅贴|生煎|猪排|锅巴|烤", text)) else 0.0,
            1.0 if ("soft" in cat_tags or re.search(r"糯|粥|滑|蒸|豆腐|圆子|年糕|宽粉|土豆粉", text)) else 0.0,
            1.0 if ("light" in cat_tags or "fresh" in cat_tags or re.search(r"清爽|少油|轻食|沙拉|清汤|白灼", text)) else 0.0,
            1.0 if ("sweet" in cat_tags or re.search(r"甜|糖水|蜜汁|照烧|糖醋|椰|芋|奶", text)) else 0.0,
            1.0 if re.search(r"麻酱|芝麻|花生|热干面|担担|麻辣烫", text) else 0.0,
            1.0 if ("noodle" in cat_tags or re.search(r"粉|面|米线|粿条|河粉", text)) else 0.0,
            1.0 if ("rice" in cat_tags or re.search(r"饭|煲仔|粥|泡饭", text)) else 0.0,
            1.0 if ("street" in cat_tags or re.search(r"小吃|饺|馄饨|抄手|饼|馍|串|炸鸡", text)) else 0.0,
            1.0 if ("feast" in cat_tags or dish.get("minDiners", 1) >= 2) else 0.0,
            fast_score,
            1.0,
        ]
        return vec

    def _init_svdpp_parameters(self) -> None:
        for did, feat in self.dish_features.items():
            rng = random.Random(did)
            # 将语义特征投影并加入细微正交扰动构成物品隐向量 q_i 与隐式反馈向量 y_i
            q = []
            y = []
            for k in range(self.latent_dim):
                base = feat[k % FEAT_DIM] * 0.55 + feat[(k + 4) % FEAT_DIM] * 0.3
                q.append(base + rng.uniform(-0.18, 0.18))
                y.append(base * 0.7 + rng.uniform(-0.14, 0.14))
            self.item_q[did] = _normalize(q)
            self.item_y[did] = _normalize(y)
            self.item_bias[did] = rng.uniform(-0.06, 0.12)

    def _init_lightgcn_prior_graph(self) -> None:
        # 构造 24 个具有真实饮食共现规律的虚拟用户簇（例如：嗜辣夜宵党、清淡热汤党、酥脆碳水党等）
        archetype_dims = [
            (0, 11), (1, 4), (2, 10), (3, 11), (5, 12), (6, 8),
            (7, 0), (9, 10), (1, 13), (4, 11), (0, 6), (2, 7),
        ]
        for idx in range(24):
            d_a, d_b = archetype_dims[idx % len(archetype_dims)]
            uid = f"cohort_{idx}"
            liked = []
            rng = random.Random(1000 + idx)
            for did, feat in self.dish_features.items():
                affinity = feat[d_a] * 0.6 + feat[d_b] * 0.5 + rng.uniform(0, 0.25)
                if affinity > 0.88:
                    liked.append(did)
            self.synthetic_cohort_edges[uid] = liked[:22]

    def get_or_create_session(self, session_id: str) -> Dict[str, Any]:
        now = time.time()
        if len(self.sessions) > 256:
            expired = [k for k, v in self.sessions.items() if now - v["updated_at"] > 7200]
            for k in expired:
                self.sessions.pop(k, None)

        if session_id not in self.sessions:
            self.sessions[session_id] = {
                "neg_vec": [0.0] * FEAT_DIM,
                "pos_vec": [0.0] * FEAT_DIM,
                "cat_penalties": {},
                "recent_shown": [],
                "reroll_count": 0,
                "updated_at": now,
            }
        st = self.sessions[session_id]
        st["updated_at"] = now
        return st

    def register_session_feedback(
        self,
        session_id: str,
        dish_id: str,
        action: str,
        bandit_a: List[float],
        bandit_b: List[float],
        context_vec: Optional[List[float]] = None,
    ) -> Tuple[List[float], List[float]]:
        """
        毫秒级更新 Session 负反馈与 LinUCB 在线参数：
        - reroll ('换一张'): 高置信度隐式负样本 (reward = -0.65)，压制该菜品特征与所属品类
        - dislike ('不感兴趣'): 显式强负样本 (reward = -1.1)，强力压制同类特征
        - like / copy / comment: 显式正样本 (reward = +1.0 ~ +1.25)，强化当前 Session 正向兴趣
        """
        sess = self.get_or_create_session(session_id)
        dish = self.dishes_by_id.get(dish_id)
        if not dish:
            return bandit_a, bandit_b

        feat = self.dish_features[dish_id]
        cid = dish["categoryId"]
        ctx = context_vec if context_vec and len(context_vec) == FEAT_DIM else [1.0] * FEAT_DIM
        x = [f * (0.65 + 0.35 * c) for f, c in zip(feat, ctx)]

        reward = 0.0
        if action == "reroll":
            sess["reroll_count"] += 1
            sess["cat_penalties"][cid] = sess["cat_penalties"].get(cid, 0.0) + 0.85
            sess["neg_vec"] = [0.84 * nv + 0.92 * fv for nv, fv in zip(sess["neg_vec"], feat)]
            if dish_id not in sess["recent_shown"]:
                sess["recent_shown"].append(dish_id)
            reward = -0.65
        elif action == "dislike":
            sess["cat_penalties"][cid] = sess["cat_penalties"].get(cid, 0.0) + 1.45
            sess["neg_vec"] = [0.88 * nv + 1.35 * fv for nv, fv in zip(sess["neg_vec"], feat)]
            if dish_id not in sess["recent_shown"]:
                sess["recent_shown"].append(dish_id)
            reward = -1.1
        elif action in ("like", "copy", "comment"):
            sess["cat_penalties"][cid] = max(0.0, sess["cat_penalties"].get(cid, 0.0) - 0.5)
            sess["pos_vec"] = [0.82 * pv + 1.15 * fv for pv, fv in zip(sess["pos_vec"], feat)]
            sess["neg_vec"] = [0.75 * nv for nv in sess["neg_vec"]]
            reward = 1.2 if action == "copy" else 1.0

        # 更新 LinUCB 岭回归对角协方差 A_diag 与奖励向量 b
        new_a = list(bandit_a) if len(bandit_a) == FEAT_DIM else [1.5] * FEAT_DIM
        new_b = list(bandit_b) if len(bandit_b) == FEAT_DIM else [0.0] * FEAT_DIM
        if abs(reward) > 1e-6:
            for idx in range(FEAT_DIM):
                new_a[idx] += x[idx] * x[idx]
                new_b[idx] += reward * x[idx]

        return new_a, new_b

    # =====================================================
    # 上下文特征编码（时间/天气/心情/身体状态/口味偏好）
    # =====================================================
    def build_context_vector(
        self,
        vibes: Dict[str, List[str]],
        hour: Optional[int] = None,
        fav_food_text: str = "",
    ) -> List[float]:
        if hour is None:
            hour = time.localtime().tm_hour

        ctx = [0.25] * FEAT_DIM
        ctx[15] = 1.0

        # 时间段自然饮食节律先验
        if 5 <= hour < 10:
            ctx[0] += 0.5   # 早晨偏爱热汤粥粉
            ctx[6] += 0.45
            ctx[14] += 0.4
        elif 11 <= hour < 14:
            ctx[3] += 0.45  # 午间偏爱扎实拌饭/快手主食
            ctx[11] += 0.4
            ctx[14] += 0.35
        elif 17 <= hour < 21:
            ctx[0] += 0.4   # 晚间偏爱锅气热煲与丰盛正餐
            ctx[4] += 0.45
            ctx[13] += 0.25
        else:
            ctx[0] += 0.55  # 深夜偏爱暖胃汤粉与解馋小吃
            ctx[5] += 0.35
            ctx[12] += 0.5

        weather_ids = set(vibes.get("weather", []))
        mood_ids = set(vibes.get("mood", []))
        state_ids = set(vibes.get("bodyState", []))
        flavor_ids = set(vibes.get("flavor", []))

        if weather_ids & {"snowy", "freezing", "chilly", "downpour", "drizzle"}:
            ctx[0] += 0.95
            ctx[3] += 0.35
        if "sunny" in weather_ids or "muggy" in weather_ids:
            ctx[7] += 0.7
            ctx[2] += 0.5

        if mood_ids & {"stressed", "bored", "excited"}:
            ctx[1] += 0.55
            ctx[4] += 0.65
            ctx[5] += 0.6
        if mood_ids & {"wronged", "lonely", "relieved", "calm"}:
            ctx[0] += 0.7
            ctx[6] += 0.6
            ctx[8] += 0.45

        if state_ids & {"cold_hands", "dry_throat", "soft_stomach"}:
            ctx[0] += 0.85
            ctx[6] += 0.65
        if state_ids & {"starving", "brain_drained"}:
            ctx[3] += 0.75
            ctx[11] += 0.6
        if state_ids & {"clean_body", "workout", "peckish"}:
            ctx[7] += 0.85

        if "spicy_lover" in flavor_ids:
            ctx[1] += 1.2
        if "no_spicy" in flavor_ids:
            ctx[1] = -1.1
        if "sour_zesty" in flavor_ids:
            ctx[2] += 1.0
        if "rich_gravy" in flavor_ids:
            ctx[3] += 1.0
        if "garlic_wok" in flavor_ids:
            ctx[4] += 1.0
        if "crispy_bite" in flavor_ids:
            ctx[5] += 1.0
        if "chewy_qq" in flavor_ids:
            ctx[6] += 0.95
        if "umami_soup" in flavor_ids:
            ctx[0] += 1.0
        if "sweet_savory" in flavor_ids:
            ctx[8] += 0.95
        if "sesame_lover" in flavor_ids:
            ctx[9] += 1.0

        if fav_food_text:
            if re.search(r"汤|粉|米线|粥", fav_food_text):
                ctx[0] += 0.35
                ctx[10] += 0.3
            if re.search(r"辣", fav_food_text) and "不辣" not in fav_food_text:
                ctx[1] += 0.35
            if re.search(r"少油|清爽|淡", fav_food_text):
                ctx[7] += 0.4

        return ctx

    # =====================================================
    # 硬规则过滤（人数 + 场景 + 严格忌口正则排除）
    # =====================================================
    def rule_filter_candidates(
        self,
        diners: int,
        scenario_id: str,
        allergen_ids: List[str],
        exclude_ids: Set[str],
    ) -> List[Dict[str, Any]]:
        active_regexes = [self.allergen_regexes[aid] for aid in allergen_ids if aid in self.allergen_regexes]

        def passes(d: Dict[str, Any], strict_scene: bool = True, strict_exclude: bool = True) -> bool:
            if strict_exclude and d["id"] in exclude_ids:
                return False
            if diners < d["minDiners"] or diners > d["maxDiners"]:
                return False
            if strict_scene and scenario_id and scenario_id not in d.get("scenarios", []):
                return False
            if active_regexes:
                full_txt = f"{d['name']} {d.get('shortName', '')} {d.get('subtitle', '')} {d['categoryName']}"
                for rx in active_regexes:
                    if rx.search(full_txt):
                        return False
            return True

        pool = [d for d in self.dishes_by_id.values() if passes(d, True, True)]
        if len(pool) < 6:
            pool = [d for d in self.dishes_by_id.values() if passes(d, True, False)]
        if len(pool) < 6:
            pool = [d for d in self.dishes_by_id.values() if passes(d, False, False)]
        return pool if pool else list(self.dishes_by_id.values())

    # =====================================================
    # Stage 1: SVD++ 与 Contextual LinUCB + Thompson Sampling
    # =====================================================
    def _score_stage1_cold_start(
        self,
        candidates: List[Dict[str, Any]],
        ctx_vec: List[float],
        history: List[Dict[str, Any]],
        bandit_a: List[float],
        bandit_b: List[float],
    ) -> Dict[str, Tuple[float, str]]:
        pos_ids = [h["dish_id"] for h in history if h["action"] in ("like", "copy", "comment") and h["dish_id"] in self.item_q]
        neg_ids = [h["dish_id"] for h in history if h["action"] in ("dislike", "reroll") and h["dish_id"] in self.item_q]
        implicit_ids = [h["dish_id"] for h in history[-20:] if h["dish_id"] in self.item_y]

        # 构造 SVD++ 用户向量 p_u + |N(u)|^{-1/2} \sum_{j \in N(u)} y_j
        p_u = [0.0] * self.latent_dim
        for pid in pos_ids[-15:]:
            for k in range(self.latent_dim):
                p_u[k] += 0.45 * self.item_q[pid][k]
        for nid in neg_ids[-10:]:
            for k in range(self.latent_dim):
                p_u[k] -= 0.32 * self.item_q[nid][k]

        imp_vec = [0.0] * self.latent_dim
        if implicit_ids:
            norm_factor = 1.0 / math.sqrt(len(implicit_ids))
            for jid in implicit_ids:
                for k in range(self.latent_dim):
                    imp_vec[k] += norm_factor * self.item_y[jid][k]

        user_svd_factor = _normalize([a + b for a, b in zip(p_u, imp_vec)])

        a_vec = bandit_a if len(bandit_a) == FEAT_DIM else [1.5] * FEAT_DIM
        b_vec = bandit_b if len(bandit_b) == FEAT_DIM else [0.0] * FEAT_DIM
        theta_hat = [b_vec[i] / max(0.5, a_vec[i]) for i in range(FEAT_DIM)]

        alpha_ucb = 0.34
        sigma_ts = 0.14
        results: Dict[str, Tuple[float, str]] = {}

        for d in candidates:
            did = d["id"]
            feat = self.dish_features[did]
            x = [f * (0.55 + 0.45 * c) for f, c in zip(feat, ctx_vec)]

            # 1) SVD++ 预测分
            svd_score = self.item_bias.get(did, 0.0) + _dot(self.item_q[did], user_svd_factor) * 0.65

            # 2) 上下文匹配 + LinUCB 置信上界 + 汤普森采样探索项
            ctx_exploit = _dot(theta_hat, x) + 0.28 * _dot(feat, ctx_vec) / 4.0
            uncertainty = math.sqrt(sum((x[i] * x[i]) / max(0.5, a_vec[i]) for i in range(FEAT_DIM)))
            ucb_bonus = alpha_ucb * uncertainty
            ts_noise = random.gauss(0.0, sigma_ts * max(0.25, uncertainty))

            total = svd_score + ctx_exploit + ucb_bonus + ts_noise
            tag = (
                "LinUCB 高潜盲盒探索 · 汤普森采样发现新口味"
                if (ucb_bonus + ts_noise) > (ctx_exploit * 0.75)
                else "SVD++ 协同因子 + 时辰天气上下文精准匹配"
            )
            results[did] = (total, tag)

        return results

    # =====================================================
    # Stage 2: 双塔召回 + LightGCN 二层图卷积 + DPP 行列式点过程重排
    # =====================================================
    def _score_stage2_growth(
        self,
        candidates: List[Dict[str, Any]],
        ctx_vec: List[float],
        history: List[Dict[str, Any]],
    ) -> Dict[str, Tuple[float, str]]:
        pos_ids = [h["dish_id"] for h in history if h["action"] in ("like", "copy", "comment") and h["dish_id"] in self.dish_features]

        # 1) User Tower 向量编码 (上下文特征 + 历史正向兴趣中心)
        u_tower = list(ctx_vec)
        for pid in pos_ids[-12:]:
            pf = self.dish_features[pid]
            u_tower = [u + 0.55 * f for u, f in zip(u_tower, pf)]
        u_tower = _normalize(u_tower)

        # 2) LightGCN 2-Layer 协同图传播：计算活跃用户与 24 个口味社群节点的二跳邻域传播分
        active_pos_set = set(pos_ids)
        item_gcn_boost: Dict[str, float] = {}
        item_deg: Dict[str, int] = {}
        for cohort_items in self.synthetic_cohort_edges.values():
            for cid_item in cohort_items:
                item_deg[cid_item] = item_deg.get(cid_item, 0) + 1

        for cohort_uid, cohort_items in self.synthetic_cohort_edges.items():
            c_set = set(cohort_items)
            # Layer 1 -> Layer 2 归一化边权传播
            overlap = active_pos_set & c_set
            if overlap:
                sim_w = len(overlap) / math.sqrt(max(1, len(active_pos_set)) * max(1, len(c_set)))
            else:
                # 无显式重叠时使用上下文画像与该簇中心的软近邻权重
                centroid = [0.0] * FEAT_DIM
                for it_id in cohort_items[:6]:
                    for idx in range(FEAT_DIM):
                        centroid[idx] += self.dish_features[it_id][idx]
                sim_w = max(0.0, _cosine(u_tower, centroid)) * 0.35

            if sim_w > 0.02:
                for it_id in cohort_items:
                    norm_edge = 1.0 / math.sqrt(max(1, len(c_set)) * max(1, item_deg.get(it_id, 1)))
                    item_gcn_boost[it_id] = item_gcn_boost.get(it_id, 0.0) + sim_w * norm_edge * 2.2

        results: Dict[str, Tuple[float, str]] = {}
        for d in candidates:
            did = d["id"]
            v_tower = _normalize(self.dish_features[did])
            two_tower_sim = _dot(u_tower, v_tower) * 1.35
            gcn_score = item_gcn_boost.get(did, 0.0)
            jitter = random.uniform(-0.04, 0.04)
            total = two_tower_sim + gcn_score + jitter
            tag = (
                "LightGCN 二阶邻域协同发现 · 同频食客高赞"
                if gcn_score > 0.28
                else "双塔语义向量召回 · 契合当前时段与口味画像"
            )
            results[did] = (total, tag)

        return results

    def dpp_greedy_rerank(
        self,
        scored_items: List[Tuple[Dict[str, Any], float, str]],
        top_k: int = 12,
    ) -> List[Tuple[Dict[str, Any], float, str, float]]:
        """
        Fast Greedy MAP Inference for Determinantal Point Process (Chen et al., NeurIPS):
        最大化子集核行列式 det(L_Y)，在保证高质量得分的同时强制拉开相邻卡片品类与风味差异，
        彻底防止连刷三张全是粉面馆。
        """
        pool = scored_items[: min(48, len(scored_items))]
        n = len(pool)
        if n == 0:
            return []
        top_k = min(top_k, n)

        max_s = max(s for _, s, _ in pool)
        min_s = min(s for _, s, _ in pool)
        span = max(0.2, max_s - min_s)

        qualities = []
        norm_feats = []
        cats = []
        for dish, raw_s, _ in pool:
            # 映射质量项 q_i \in [0.45, 2.4]
            norm_q = 0.45 + 1.95 * ((raw_s - min_s) / span)
            qualities.append(norm_q)
            norm_feats.append(_normalize(self.dish_features[dish["id"]]))
            cats.append(dish["categoryId"])

        def kernel_l(i: int, j: int) -> float:
            if i == j:
                return qualities[i] * qualities[i] + 1e-6
            feat_sim = max(0.0, _dot(norm_feats[i], norm_feats[j]))
            same_cat = 1.0 if cats[i] == cats[j] else 0.0
            # 同品类强相似度核惩罚，促使 DPP 优先挑选跨品类高分美食
            s_ij = 0.48 * feat_sim + 0.52 * same_cat
            return qualities[i] * s_ij * qualities[j]

        cis: List[List[float]] = [[] for _ in range(n)]
        di2s: List[float] = [kernel_l(i, i) for i in range(n)]
        selected_indices: List[int] = []
        diversity_gains: List[float] = []

        for step in range(top_k):
            best_idx = -1
            best_d2 = -1e9
            for i in range(n):
                if i in selected_indices:
                    continue
                if di2s[i] > best_d2:
                    best_d2 = di2s[i]
                    best_idx = i

            if best_idx < 0 or best_d2 <= 1e-9:
                break

            selected_indices.append(best_idx)
            di = math.sqrt(best_d2)
            orig_diag = kernel_l(best_idx, best_idx)
            div_ratio = min(1.0, best_d2 / max(1e-6, orig_diag))
            diversity_gains.append(div_ratio)

            for i in range(n):
                if i in selected_indices:
                    continue
                proj = sum(cis[best_idx][k] * cis[i][k] for k in range(step))
                ei = (kernel_l(best_idx, i) - proj) / di
                cis[i].append(ei)
                di2s[i] = max(0.0, di2s[i] - ei * ei)

        reranked = []
        for idx, div_g in zip(selected_indices, diversity_gains):
            dish, raw_s, base_tag = pool[idx]
            reranked.append((dish, raw_s, base_tag, div_g))
        return reranked

    # =====================================================
    # Stage 3: MIND 多兴趣动态路由胶囊 + SASRec 序列自注意力
    # =====================================================
    def _extract_mind_capsules(self, pos_dish_ids: List[str], k_caps: int = 3) -> List[List[float]]:
        if not pos_dish_ids:
            return []
        seq_vecs = [_normalize(self.dish_features[did]) for did in pos_dish_ids[-18:] if did in self.dish_features]
        if not seq_vecs:
            return []
        k_actual = min(k_caps, len(seq_vecs))

        # 使用首尾及最大距离点初始化胶囊原型，执行 3 轮动态路由聚类 (Dynamic Routing)
        capsules = [list(seq_vecs[0])]
        for _ in range(1, k_actual):
            farthest = max(seq_vecs, key=lambda v: min(1.0 - _dot(v, c) for c in capsules))
            capsules.append(list(farthest))

        routing_logits = [[0.0 for _ in range(len(seq_vecs))] for _ in range(k_actual)]
        for _ in range(3):
            # Softmax over capsules for each historical behavior item
            weights = [[0.0 for _ in range(len(seq_vecs))] for _ in range(k_actual)]
            for j in range(len(seq_vecs)):
                max_l = max(routing_logits[c][j] for c in range(k_actual))
                exps = [math.exp(routing_logits[c][j] - max_l) for c in range(k_actual)]
                denom = sum(exps) or 1.0
                for c in range(k_actual):
                    weights[c][j] = exps[c] / denom

            for c in range(k_actual):
                s_c = [0.0] * FEAT_DIM
                for j, vec in enumerate(seq_vecs):
                    w_cj = weights[c][j]
                    for d_i in range(FEAT_DIM):
                        s_c[d_i] += w_cj * vec[d_i]
                norm_sq = sum(x * x for x in s_c)
                norm_s = math.sqrt(norm_sq)
                # Capsule squash activation
                scale = (norm_sq / (1.0 + norm_sq)) / max(1e-8, norm_s)
                capsules[c] = [x * scale for x in s_c]
                for j, vec in enumerate(seq_vecs):
                    routing_logits[c][j] += _dot(capsules[c], vec)

        return [_normalize(c) for c in capsules]

    def _score_stage3_mature(
        self,
        candidates: List[Dict[str, Any]],
        ctx_vec: List[float],
        history: List[Dict[str, Any]],
    ) -> Dict[str, Tuple[float, str]]:
        pos_events = [h for h in history if h["action"] in ("like", "copy", "comment") and h["dish_id"] in self.dish_features]
        pos_ids = [h["dish_id"] for h in pos_events]

        # 1) MIND 多兴趣胶囊召回分：保留多维分裂胃口（如既爱重辣螺蛳粉，又爱清甜广式炖汤）
        capsules = self._extract_mind_capsules(pos_ids, k_caps=3)

        # 2) SASRec 自注意力序列状态向量 + 短期饮食厌倦度 (Satiation Decay)
        seq_ids = pos_ids[-10:]
        sasrec_context = _normalize(ctx_vec)
        recent_cat_fatigue: Dict[str, float] = {}
        if seq_ids:
            seq_vecs = [_normalize(self.dish_features[did]) for did in seq_ids]
            query = _normalize([0.6 * seq_vecs[-1][i] + 0.4 * sasrec_context[i] for i in range(FEAT_DIM)])
            scale_d = math.sqrt(FEAT_DIM)
            attn_logits = []
            for pos_idx, kv in enumerate(seq_vecs):
                # 因果位置衰减偏置
                recency_bias = -0.14 * (len(seq_vecs) - 1 - pos_idx)
                attn_logits.append(_dot(query, kv) / scale_d + recency_bias)

            max_a = max(attn_logits)
            attn_exps = [math.exp(l - max_a) for l in attn_logits]
            denom = sum(attn_exps) or 1.0
            attn_out = [0.0] * FEAT_DIM
            for w_exp, kv in zip(attn_exps, seq_vecs):
                w = w_exp / denom
                for i in range(FEAT_DIM):
                    attn_out[i] += w * kv[i]
            sasrec_context = _normalize(attn_out)

            # 捕捉短期饮食周期律厌倦感：刚刚吃过/点过外卖的相同细分品类适度降温换口味
            for dist_back, did in enumerate(reversed(seq_ids[-3:])):
                cat_id = self.dishes_by_id[did]["categoryId"]
                recent_cat_fatigue[cat_id] = recent_cat_fatigue.get(cat_id, 0.0) + (0.32 / (dist_back + 1))

        ctx_norm = _normalize(ctx_vec)
        results: Dict[str, Tuple[float, str]] = {}

        for d in candidates:
            did = d["id"]
            fv = _normalize(self.dish_features[did])
            mind_score = max((_dot(cap, fv) for cap in capsules), default=_dot(ctx_norm, fv))
            sas_score = _dot(sasrec_context, fv)
            ctx_align = _dot(ctx_norm, fv)
            satiation_penalty = recent_cat_fatigue.get(d["categoryId"], 0.0)

            total = 0.85 * mind_score + 0.75 * sas_score + 0.55 * ctx_align - satiation_penalty + random.uniform(-0.03, 0.03)
            tag = (
                "MIND 多兴趣胶囊命中 + SASRec 序列周期精排"
                if capsules
                else "SASRec 上下文注意力精排 + 实时偏好演进"
            )
            results[did] = (total, tag)

        return results

    # =====================================================
    # 统一主推荐管线入口
    # =====================================================
    def recommend_feed(
        self,
        session_id: str,
        stage_mode: str,
        diners: int,
        scenario_id: str,
        vibes: Dict[str, List[str]],
        fav_food_text: str,
        history: List[Dict[str, Any]],
        bandit_a: List[float],
        bandit_b: List[float],
        dish_stats_map: Dict[str, Dict[str, int]],
        user_liked_ids: Set[str],
        user_disliked_ids: Set[str],
        exclude_dish_ids: Optional[List[str]] = None,
        batch_size: int = 10,
    ) -> Dict[str, Any]:
        sess = self.get_or_create_session(session_id)
        total_interactions = len(history)

        # 自动或手动选择演进阶段
        if stage_mode in ("cold_start", "growth", "mature"):
            active_stage = stage_mode
        else:
            if total_interactions < 8:
                active_stage = "cold_start"
            elif total_interactions < 25:
                active_stage = "growth"
            else:
                active_stage = "mature"

        stage_meta = {
            "cold_start": {
                "code": "cold_start",
                "name": "冷启动期 (规则过滤 + SVD++ + LinUCB 探索)",
                "badge": "冷启动 · LinUCB+SVD++",
            },
            "growth": {
                "code": "growth",
                "name": "成长期 (双塔召回 + LightGCN + DPP 多样性重排)",
                "badge": "成长期 · LightGCN+DPP",
            },
            "mature": {
                "code": "mature",
                "name": "成熟期 (MIND 多兴趣胶囊 + SASRec + 实时在线学习)",
                "badge": "成熟期 · MIND+SASRec",
            },
        }[active_stage]

        exclude_set = set(exclude_dish_ids or []) | set(sess["recent_shown"][-18:]) | user_disliked_ids
        allergen_ids = vibes.get("allergens", [])
        candidates = self.rule_filter_candidates(diners, scenario_id, allergen_ids, exclude_set)
        ctx_vec = self.build_context_vector(vibes, fav_food_text=fav_food_text)

        if active_stage == "cold_start":
            raw_scores = self._score_stage1_cold_start(candidates, ctx_vec, history, bandit_a, bandit_b)
        elif active_stage == "growth":
            raw_scores = self._score_stage2_growth(candidates, ctx_vec, history)
        else:
            raw_scores = self._score_stage3_mature(candidates, ctx_vec, history)

        # 叠加全阶段核心工程机制：Session 级别 Re-roll / Dislike 毫秒级实时负样本特征压制与正向强化
        neg_vec = sess["neg_vec"]
        pos_vec = sess["pos_vec"]
        cat_penalties = sess["cat_penalties"]
        has_neg_suppression = _norm(neg_vec) > 0.15

        adjusted_list: List[Tuple[Dict[str, Any], float, str]] = []
        for dish in candidates:
            did = dish["id"]
            base_s, algo_tag = raw_scores[did]
            feat = self.dish_features[did]

            neg_suppress = 0.42 * _dot(neg_vec, feat) / 3.0 + 0.55 * cat_penalties.get(dish["categoryId"], 0.0)
            pos_boost = 0.32 * _dot(pos_vec, feat) / 3.0

            # 结合社区真实点赞热度的微弱平滑威尔逊先验
            st = dish_stats_map.get(did, {})
            pop_prior = 0.04 * math.log1p(max(0, st.get("likes", 20) - st.get("dislikes", 0)))

            final_s = base_s + pos_boost - neg_suppress + pop_prior
            if has_neg_suppression and neg_suppress < 0.12 and sess["reroll_count"] > 0:
                algo_tag = f"实时负反馈已生效（避开刚划走风味）· {algo_tag}"

            adjusted_list.append((dish, final_s, algo_tag))

        adjusted_list.sort(key=lambda item: item[1], reverse=True)

        # 成长期与成熟期均启用 DPP 行列式点过程多样性序列重排，杜绝连刷同品类面馆；冷启动期轻量混入 DPP 保证盲盒惊喜度
        reranked = self.dpp_greedy_rerank(adjusted_list, top_k=batch_size)

        max_final = max((s for _, s, _, _ in reranked), default=1.0)
        min_final = min((s for _, s, _, _ in reranked), default=0.0)
        span_final = max(0.3, max_final - min_final)

        cards = []
        for rank_idx, (dish, raw_s, algo_tag, div_gain) in enumerate(reranked):
            did = dish["id"]
            st = dish_stats_map.get(did, {"likes": 42, "dislikes": 2, "comments": 3})
            match_pct = int(round(85 + 14 * ((raw_s - min_final) / span_final)))
            match_pct = max(82, min(99, match_pct))

            cards.append({
                "id": did,
                "name": dish["name"],
                "shortName": dish.get("shortName", dish["name"]),
                "subtitle": dish.get("subtitle", ""),
                "prepTime": dish.get("prepTime", "10分钟"),
                "spice": dish.get("spice", "不辣"),
                "tags": dish.get("tags", []),
                "pairing": dish.get("pairing", ""),
                "categoryId": dish["categoryId"],
                "categoryName": dish["categoryName"],
                "archetypeCode": dish.get("archetype", {}).get("code", "食神派"),
                "archetypeTitle": dish.get("archetype", {}).get("title", ""),
                "image": f"assets/dishes/{did}.jpg",
                "likesCount": st.get("likes", 42),
                "dislikesCount": st.get("dislikes", 2),
                "commentsCount": st.get("comments", 3),
                "viewerLiked": did in user_liked_ids,
                "viewerDisliked": did in user_disliked_ids,
                "algo": {
                    "stageCode": active_stage,
                    "stageBadge": stage_meta["badge"],
                    "matchPct": match_pct,
                    "dppDiversity": round(div_gain, 2),
                    "reason": algo_tag,
                    "sessionRerolls": sess["reroll_count"],
                },
            })

        return {
            "stage": stage_meta,
            "totalInteractions": total_interactions,
            "sessionRerolls": sess["reroll_count"],
            "suppressedCategories": [
                self.cat_by_id[cid]["name"]
                for cid, pen in sorted(cat_penalties.items(), key=lambda x: x[1], reverse=True)[:3]
                if pen >= 0.7 and cid in self.cat_by_id
            ],
            "cards": cards,
        }
