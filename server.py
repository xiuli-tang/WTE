#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
「今天吃什么 (WTE)」V1.0 垂直餐饮推荐全栈后端服务
- Python ThreadingHTTPServer + SQLite3 (WAL 持久化) + 三阶段混合推荐算法引擎 (rec_engine.py)
- 聚焦单一核心痛点：抖音式刷美食图文流、Like/Dislike/换一张毫秒级负样本重排、食客真实评论、想吃收藏夹与忌口过滤。
"""

from __future__ import annotations

import json
import mimetypes
import os
import random
import re
import sqlite3
import threading
import time
import urllib.parse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from typing import Any, Dict, List, Optional

from rec_engine import FEAT_DIM, HybridFoodRecommender

ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(ROOT_DIR, "data")
CATALOG_PATH = os.path.join(DATA_DIR, "catalog.json")
DB_PATH = os.path.join(DATA_DIR, "wte.db")
DEFAULT_USER_ID = "u_foodie_main"
SAFE_DISH_RE = re.compile(r"^[a-z]{2,3}-\d{1,3}$")

os.makedirs(DATA_DIR, exist_ok=True)

with open(CATALOG_PATH, "r", encoding="utf-8") as f_cat:
    CATALOG_DATA = json.load(f_cat)

RECOMMENDER = HybridFoodRecommender(CATALOG_DATA)
DB_LOCK = threading.Lock()

RATE_LOCK = threading.Lock()
IP_BUCKETS: Dict[str, List[float]] = {}


def check_rate_limit(client_ip: str, limit: int = 160, window_sec: float = 10.0) -> bool:
    now = time.time()
    with RATE_LOCK:
        timestamps = [t for t in IP_BUCKETS.get(client_ip, []) if now - t < window_sec]
        if len(timestamps) >= limit:
            IP_BUCKETS[client_ip] = timestamps
            return False
        timestamps.append(now)
        IP_BUCKETS[client_ip] = timestamps
        return True


def get_db_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA foreign_keys=ON;")
    return conn


SEED_COMMENT_TEMPLATES = [
    ("阿树", "🦊", "连点两次外卖都没踩雷，端上来热气腾腾第一口真的太治愈了！"),
    ("林小满", "🐱", "按小贴士备注加了配菜，汤汁超浓郁，已经列入本周无限回购清单。"),
    ("陆星河", "🦉", "纠结了半天刷到这张直接拍板去搜外卖，分量实在又解馋。"),
    ("陈知夏", "🐰", "吃完胃里暖暖的又不会觉得厚油腻口，强烈安利给各位饭搭子～"),
    ("周末末", "🐼", "下雪天和这一口简直是绝配，连汤带料能炫得干干净净！"),
    ("江晚舟", "🦦", "色香味都很在线，不知道吃啥的时候点它稳稳的幸福。"),
]


def init_database() -> None:
    with DB_LOCK:
        conn = get_db_conn()
        cur = conn.cursor()

        cur.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                user_id TEXT PRIMARY KEY,
                avatar TEXT NOT NULL,
                nickname TEXT NOT NULL,
                role TEXT NOT NULL,
                bio TEXT NOT NULL,
                fav_food TEXT NOT NULL DEFAULT '',
                allergens_json TEXT NOT NULL DEFAULT '[]',
                bandit_a_json TEXT NOT NULL DEFAULT '[]',
                bandit_b_json TEXT NOT NULL DEFAULT '[]',
                updated_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS food_buddies (
                id TEXT PRIMARY KEY,
                avatar TEXT NOT NULL,
                name TEXT NOT NULL,
                tag TEXT NOT NULL,
                state_type TEXT NOT NULL,
                activity TEXT NOT NULL,
                rec_dish_id TEXT NOT NULL,
                poke_reply TEXT NOT NULL,
                created_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS dish_stats (
                dish_id TEXT PRIMARY KEY,
                likes_count INTEGER NOT NULL DEFAULT 0,
                dislikes_count INTEGER NOT NULL DEFAULT 0,
                comments_count INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS user_dish_votes (
                user_id TEXT NOT NULL,
                dish_id TEXT NOT NULL,
                vote TEXT NOT NULL,
                updated_at INTEGER NOT NULL,
                PRIMARY KEY (user_id, dish_id)
            );

            CREATE TABLE IF NOT EXISTS dish_comments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                dish_id TEXT NOT NULL,
                user_id TEXT NOT NULL,
                author_name TEXT NOT NULL,
                author_avatar TEXT NOT NULL,
                content TEXT NOT NULL,
                created_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS dish_interactions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id TEXT NOT NULL,
                session_id TEXT NOT NULL,
                dish_id TEXT NOT NULL,
                category_id TEXT NOT NULL,
                action TEXT NOT NULL,
                created_at INTEGER NOT NULL
            );
            """
        )

        now_ts = int(time.time())

        # 1. 初始化默认食客档案
        cur.execute("SELECT user_id FROM users WHERE user_id = ?", (DEFAULT_USER_ID,))
        if not cur.fetchone():
            cur.execute(
                """
                INSERT INTO users (user_id, avatar, nickname, role, bio, fav_food, allergens_json, bandit_a_json, bandit_b_json, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    DEFAULT_USER_ID,
                    "🐱",
                    "小橘",
                    "资深干饭人",
                    "唯美食与热汤不可辜负，绝不随便对付每一顿。",
                    "热汤米线、锅气小炒",
                    "[]",
                    json.dumps([1.5] * FEAT_DIM),
                    json.dumps([0.0] * FEAT_DIM),
                    now_ts,
                ),
            )

        # 2. 初始化纯粹餐饮垂直的「饭搭子食单动态」
        cur.execute("SELECT COUNT(*) AS cnt FROM food_buddies")
        if cur.fetchone()["cnt"] == 0:
            seed_buddies = [
                ("fb-1", "🦊", "阿树", "无辣不欢", "eating", "刚点赞「柳州炸蛋螺蛳粉」", "rn-3", "阿树：「炸蛋吸满红汤一口爆汁，强烈建议你刷这张试试！」"),
                ("fb-2", "🐱", "林小满", "热汤控", "online", "正在喝「茶树菇排骨炖盅」", "cs-3", "林小满：「下雪天喝盅清甜原汤太熨帖了，配荷叶饭绝了～」"),
                ("fb-3", "🦉", "陆星河", "夜宵猎人", "eating", "刚安利「江西猛火炒米粉」", "rn-11", "陆星河：「锅气十足！配一盅瓦罐汤直接封神。」"),
                ("fb-4", "🐰", "陈知夏", "拌饭达人", "online", "刚收藏「浓汤番茄肥牛米线」", "rn-1", "陈知夏：「酸甜浓郁开胃，加一份响铃卷泡 3 秒捞起最绝！」"),
                ("fb-5", "🐼", "周末末", "碳水脑袋", "eating", "刚评价「云南菌香过桥米线」", "rn-4", "周末末：「趁鸡汤滚烫把嫩肉片滑进去，鲜掉眉毛！」"),
                ("fb-6", "🦦", "江晚舟", "清淡养生", "idle", "刚吃完「潮汕手打牛丸粿条」", "rn-17", "江晚舟：「手打牛丸超弹牙，蘸点沙茶酱百吃不腻。」"),
            ]
            for idx, (fid, av, name, tag, st, act, did, reply) in enumerate(seed_buddies):
                valid_did = did if did in RECOMMENDER.dishes_by_id else next(iter(RECOMMENDER.dishes_by_id.keys()))
                cur.execute(
                    """
                    INSERT INTO food_buddies (id, avatar, name, tag, state_type, activity, rec_dish_id, poke_reply, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (fid, av, name, tag, st, act, valid_did, reply, now_ts - idx),
                )

        # 3. 初始化 237 道菜品的社区点赞与真实种子评论
        cur.execute("SELECT COUNT(*) AS cnt FROM dish_stats")
        if cur.fetchone()["cnt"] == 0:
            for did, dish in RECOMMENDER.dishes_by_id.items():
                rng = random.Random(did)
                init_likes = rng.randint(42, 286)
                init_dislikes = rng.randint(1, 8)
                sample_comments = rng.sample(SEED_COMMENT_TEMPLATES, k=2)
                for c_idx, (c_author, c_avatar, c_body) in enumerate(sample_comments):
                    tail = f"（大爱这道{dish.get('shortName', dish['name'])}！）" if c_idx == 0 else ""
                    cur.execute(
                        """
                        INSERT INTO dish_comments (dish_id, user_id, author_name, author_avatar, content, created_at)
                        VALUES (?, ?, ?, ?, ?, ?)
                        """,
                        (did, f"seed_{c_idx}", c_author, c_avatar, c_body + tail, now_ts - rng.randint(600, 86400)),
                    )
                cur.execute(
                    "INSERT INTO dish_stats (dish_id, likes_count, dislikes_count, comments_count) VALUES (?, ?, ?, ?)",
                    (did, init_likes, init_dislikes, len(sample_comments)),
                )

        conn.commit()
        conn.close()


def format_dish_card_basic(did: str, stats_row: Optional[sqlite3.Row] = None, liked: bool = True) -> Optional[Dict[str, Any]]:
    dish = RECOMMENDER.dishes_by_id.get(did)
    if not dish:
        return None
    return {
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
        "image": f"assets/dishes/{did}.jpg",
        "likesCount": stats_row["likes_count"] if stats_row else 88,
        "dislikesCount": stats_row["dislikes_count"] if stats_row else 2,
        "commentsCount": stats_row["comments_count"] if stats_row else 2,
        "viewerLiked": liked,
        "viewerDisliked": False,
        "algo": {
            "stageCode": "direct",
            "stageBadge": "精选直达",
            "matchPct": 98,
            "dppDiversity": 1.0,
            "reason": "来自饭搭子安利或你的想吃收藏清单",
            "sessionRerolls": 0,
        },
    }


def fetch_bootstrap_payload() -> Dict[str, Any]:
    with DB_LOCK:
        conn = get_db_conn()
        cur = conn.cursor()

        cur.execute("SELECT * FROM users WHERE user_id = ?", (DEFAULT_USER_ID,))
        u = cur.fetchone()
        profile = {
            "avatar": u["avatar"],
            "nickname": u["nickname"],
            "role": u["role"],
            "bio": u["bio"],
            "favFood": u["fav_food"],
            "allergens": json.loads(u["allergens_json"] or "[]"),
        }

        cur.execute("SELECT * FROM food_buddies ORDER BY created_at DESC")
        buddies = [
            {
                "id": r["id"],
                "avatar": r["avatar"],
                "name": r["name"],
                "tag": r["tag"],
                "stateType": r["state_type"],
                "activity": r["activity"],
                "recDishId": r["rec_dish_id"],
                "pokeReply": r["poke_reply"],
            }
            for r in cur.fetchall()
        ]

        cur.execute(
            """
            SELECT v.dish_id, s.likes_count, s.dislikes_count, s.comments_count
            FROM user_dish_votes v
            LEFT JOIN dish_stats s ON v.dish_id = s.dish_id
            WHERE v.user_id = ? AND v.vote = 'like'
            ORDER BY v.updated_at DESC
            """,
            (DEFAULT_USER_ID,),
        )
        favorites = []
        for r in cur.fetchall():
            item = format_dish_card_basic(r["dish_id"], r, liked=True)
            if item:
                favorites.append(item)

        cur.execute("SELECT COUNT(*) AS cnt FROM dish_interactions WHERE user_id = ?", (DEFAULT_USER_ID,))
        total_interactions = cur.fetchone()["cnt"]

        cur.execute("SELECT COUNT(*) AS cnt FROM dish_comments WHERE user_id = ?", (DEFAULT_USER_ID,))
        my_comments_count = cur.fetchone()["cnt"]

        conn.close()

    return {
        "backend": True,
        "dbEngine": "SQLite3 (WAL)",
        "profile": profile,
        "buddies": buddies,
        "favorites": favorites,
        "totalInteractions": total_interactions,
        "myCommentsCount": my_comments_count,
    }


class AppRequestHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args: Any, **kwargs: Any) -> None:
        super().__init__(*args, directory=ROOT_DIR, **kwargs)

    def log_message(self, fmt: str, *args: Any) -> None:
        pass

    def end_headers(self) -> None:
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header(
            "Content-Security-Policy",
            "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none';",
        )
        super().end_headers()

    def _send_json(self, payload: Any, status: int = 200) -> None:
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def _read_json_body(self, max_bytes: int = 16384) -> Optional[Dict[str, Any]]:
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length <= 0 or length > max_bytes:
                return {}
            body = self.rfile.read(length).decode("utf-8")
            parsed = json.loads(body)
            return parsed if isinstance(parsed, dict) else {}
        except Exception:
            return None

    def _guard_api(self) -> bool:
        client_ip = self.client_address[0] if self.client_address else "local"
        if not check_rate_limit(client_ip):
            self._send_json({"error": "请求过于频繁，请稍后再试"}, status=429)
            return False
        return True

    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path.startswith("/data/") or path.endswith(".py") or path.endswith(".db"):
            self._send_json({"error": "Forbidden"}, status=403)
            return

        if not path.startswith("/api/"):
            super().do_GET()
            return

        if not self._guard_api():
            return

        if path == "/api/bootstrap":
            self._send_json(fetch_bootstrap_payload())
            return

        if path == "/api/dishes/card":
            qs = urllib.parse.parse_qs(parsed.query)
            dish_id = (qs.get("dishId") or [""])[0].strip()
            if not SAFE_DISH_RE.match(dish_id) or dish_id not in RECOMMENDER.dishes_by_id:
                self._send_json({"error": "Invalid dishId"}, status=400)
                return
            with DB_LOCK:
                conn = get_db_conn()
                cur = conn.cursor()
                cur.execute("SELECT * FROM dish_stats WHERE dish_id = ?", (dish_id,))
                st = cur.fetchone()
                cur.execute("SELECT vote FROM user_dish_votes WHERE user_id = ? AND dish_id = ?", (DEFAULT_USER_ID, dish_id))
                vr = cur.fetchone()
                conn.close()
            card = format_dish_card_basic(dish_id, st, liked=bool(vr and vr["vote"] == "like"))
            if card and vr and vr["vote"] == "dislike":
                card["viewerDisliked"] = True
            self._send_json({"card": card})
            return

        if path == "/api/dishes/comments":
            qs = urllib.parse.parse_qs(parsed.query)
            dish_id = (qs.get("dishId") or [""])[0].strip()
            if not SAFE_DISH_RE.match(dish_id):
                self._send_json({"error": "Invalid dishId"}, status=400)
                return

            with DB_LOCK:
                conn = get_db_conn()
                cur = conn.cursor()
                cur.execute(
                    "SELECT id, dish_id, author_name, author_avatar, content, created_at FROM dish_comments WHERE dish_id = ? ORDER BY created_at DESC LIMIT 50",
                    (dish_id,),
                )
                comments = [
                    {
                        "id": r["id"],
                        "dishId": r["dish_id"],
                        "authorName": r["author_name"],
                        "authorAvatar": r["author_avatar"],
                        "content": r["content"],
                        "createdAt": r["created_at"] * 1000,
                    }
                    for r in cur.fetchall()
                ]
                conn.close()
            self._send_json({"dishId": dish_id, "comments": comments})
            return

        self._send_json({"error": "Not found"}, status=404)

    def do_POST(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        if not path.startswith("/api/"):
            self._send_json({"error": "Method not allowed"}, status=405)
            return
        if not self._guard_api():
            return

        body = self._read_json_body()
        if body is None:
            self._send_json({"error": "Invalid JSON"}, status=400)
            return

        now_ts = int(time.time())

        if path == "/api/recommend/feed":
            session_id = str(body.get("sessionId") or "sess_default")[:48]
            stage_mode = str(body.get("stageMode") or "auto")[:20]
            diners = max(1, min(12, int(body.get("diners") or 1)))
            scenario_id = str(body.get("scenarioId") or "after-school")[:32]
            vibes = body.get("vibes") if isinstance(body.get("vibes"), dict) else {}
            exclude_ids = body.get("excludeIds") if isinstance(body.get("excludeIds"), list) else []
            batch_size = max(1, min(16, int(body.get("batchSize") or 10)))

            with DB_LOCK:
                conn = get_db_conn()
                cur = conn.cursor()
                cur.execute("SELECT fav_food, allergens_json, bandit_a_json, bandit_b_json FROM users WHERE user_id = ?", (DEFAULT_USER_ID,))
                u = cur.fetchone()
                fav_food = u["fav_food"] if u else ""
                profile_allergens = json.loads(u["allergens_json"] or "[]") if u else []
                bandit_a = json.loads(u["bandit_a_json"] or "[]") if u else []
                bandit_b = json.loads(u["bandit_b_json"] or "[]") if u else []

                cur.execute(
                    "SELECT dish_id, category_id, action, created_at FROM dish_interactions WHERE user_id = ? ORDER BY id ASC LIMIT 200",
                    (DEFAULT_USER_ID,),
                )
                history = [dict(r) for r in cur.fetchall()]

                cur.execute("SELECT dish_id, likes_count, dislikes_count, comments_count FROM dish_stats")
                stats_map = {
                    r["dish_id"]: {
                        "likes": r["likes_count"],
                        "dislikes": r["dislikes_count"],
                        "comments": r["comments_count"],
                    }
                    for r in cur.fetchall()
                }

                cur.execute("SELECT dish_id, vote FROM user_dish_votes WHERE user_id = ?", (DEFAULT_USER_ID,))
                liked_set = set()
                disliked_set = set()
                for vr in cur.fetchall():
                    if vr["vote"] == "like":
                        liked_set.add(vr["dish_id"])
                    elif vr["vote"] == "dislike":
                        disliked_set.add(vr["dish_id"])
                conn.close()

            merged_vibes = {
                "weather": [str(x)[:24] for x in (vibes.get("weather") or [])[:12]],
                "mood": [str(x)[:24] for x in (vibes.get("mood") or [])[:12]],
                "bodyState": [str(x)[:24] for x in (vibes.get("bodyState") or [])[:12]],
                "flavor": [str(x)[:24] for x in (vibes.get("flavor") or [])[:12]],
                "allergens": list(set([str(x)[:24] for x in (vibes.get("allergens") or [])[:12]] + profile_allergens)),
            }

            feed_result = RECOMMENDER.recommend_feed(
                session_id=session_id,
                stage_mode=stage_mode,
                diners=diners,
                scenario_id=scenario_id,
                vibes=merged_vibes,
                fav_food_text=fav_food,
                history=history,
                bandit_a=bandit_a,
                bandit_b=bandit_b,
                dish_stats_map=stats_map,
                user_liked_ids=liked_set,
                user_disliked_ids=disliked_set,
                exclude_dish_ids=[str(x)[:16] for x in exclude_ids[:60]],
                batch_size=batch_size,
            )
            self._send_json(feed_result)
            return

        if path == "/api/dishes/interact":
            dish_id = str(body.get("dishId") or "").strip()
            action = str(body.get("action") or "").strip()
            session_id = str(body.get("sessionId") or "sess_default")[:48]
            vibes = body.get("vibes") if isinstance(body.get("vibes"), dict) else {}

            if not SAFE_DISH_RE.match(dish_id) or dish_id not in RECOMMENDER.dishes_by_id:
                self._send_json({"error": "Invalid dishId"}, status=400)
                return
            if action not in ("like", "dislike", "reroll", "copy"):
                self._send_json({"error": "Invalid action"}, status=400)
                return

            dish = RECOMMENDER.dishes_by_id[dish_id]
            cat_id = dish["categoryId"]

            with DB_LOCK:
                conn = get_db_conn()
                cur = conn.cursor()

                cur.execute("SELECT vote FROM user_dish_votes WHERE user_id = ? AND dish_id = ?", (DEFAULT_USER_ID, dish_id))
                existing_row = cur.fetchone()
                prev_vote = existing_row["vote"] if existing_row else None

                new_vote = prev_vote
                feedback_for_model: Optional[str] = action

                if action == "like":
                    if prev_vote == "like":
                        cur.execute("DELETE FROM user_dish_votes WHERE user_id = ? AND dish_id = ?", (DEFAULT_USER_ID, dish_id))
                        cur.execute("UPDATE dish_stats SET likes_count = MAX(0, likes_count - 1) WHERE dish_id = ?", (dish_id,))
                        new_vote = None
                        feedback_for_model = None
                    else:
                        if prev_vote == "dislike":
                            cur.execute("UPDATE dish_stats SET dislikes_count = MAX(0, dislikes_count - 1) WHERE dish_id = ?", (dish_id,))
                        cur.execute(
                            "INSERT OR REPLACE INTO user_dish_votes (user_id, dish_id, vote, updated_at) VALUES (?, ?, 'like', ?)",
                            (DEFAULT_USER_ID, dish_id, now_ts),
                        )
                        cur.execute("UPDATE dish_stats SET likes_count = likes_count + 1 WHERE dish_id = ?", (dish_id,))
                        new_vote = "like"

                elif action == "dislike":
                    if prev_vote == "dislike":
                        cur.execute("DELETE FROM user_dish_votes WHERE user_id = ? AND dish_id = ?", (DEFAULT_USER_ID, dish_id))
                        cur.execute("UPDATE dish_stats SET dislikes_count = MAX(0, dislikes_count - 1) WHERE dish_id = ?", (dish_id,))
                        new_vote = None
                        feedback_for_model = None
                    else:
                        if prev_vote == "like":
                            cur.execute("UPDATE dish_stats SET likes_count = MAX(0, likes_count - 1) WHERE dish_id = ?", (dish_id,))
                        cur.execute(
                            "INSERT OR REPLACE INTO user_dish_votes (user_id, dish_id, vote, updated_at) VALUES (?, ?, 'dislike', ?)",
                            (DEFAULT_USER_ID, dish_id, now_ts),
                        )
                        cur.execute("UPDATE dish_stats SET dislikes_count = dislikes_count + 1 WHERE dish_id = ?", (dish_id,))
                        new_vote = "dislike"

                cur.execute("SELECT fav_food, bandit_a_json, bandit_b_json FROM users WHERE user_id = ?", (DEFAULT_USER_ID,))
                u = cur.fetchone()
                bandit_a = json.loads(u["bandit_a_json"] or "[]") if u else []
                bandit_b = json.loads(u["bandit_b_json"] or "[]") if u else []
                ctx_vec = RECOMMENDER.build_context_vector(vibes, fav_food_text=(u["fav_food"] if u else ""))

                if feedback_for_model:
                    cur.execute(
                        "INSERT INTO dish_interactions (user_id, session_id, dish_id, category_id, action, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                        (DEFAULT_USER_ID, session_id, dish_id, cat_id, feedback_for_model, now_ts),
                    )
                    new_a, new_b = RECOMMENDER.register_session_feedback(
                        session_id=session_id,
                        dish_id=dish_id,
                        action=feedback_for_model,
                        bandit_a=bandit_a,
                        bandit_b=bandit_b,
                        context_vec=ctx_vec,
                    )
                    cur.execute(
                        "UPDATE users SET bandit_a_json = ?, bandit_b_json = ?, updated_at = ? WHERE user_id = ?",
                        (json.dumps(new_a), json.dumps(new_b), now_ts, DEFAULT_USER_ID),
                    )

                cur.execute("SELECT likes_count, dislikes_count, comments_count FROM dish_stats WHERE dish_id = ?", (dish_id,))
                st_row = cur.fetchone()
                cur.execute("SELECT COUNT(*) AS cnt FROM dish_interactions WHERE user_id = ?", (DEFAULT_USER_ID,))
                total_inter = cur.fetchone()["cnt"]

                cur.execute(
                    """
                    SELECT v.dish_id, s.likes_count, s.dislikes_count, s.comments_count
                    FROM user_dish_votes v
                    LEFT JOIN dish_stats s ON v.dish_id = s.dish_id
                    WHERE v.user_id = ? AND v.vote = 'like'
                    ORDER BY v.updated_at DESC
                    """,
                    (DEFAULT_USER_ID,),
                )
                favorites = []
                for r in cur.fetchall():
                    item = format_dish_card_basic(r["dish_id"], r, liked=True)
                    if item:
                        favorites.append(item)

                conn.commit()
                conn.close()

            sess_state = RECOMMENDER.get_or_create_session(session_id)
            self._send_json(
                {
                    "dishId": dish_id,
                    "likesCount": st_row["likes_count"] if st_row else 0,
                    "dislikesCount": st_row["dislikes_count"] if st_row else 0,
                    "commentsCount": st_row["comments_count"] if st_row else 0,
                    "viewerLiked": new_vote == "like",
                    "viewerDisliked": new_vote == "dislike",
                    "sessionRerolls": sess_state["reroll_count"],
                    "totalInteractions": total_inter,
                    "favorites": favorites,
                }
            )
            return

        if path == "/api/dishes/comments":
            dish_id = str(body.get("dishId") or "").strip()
            content = str(body.get("content") or "").strip()[:180]
            session_id = str(body.get("sessionId") or "sess_default")[:48]

            if not SAFE_DISH_RE.match(dish_id) or dish_id not in RECOMMENDER.dishes_by_id:
                self._send_json({"error": "Invalid dishId"}, status=400)
                return
            if not content:
                self._send_json({"error": "评论内容不能为空"}, status=400)
                return

            dish = RECOMMENDER.dishes_by_id[dish_id]
            with DB_LOCK:
                conn = get_db_conn()
                cur = conn.cursor()
                cur.execute("SELECT nickname, avatar FROM users WHERE user_id = ?", (DEFAULT_USER_ID,))
                u = cur.fetchone()
                author_name = u["nickname"] if u else "小橘"
                author_avatar = u["avatar"] if u else "🐱"

                cur.execute(
                    "INSERT INTO dish_comments (dish_id, user_id, author_name, author_avatar, content, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                    (dish_id, DEFAULT_USER_ID, author_name, author_avatar, content, now_ts),
                )
                comment_id = cur.lastrowid
                cur.execute("UPDATE dish_stats SET comments_count = comments_count + 1 WHERE dish_id = ?", (dish_id,))
                cur.execute(
                    "INSERT INTO dish_interactions (user_id, session_id, dish_id, category_id, action, created_at) VALUES (?, ?, ?, ?, 'comment', ?)",
                    (DEFAULT_USER_ID, session_id, dish_id, dish["categoryId"], now_ts),
                )
                cur.execute("SELECT comments_count FROM dish_stats WHERE dish_id = ?", (dish_id,))
                new_cnt = cur.fetchone()["comments_count"]
                conn.commit()
                conn.close()

            self._send_json(
                {
                    "comment": {
                        "id": comment_id,
                        "dishId": dish_id,
                        "authorName": author_name,
                        "authorAvatar": author_avatar,
                        "content": content,
                        "createdAt": now_ts * 1000,
                    },
                    "commentsCount": new_cnt,
                }
            )
            return

        if path == "/api/buddies":
            name = str(body.get("name") or "").strip()[:12]
            if not name:
                self._send_json({"error": "饭搭子名字不能为空"}, status=400)
                return
            fav_dish_text = str(body.get("activity") or "安利热汤粉面").strip()[:18]
            avatar = str(body.get("avatar") or "🐼")[:4]
            fid = f"fb-{int(time.time() * 1000)}"
            sample_did = random.choice(list(RECOMMENDER.dishes_by_id.keys()))
            sample_dish = RECOMMENDER.dishes_by_id[sample_did]
            activity = fav_dish_text if "「" in fav_dish_text else f"{fav_dish_text} · 推荐「{sample_dish.get('shortName', sample_dish['name'])}」"
            reply = f"{name}：「走走走，今天这顿听你的，咱们刷到哪家吃哪家！」"

            with DB_LOCK:
                conn = get_db_conn()
                conn.execute(
                    """
                    INSERT INTO food_buddies (id, avatar, name, tag, state_type, activity, rec_dish_id, poke_reply, created_at)
                    VALUES (?, ?, ?, '干饭搭子', 'eating', ?, ?, ?, ?)
                    """,
                    (fid, avatar, name, activity[:26], sample_did, reply, now_ts),
                )
                conn.commit()
                conn.close()

            self._send_json(
                {
                    "id": fid,
                    "avatar": avatar,
                    "name": name,
                    "tag": "干饭搭子",
                    "stateType": "eating",
                    "activity": activity[:26],
                    "recDishId": sample_did,
                    "pokeReply": reply,
                }
            )
            return

        self._send_json({"error": "Not found"}, status=404)

    def do_PUT(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path != "/api/profile":
            self._send_json({"error": "Not found"}, status=404)
            return
        if not self._guard_api():
            return

        body = self._read_json_body()
        if body is None:
            self._send_json({"error": "Invalid JSON"}, status=400)
            return

        avatar = str(body.get("avatar") or "🐱")[:4]
        nickname = str(body.get("nickname") or "小橘").strip()[:18] or "小橘"
        role = str(body.get("role") or "资深干饭人").strip()[:16] or "资深干饭人"
        bio = str(body.get("bio") or "唯美食与热汤不可辜负。").strip()[:60]
        fav_food = str(body.get("favFood") or "").strip()[:24]
        allergens = body.get("allergens") if isinstance(body.get("allergens"), list) else []
        clean_allergens = [str(x)[:24] for x in allergens[:12]]

        with DB_LOCK:
            conn = get_db_conn()
            conn.execute(
                """
                UPDATE users
                SET avatar = ?, nickname = ?, role = ?, bio = ?, fav_food = ?, allergens_json = ?, updated_at = ?
                WHERE user_id = ?
                """,
                (avatar, nickname, role, bio, fav_food, json.dumps(clean_allergens), int(time.time()), DEFAULT_USER_ID),
            )
            conn.commit()
            conn.close()

        self._send_json(
            {
                "avatar": avatar,
                "nickname": nickname,
                "role": role,
                "bio": bio,
                "favFood": fav_food,
                "allergens": clean_allergens,
            }
        )


def run_server(port: int = 8123) -> None:
    init_database()
    mimetypes.add_type("application/javascript", ".js")
    mimetypes.add_type("text/css", ".css")
    server = ThreadingHTTPServer(("0.0.0.0", port), AppRequestHandler)
    print(f"Serving WTE V1 Vertical Food Discovery Server on http://localhost:{port} ...", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    port_env = int(os.environ.get("PORT", "8123"))
    run_server(port_env)
