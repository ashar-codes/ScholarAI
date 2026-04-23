"""
Tiny in-memory store for parsed papers.

For Hugging Face Spaces deployment we deliberately avoid an external
database. The store is a plain dict keyed by a UUID with optional TTL
sweeping to keep memory bounded. For multi-instance production this
would be swapped for Redis behind the same interface.
"""
from __future__ import annotations

import threading
import time
import uuid
from dataclasses import dataclass
from typing import Optional

from ..services.pdf_parser import ParsedPaper


@dataclass
class _Entry:
    paper: ParsedPaper
    created_at: float


class PaperStore:
    def __init__(self, ttl_seconds: int = 3600):
        self._data: dict[str, _Entry] = {}
        self._lock = threading.Lock()
        self._ttl = ttl_seconds

    def put(self, paper: ParsedPaper) -> str:
        pid = uuid.uuid4().hex[:12]
        with self._lock:
            self._data[pid] = _Entry(paper=paper, created_at=time.time())
            self._sweep_locked()
        return pid

    def get(self, paper_id: str) -> Optional[ParsedPaper]:
        with self._lock:
            entry = self._data.get(paper_id)
            return entry.paper if entry else None

    def _sweep_locked(self) -> None:
        cutoff = time.time() - self._ttl
        stale = [k for k, v in self._data.items() if v.created_at < cutoff]
        for k in stale:
            del self._data[k]
