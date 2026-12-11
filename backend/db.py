"""Database abstraction for SakhiSetu: Firebase Firestore with automatic local JSON fallback."""

from __future__ import annotations

import json
import os
import threading
from pathlib import Path
from typing import Any, Dict, List, Optional

from backend.seed_data import build_seed_state


class SakhiSetuDB:
    """Unified collection store supporting Firestore and local JSON persistence."""

    COLLECTIONS = (
        "members",
        "consents",
        "skill_trusts",
        "orders",
        "cost_sheets",
        "tier_definitions",
        "checker_rosters",
        "allocations",
        "deliveries",
        "payouts",
        "disputes",
    )

    def __init__(self) -> None:
        self._lock = threading.RLock()
        self._firestore = None
        self._mode = "local_json"
        self._json_path = Path(os.getenv("LOCAL_DB_PATH", "backend/data/sakhisetu_db.json"))
        self._state: Dict[str, Any] = {}
        self._init_backend()

    def _init_backend(self) -> None:
        creds_raw = os.getenv("FIREBASE_CREDENTIALS_JSON", "").strip()
        if creds_raw:
            try:
                import firebase_admin
                from firebase_admin import credentials, firestore

                creds_dict = json.loads(creds_raw)
                if not firebase_admin._apps:
                    cred = credentials.Certificate(creds_dict)
                    firebase_admin.initialize_app(cred)
                self._firestore = firestore.client()
                self._mode = "firestore"
                self._ensure_firestore_seeded()
                return
            except Exception as exc:
                print(f"[SakhiSetu DB] Firestore init failed ({exc}); falling back to local JSON.")

        self._mode = "local_json"
        self._load_or_seed_json()

    @property
    def mode(self) -> str:
        return self._mode

    def _load_or_seed_json(self) -> None:
        with self._lock:
            if self._json_path.exists():
                try:
                    loaded = json.loads(self._json_path.read_text(encoding="utf-8"))
                    if loaded.get("seed_version") == "2.1":
                        self._state = loaded
                        return
                except Exception:
                    pass
            self._state = build_seed_state()
            self._save_json()

    def _save_json(self) -> None:
        self._json_path.parent.mkdir(parents=True, exist_ok=True)
        self._json_path.write_text(
            json.dumps(self._state, indent=2, ensure_ascii=False),
            encoding="utf-8",
        )

    def _ensure_firestore_seeded(self) -> None:
        assert self._firestore is not None
        orders_ref = self._firestore.collection("orders").limit(1).stream()
        if any(True for _ in orders_ref):
            return
        seed = build_seed_state()
        for col in self.COLLECTIONS:
            for doc_id, doc_data in seed.get(col, {}).items():
                self._firestore.collection(col).document(doc_id).set(doc_data)
        for log in seed.get("governance_logs", []):
            self._firestore.collection("governance_logs").document(log["log_id"]).set(log)

    def reset_seed(self) -> None:
        with self._lock:
            seed = build_seed_state()
            if self._mode == "firestore" and self._firestore is not None:
                for col in (*self.COLLECTIONS, "governance_logs"):
                    for doc in self._firestore.collection(col).stream():
                        doc.reference.delete()
                for col in self.COLLECTIONS:
                    for doc_id, doc_data in seed.get(col, {}).items():
                        self._firestore.collection(col).document(doc_id).set(doc_data)
                for log in seed.get("governance_logs", []):
                    self._firestore.collection("governance_logs").document(log["log_id"]).set(log)
            else:
                self._state = seed
                self._save_json()

    def get_all(self, collection: str) -> List[Dict[str, Any]]:
        with self._lock:
            if self._mode == "firestore" and self._firestore is not None:
                return [doc.to_dict() for doc in self._firestore.collection(collection).stream()]
            data = self._state.get(collection, {})
            if isinstance(data, list):
                return list(data)
            return list(data.values())

    def get_doc(self, collection: str, doc_id: str) -> Optional[Dict[str, Any]]:
        with self._lock:
            if self._mode == "firestore" and self._firestore is not None:
                snap = self._firestore.collection(collection).document(doc_id).get()
                return snap.to_dict() if snap.exists else None
            return self._state.get(collection, {}).get(doc_id)

    def set_doc(self, collection: str, doc_id: str, payload: Dict[str, Any]) -> Dict[str, Any]:
        with self._lock:
            if self._mode == "firestore" and self._firestore is not None:
                self._firestore.collection(collection).document(doc_id).set(payload)
            else:
                self._state.setdefault(collection, {})[doc_id] = payload
                self._save_json()
            return payload

    def append_governance_log(self, log: Dict[str, Any]) -> None:
        with self._lock:
            if self._mode == "firestore" and self._firestore is not None:
                self._firestore.collection("governance_logs").document(log["log_id"]).set(log)
            else:
                self._state.setdefault("governance_logs", []).append(log)
                self._save_json()

    def get_governance_logs(self, order_id: Optional[str] = None) -> List[Dict[str, Any]]:
        logs = self.get_all("governance_logs")
        if order_id:
            logs = [l for l in logs if l.get("order_id") == order_id]
        return sorted(logs, key=lambda x: x.get("timestamp", ""), reverse=True)


db = SakhiSetuDB()
