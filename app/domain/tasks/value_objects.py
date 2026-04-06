import re
from dataclasses import dataclass

from app.common.enums import Mode

_LEGACY_MODE_RE = re.compile(r"^(kr|dz)(?:(?:[_-]?v)?[_-]?(\d+))?$")


@dataclass(frozen=True)
class ContentSelector:
    mode: Mode
    mode_version: int = 1

    @classmethod
    def from_legacy(cls, content_type: str) -> "ContentSelector":
        normalized = (content_type or "").strip().lower()
        match = _LEGACY_MODE_RE.match(normalized)
        if match:
            raw_mode, raw_version = match.groups()
            version = int(raw_version) if raw_version else 1
            return cls(mode=Mode(raw_mode), mode_version=version)

        if normalized.startswith("kr"):
            return cls(mode=Mode.KR, mode_version=1)
        if normalized.startswith("dz"):
            return cls(mode=Mode.DZ, mode_version=1)
        raise ValueError(f"Unsupported content_type: {content_type}")

    def to_legacy(self) -> str:
        if self.mode_version <= 1:
            return self.mode.value
        return f"{self.mode.value}{self.mode_version}"


def normalize_content_type(content_type: str) -> str:
    """Return canonical base content type: kr or dz."""
    return ContentSelector.from_legacy(content_type).mode.value


def build_content_label(content_type: str) -> str:
    """Return user-facing label for legacy/versioned content type."""
    selector = ContentSelector.from_legacy(content_type)
    prefix = "КР" if selector.mode == Mode.KR else "ДЗ"
    if selector.mode_version <= 1:
        return prefix
    return f"{prefix} {selector.mode_version}"
