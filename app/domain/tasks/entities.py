from dataclasses import dataclass, field
from datetime import datetime

from app.common.enums import AnswerKind, Mode, PromptType


def _now_iso() -> str:
    return datetime.now().isoformat(timespec="seconds")


@dataclass
class TaskCollection:
    id: str
    number: str
    mode: Mode
    mode_version: int = 1
    title: str = ""
    metadata: dict = field(default_factory=dict)


@dataclass
class TaskAsset:
    id: str
    task_id: str
    role: str
    storage_key: str
    original_name: str = ""
    mime_type: str = ""
    size_bytes: int = 0
    checksum: str = ""


@dataclass
class Task:
    id: str
    collection_id: str
    number: str
    mode: Mode
    mode_version: int
    template_type: str
    order_index: int
    prompt_type: PromptType
    prompt_text: str
    answer_kind: AnswerKind
    answer_payload: dict
    created_at: str = field(default_factory=_now_iso)
    updated_at: str = field(default_factory=_now_iso)
    created_by: str = ""
