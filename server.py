#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
食光小站 Full-Stack Backend Server (Python ThreadingHTTPServer + SQLite3 WAL + 三阶段推荐引擎)
默认监听 http://localhost:8123 ，同时提供静态资源托管与 /api/* 真实数据库接口。
"""

from __future__ import annotations

import datetime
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
from typing import Any, Dict, List, Optional, Tuple

from rec_engine import FEAT_DIM, HybridFoodRecommender

ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(ROOT_DIR, "data")
CATALOG_PATH = os.path.join(DATA_DIR, "catalog.json")
DB_PATH = os.path.join(DATA_DIR, "wte.db")
DEFAULT_USER_ID = "u_primary"
SAFE_DISH_RE = re.compile(r"^[a-z]{2,3}-\d{1,3}$")

os.makedirs(DATA_DIR, exist_ok=True)

with open(CATALOG_PATH, "r", encoding="utf-8") as f_cat:
    CATALOG_DATA = json.load(f_cat)

RECOMMENDER = HybridFoodRecommender(CATALOG_DATA)
DB_LOCK = threading.Lock()

# 轻量级 IP 滑动窗口限流防刷
RATE_LOCK = threading.Lock()
IP_BUCKETS: Dict[str, List[float]] = {}


def check_rate_limit(client_ip: str, limit: int = 150, window_sec: float = 10.0) -> bool:
    now = time.time()
    with RATE_LOCK:
        timestamps = IP_BUCKETS.get(client_ip, [])
        timestamps = [t for t in timestamps if now - t < window_sec]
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


def current_week_date_keys() -> List[str]:
    today = datetime.date.today()
    monday = today - datetime.timedelta(days=today.weekday())
    return [(monday + datetime.timedelta(days=i)).isoformat() for i in range(7)]


SEED_COMMENT_TEMPLATES = [
    ("阿树", "🦊", "刚学完两小时点了一份，热乎乎端上来第一口真的太治愈了！"),
    ("林小满", "🐱", "按推荐备注加了配菜，味道绝了，已经列入本周回购清单。"),
    ("陆星河", "🦉", "深夜刷题饿得不行刷到这张，果断复制去搜外卖，完全没踩雷。"),
    ("陈知夏", "🐰", "分量很实在，吃完胃里暖暖的又不会觉得腻，强烈安利～"),
    ("周末末", "🐼", "下雪天和这一口简直是绝配，汤汁拌着吃能炫完一整碗！"),
    ("江晚舟", "🦦", "色香味都很在线，纠结吃啥的时候刷到它直接一秒拍板。"),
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
                daily_goal_mins INTEGER NOT NULL DEFAULT 120,
                fav_food TEXT NOT NULL DEFAULT '',
                allergens_json TEXT NOT NULL DEFAULT '[]',
                bandit_a_json TEXT NOT NULL DEFAULT '[]',
                bandit_b_json TEXT NOT NULL DEFAULT '[]',
                updated_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS study_goals (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                title TEXT NOT NULL,
                target_mins INTEGER NOT NULL DEFAULT 60,
                completed INTEGER NOT NULL DEFAULT 0,
                color TEXT NOT NULL DEFAULT '#68b5f8',
                created_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS study_sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id TEXT NOT NULL,
                date_key TEXT NOT NULL,
                day_idx INTEGER NOT NULL,
                slot_idx INTEGER NOT NULL,
                mins INTEGER NOT NULL,
                goal_id TEXT NOT NULL,
                goal_title TEXT NOT NULL,
                created_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS friends (
                id TEXT PRIMARY KEY,
                avatar TEXT NOT NULL,
                name TEXT NOT NULL,
                level TEXT NOT NULL,
                state_type TEXT NOT NULL,
                activity TEXT NOT NULL,
                poke_reply TEXT NOT NULL,
                created_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS game_records (
                user_id TEXT PRIMARY KEY,
                memory_best_moves INTEGER,
                best_2048 INTEGER NOT NULL DEFAULT 0,
                best_snake INTEGER NOT NULL DEFAULT 0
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

        # 1. 初始化默认真实用户
        cur.execute("SELECT user_id FROM users WHERE user_id = ?", (DEFAULT_USER_ID,))
        if not cur.fetchone():
            init_a = json.dumps([1.5] * FEAT_DIM)
            init_b = json.dumps([0.0] * FEAT_DIM)
            cur.execute(
                """
                INSERT INTO users (user_id, avatar, nickname, role, bio, daily_goal_mins, fav_food, allergens_json, bandit_a_json, bandit_b_json, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    DEFAULT_USER_ID,
                    "🐱",
                    "小橘同学",
                    "专注充电中",
                    "好好学习，认真吃饭，每天进步一点点。",
                    120,
                    "热汤米线、少油微辣",
                    "[]",
                    init_a,
                    init_b,
                    now_ts,
                ),
            )

        # 2. 初始化真实学习目标
        cur.execute("SELECT COUNT(*) AS cnt FROM study_goals WHERE user_id = ?", (DEFAULT_USER_ID,))
        if cur.fetchone()["cnt"] == 0:
            seed_goals = [
                ("g-1", "算法与数据结构刷题", 90, 0, "#e6c78b"),
                ("g-2", "专业课核心章节精读", 120, 0, "#64d2c8"),
                ("g-3", "英语阅读与词汇复盘", 60, 0, "#e07a5f"),
            ]
            for idx, (gid, title, tmins, comp, col) in enumerate(seed_goals):
                cur.execute(
                    "INSERT INTO study_goals (id, user_id, title, target_mins, completed, color, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
                    (gid, DEFAULT_USER_ID, title, tmins, comp, col, now_ts - idx),
                )

        # 3. 初始化本周真实学习记录（持久化于 SQLite study_sessions 表）
        cur.execute("SELECT COUNT(*) AS cnt FROM study_sessions WHERE user_id = ?", (DEFAULT_USER_ID,))
        if cur.fetchone()["cnt"] == 0:
            week_keys = current_week_date_keys()
            today_idx = datetime.date.today().weekday()
            seed_plan = [
                (0, 0, 45, "g-2", "专业课核心章节精读"),
                (0, 2, 60, "g-1", "算法与数据结构刷题"),
                (1, 1, 75, "g-2", "专业课核心章节精读"),
                (1, 2, 40, "g-3", "英语阅读与词汇复盘"),
                (2, 0, 50, "g-3", "英语阅读与词汇复盘"),
                (2, 1, 85, "g-1", "算法与数据结构刷题"),
                (3, 2, 95, "g-2", "专业课核心章节精读"),
                (4, 1, 70, "g-1", "算法与数据结构刷题"),
                (4, 2, 55, "g-3", "英语阅读与词汇复盘"),
                (5, 1, 110, "g-2", "专业课核心章节精读"),
                (6, 0, 65, "g-1", "算法与数据结构刷题"),
            ]
            for d_idx, slot, mins, gid, gtitle in seed_plan:
                if d_idx <= max(today_idx, 4):
                    cur.execute(
                        """
                        INSERT INTO study_sessions (user_id, date_key, day_idx, slot_idx, mins, goal_id, goal_title, created_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (DEFAULT_USER_ID, week_keys[d_idx], d_idx, slot, mins, gid, gtitle, now_ts - (7 - d_idx) * 3600),
                    )

        # 4. 初始化好友栏真实数据
        cur.execute("SELECT COUNT(*) AS cnt FROM friends")
        if cur.fetchone()["cnt"] == 0:
            seed_friends = [
                ("f-1", "🦊", "阿树", "Lv.14", "online", "正在刷高数 · 42分钟", "阿树拍了拍你：「这节看完咱们一起去刷美食点夜宵！」"),
                ("f-2", "🐱", "林小满", "Lv.9", "eating", "正在刷美食 · 刚赞了螺蛳粉", "林小满：「刚刷到炸蛋螺蛳粉，口水兜不住了，快去看看！」"),
                ("f-3", "🦉", "陆星河", "Lv.19", "online", "算法题冲刺中 · 65分钟", "陆星河比了个耶：「稳住节奏，今天的目标马上拿下了！」"),
                ("f-4", "🐰", "陈知夏", "Lv.11", "gaming", "玩会儿 2048 · 1024分", "陈知夏：「学累了合一把 2048，脑子瞬间清醒～」"),
                ("f-5", "🐼", "周末末", "Lv.7", "online", "背核心词汇 · 28分钟", "周末末：「背完最后 30 个单词就去整碗热汤！」"),
                ("f-6", "🦦", "江晚舟", "Lv.12", "idle", "刚喝完茶树菇排骨炖汤", "江晚舟：「下雪天喝碗热汤太舒服啦，记得劳逸结合。」"),
            ]
            for idx, (fid, av, name, lv, st, act, reply) in enumerate(seed_friends):
                cur.execute(
                    "INSERT INTO friends (id, avatar, name, level, state_type, activity, poke_reply, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                    (fid, av, name, lv, st, act, reply, now_ts - idx),
                )

        # 5. 初始化游戏最高纪录行
        cur.execute("SELECT user_id FROM game_records WHERE user_id = ?", (DEFAULT_USER_ID,))
        if not cur.fetchone():
            cur.execute(
                "INSERT INTO game_records (user_id, memory_best_moves, best_2048, best_snake) VALUES (?, NULL, 0, 0)",
                (DEFAULT_USER_ID,),
            )

        # 6. 初始化 237 道美食的社区真实点赞与首批种子评论
        cur.execute("SELECT COUNT(*) AS cnt FROM dish_stats")
        if cur.fetchone()["cnt"] == 0:
            for did, dish in RECOMMENDER.dishes_by_id.items():
                rng = random.Random(did)
                init_likes = rng.randint(36, 268)
                init_dislikes = rng.randint(1, 9)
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
            "dailyGoalMins": u["daily_goal_mins"],
            "favFood": u["fav_food"],
            "allergens": json.loads(u["allergens_json"] or "[]"),
        }

        cur.execute("SELECT * FROM study_goals WHERE user_id = ? ORDER BY created_at DESC", (DEFAULT_USER_ID,))
        goals = [
            {
                "id": r["id"],
                "title": r["title"],
                "targetMins": r["target_mins"],
                "completed": bool(r["completed"]),
                "color": r["color"],
            }
            for r in cur.fetchall()
        ]

        cur.execute("SELECT * FROM study_sessions WHERE user_id = ? ORDER BY created_at ASC", (DEFAULT_USER_ID,))
        sessions = [
            {
                "id": r["id"],
                "ts": r["created_at"] * 1000,
                "dateKey": r["date_key"],
                "dayIdx": r["day_idx"],
                "slotIdx": r["slot_idx"],
                "mins": r["mins"],
                "goalId": r["goal_id"],
                "goalTitle": r["goal_title"],
            }
            for r in cur.fetchall()
        ]

        cur.execute("SELECT * FROM friends ORDER BY created_at DESC")
        friends = [
            {
                "id": r["id"],
                "avatar": r["avatar"],
                "name": r["name"],
                "level": r["level"],
                "stateType": r["state_type"],
                "activity": r["activity"],
                "pokeReply": r["poke_reply"],
            }
            for r in cur.fetchall()
        ]

        cur.execute("SELECT * FROM game_records WHERE user_id = ?", (DEFAULT_USER_ID,))
        gr = cur.fetchone()
        game_records = {
            "memoryBestMoves": gr["memory_best_moves"] if gr else None,
            "best2048": gr["best_2048"] if gr else 0,
            "bestSnake": gr["best_snake"] if gr else 0,
        }

        cur.execute("SELECT COUNT(*) AS cnt FROM dish_interactions WHERE user_id = ?", (DEFAULT_USER_ID,))
        total_interactions = cur.fetchone()["cnt"]

        cur.execute("SELECT COUNT(*) AS cnt FROM user_dish_votes WHERE user_id = ? AND vote = 'like'", (DEFAULT_USER_ID,))
        liked_dishes_count = cur.fetchone()["cnt"]

        conn.close()

    return {
        "backend": True,
        "dbEngine": "SQLite3 (WAL)",
        "profile": profile,
        "goals": goals,
        "sessions": sessions,
        "friends": friends,
        "gameRecords": game_records,
        "totalInteractions": total_interactions,
        "likedDishesCount": liked_dishes_count,
    }


class AppRequestHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args: Any, **kwargs: Any) -> None:
        super().__init__(*args, directory=ROOT_DIR, **kwargs)

    def log_message(self, fmt: str, *args: Any) -> None:
        # 精简访问日志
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

        # 拦截对数据库目录的直接静态文件下载，保障后端数据安全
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

        # 1. 抖音式美食推荐流接口（融合三阶段推荐算法 + DPP 重排 + Session 实时负样本过滤）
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

        # 2. 美食交互反馈接口（Like / Dislike / Reroll 实时负反馈 / Copy 搜外卖正反馈）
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
                        # 取消点赞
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
                cur.execute("SELECT COUNT(*) AS cnt FROM user_dish_votes WHERE user_id = ? AND vote = 'like'", (DEFAULT_USER_ID,))
                liked_total = cur.fetchone()["cnt"]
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
                    "likedDishesCount": liked_total,
                }
            )
            return

        # 3. 发表真实美食评论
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
                cur.execute("SELECT nickname, avatar, bandit_a_json, bandit_b_json FROM users WHERE user_id = ?", (DEFAULT_USER_ID,))
                u = cur.fetchone()
                author_name = u["nickname"] if u else "小橘同学"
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

        # 4. 新增学习目标
        if path == "/api/goals":
            title = str(body.get("title") or "").strip()[:28]
            if not title:
                self._send_json({"error": "目标名称不能为空"}, status=400)
                return
            target_mins = max(10, min(1200, int(body.get("targetMins") or 60)))
            color = str(body.get("color") or "#e6c78b")[:16]
            gid = f"g-{int(time.time() * 1000)}"
            with DB_LOCK:
                conn = get_db_conn()
                conn.execute(
                    "INSERT INTO study_goals (id, user_id, title, target_mins, completed, color, created_at) VALUES (?, ?, ?, ?, 0, ?, ?)",
                    (gid, DEFAULT_USER_ID, title, target_mins, color, now_ts),
                )
                conn.commit()
                conn.close()
            self._send_json({"id": gid, "title": title, "targetMins": target_mins, "completed": False, "color": color})
            return

        # 5. 新增专注学习记录
        if path == "/api/sessions":
            mins = max(1, min(600, int(body.get("mins") or 25)))
            day_idx = max(0, min(6, int(body.get("dayIdx") if body.get("dayIdx") is not None else datetime.date.today().weekday())))
            slot_idx = max(0, min(3, int(body.get("slotIdx") if body.get("slotIdx") is not None else 1)))
            goal_id = str(body.get("goalId") or "g-1")[:24]
            goal_title = str(body.get("goalTitle") or "专注学习")[:28]
            date_key = str(body.get("dateKey") or current_week_date_keys()[day_idx])[:12]

            with DB_LOCK:
                conn = get_db_conn()
                cur = conn.cursor()
                cur.execute(
                    """
                    INSERT INTO study_sessions (user_id, date_key, day_idx, slot_idx, mins, goal_id, goal_title, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (DEFAULT_USER_ID, date_key, day_idx, slot_idx, mins, goal_id, goal_title, now_ts),
                )
                sid = cur.lastrowid
                conn.commit()
                conn.close()

            self._send_json(
                {
                    "id": sid,
                    "ts": now_ts * 1000,
                    "dateKey": date_key,
                    "dayIdx": day_idx,
                    "slotIdx": slot_idx,
                    "mins": mins,
                    "goalId": goal_id,
                    "goalTitle": goal_title,
                }
            )
            return

        # 6. 新增自习好友
        if path == "/api/friends":
            name = str(body.get("name") or "").strip()[:12]
            if not name:
                self._send_json({"error": "好友名字不能为空"}, status=400)
                return
            activity = str(body.get("activity") or "正在安静自习中").strip()[:22]
            avatar = str(body.get("avatar") or "🐼")[:4]
            fid = f"f-{int(time.time() * 1000)}"
            lv = f"Lv.{random.randint(3, 18)}"
            reply = f"{name}向你挥了挥手：「一起加油，学完去刷美食犒劳自己！」"
            with DB_LOCK:
                conn = get_db_conn()
                conn.execute(
                    "INSERT INTO friends (id, avatar, name, level, state_type, activity, poke_reply, created_at) VALUES (?, ?, ?, ?, 'online', ?, ?, ?)",
                    (fid, avatar, name, lv, activity, reply, now_ts),
                )
                conn.commit()
                conn.close()
            self._send_json(
                {"id": fid, "avatar": avatar, "name": name, "level": lv, "stateType": "online", "activity": activity, "pokeReply": reply}
            )
            return

        # 7. 更新游戏最高分纪录
        if path == "/api/games/record":
            key = str(body.get("key") or "")
            val = int(body.get("value") or 0)
            with DB_LOCK:
                conn = get_db_conn()
                cur = conn.cursor()
                cur.execute("SELECT * FROM game_records WHERE user_id = ?", (DEFAULT_USER_ID,))
                gr = cur.fetchone()
                mem_best = gr["memory_best_moves"]
                b2048 = gr["best_2048"]
                bsnake = gr["best_snake"]

                if key == "memoryBestMoves" and val > 0 and (mem_best is None or val < mem_best):
                    mem_best = val
                elif key == "best2048" and val > b2048:
                    b2048 = val
                elif key == "bestSnake" and val > bsnake:
                    bsnake = val

                cur.execute(
                    "UPDATE game_records SET memory_best_moves = ?, best_2048 = ?, best_snake = ? WHERE user_id = ?",
                    (mem_best, b2048, bsnake, DEFAULT_USER_ID),
                )
                conn.commit()
                conn.close()
            self._send_json({"memoryBestMoves": mem_best, "best2048": b2048, "bestSnake": bsnake})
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
        nickname = str(body.get("nickname") or "小橘同学").strip()[:18] or "小橘同学"
        role = str(body.get("role") or "专注充电中").strip()[:16] or "专注充电中"
        bio = str(body.get("bio") or "好好学习，认真吃饭。").strip()[:60]
        daily_goal = max(15, min(720, int(body.get("dailyGoalMins") or 120)))
        fav_food = str(body.get("favFood") or "").strip()[:24]
        allergens = body.get("allergens") if isinstance(body.get("allergens"), list) else []
        clean_allergens = [str(x)[:24] for x in allergens[:12]]

        with DB_LOCK:
            conn = get_db_conn()
            conn.execute(
                """
                UPDATE users
                SET avatar = ?, nickname = ?, role = ?, bio = ?, daily_goal_mins = ?, fav_food = ?, allergens_json = ?, updated_at = ?
                WHERE user_id = ?
                """,
                (avatar, nickname, role, bio, daily_goal, fav_food, json.dumps(clean_allergens), int(time.time()), DEFAULT_USER_ID),
            )
            conn.commit()
            conn.close()

        self._send_json(
            {
                "avatar": avatar,
                "nickname": nickname,
                "role": role,
                "bio": bio,
                "dailyGoalMins": daily_goal,
                "favFood": fav_food,
                "allergens": clean_allergens,
            }
        )

    def do_PATCH(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path != "/api/goals":
            self._send_json({"error": "Not found"}, status=404)
            return
        if not self._guard_api():
            return

        body = self._read_json_body() or {}
        gid = str(body.get("id") or "")[:24]
        completed = 1 if body.get("completed") else 0
        with DB_LOCK:
            conn = get_db_conn()
            conn.execute("UPDATE study_goals SET completed = ? WHERE id = ? AND user_id = ?", (completed, gid, DEFAULT_USER_ID))
            conn.commit()
            conn.close()
        self._send_json({"ok": True})

    def do_DELETE(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path != "/api/goals":
            self._send_json({"error": "Not found"}, status=404)
            return
        if not self._guard_api():
            return

        qs = urllib.parse.parse_qs(parsed.query)
        gid = (qs.get("id") or [""])[0][:24]
        with DB_LOCK:
            conn = get_db_conn()
            conn.execute("DELETE FROM study_goals WHERE id = ? AND user_id = ?", (gid, DEFAULT_USER_ID))
            conn.commit()
            conn.close()
        self._send_json({"ok": True})


def run_server(port: int = 8123) -> None:
    init_database()
    mimetypes.add_type("application/javascript", ".js")
    mimetypes.add_type("text/css", ".css")
    server = ThreadingHTTPServer(("0.0.0.0", port), AppRequestHandler)
    print(f"Serving WTE Full-Stack Server (SQLite + 3-Stage RecEngine) on http://localhost:{port} ...", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    port_env = int(os.environ.get("PORT", "8123"))
    run_server(port_env)
