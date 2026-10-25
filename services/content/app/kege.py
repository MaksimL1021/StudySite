"""Чтение архива вариантов KompEGE (https://kompege.ru/archive).

Открытого API у архива нет. Сайт — Vue-приложение, и сама страница архива
лежит готовой HTML-разметкой внутри JS-чанка `assets/ArchivePage-<хэш>.js`.
Хэш меняется с каждым их деплоем, поэтому чанк ищем по цепочке:
index.html → `assets/index-<хэш>.js` → упоминание `assets/ArchivePage-<хэш>.js`.

Разметка архива плоская и по порядку: `<h1>` — учебный год, жирный `<span>` —
раздел, `<div class="variant">` — вариант (первая ссылка ведёт на сам вариант,
вторая, если есть, на их видеоразбор; её не берём, разборы у нас свои).

Разбор держим отдельно от сети (`parse_archive`), чтобы его можно было
проверить на сохранённом куске разметки.
"""

import hashlib
import html
import re
from dataclasses import dataclass

import httpx

BASE_URL = "https://kompege.ru"
ARCHIVE_URL = f"{BASE_URL}/archive"

_TIMEOUT = httpx.Timeout(30.0)
_HEADERS = {"User-Agent": "sfc-variants-sync/1.0 (daily)"}

_INDEX_CHUNK = re.compile(r'src="(/assets/index-[^"]+\.js)"')
_ARCHIVE_CHUNK = re.compile(r"assets/ArchivePage-[A-Za-z0-9_-]+\.js")
_TOKEN = re.compile(
    r"<h1[^>]*>(?P<year>.*?)</h1>"
    r'|<span style="font-weight:600;"[^>]*>(?P<section>.*?)</span>'
    r'|<div class="variant"[^>]*>(?P<variant>.*?)</div>',
    re.S,
)
_LINK = re.compile(r'<a href="([^"]+)"[^>]*>(.*?)</a>', re.S)
_YEAR = re.compile(r"(\d{4})\s*/\s*(\d{2,4})")
_KIM = re.compile(r"[?&]kim=(\d+)")
_NUMBERED = re.compile(r"^Вариант\s*#\s*(\d+)$")
# Эмодзи в названиях («Тыквенный гроб 😈») в витрину не берём: пиктограммы,
# символы-дингбаты, флаги, модификаторы цвета кожи, ZWJ и селекторы вариантов.
_EMOJI = re.compile(
    "[\U0001f000-\U0001faff\U00002600-\U000027bf\U0001f1e6-\U0001f1ff"
    "\U00002b00-\U00002bff\U0000fe00-\U0000fe0f\U0000200d\U000020e3]+"
)


class ArchiveError(RuntimeError):
    """Архив не скачался или не разобрался: импорт в этот раз ничего не трогает."""


@dataclass(frozen=True)
class ArchiveVariant:
    """Один вариант из архива, уже в наших терминах витрины."""

    year: str  # «2025/2026», как поле `year` у ContentVariant
    section: str
    name: str
    source_url: str
    kim: str | None

    @property
    def key(self) -> str:
        """Ключ источника для памяти импорта (`content_variant_sources`)."""
        return f"kim:{self.kim}" if self.kim else f"url:{self.source_url}"

    @property
    def slug(self) -> str:
        """Слаг варианта: `kim-<номер>`, как у уже заведённых, иначе по хэшу ссылки."""
        if self.kim:
            return f"kim-{self.kim}"
        return "ext-" + hashlib.sha1(self.source_url.encode()).hexdigest()[:12]

    @property
    def start_year(self) -> int:
        return int(self.year[:4])


def _text(fragment: str) -> str:
    """Видимый текст куска разметки: без тегов, сущностей, эмодзи и неразрывных
    пробелов.

    Разметка лежит внутри JS-строки, поэтому неразрывный пробел встречается и как
    символ, и как экранированное `\\xA0`.
    """
    text = re.sub(r"<[^>]+>", "", fragment).replace("\\xA0", " ")
    text = _EMOJI.sub("", html.unescape(text))
    return " ".join(text.replace("\xa0", " ").split())


def _year(heading: str) -> str | None:
    """«Варианты за 2025/26 учебный год» → «2025/2026»."""
    match = _YEAR.search(heading)
    if not match:
        return None
    start, end = match.group(1), match.group(2)
    return f"{start}/{end if len(end) == 4 else start[:2] + end}"


def _name(raw: str) -> str:
    """«Вариант #3» → «Вариант 3», как у уже заведённых. Остальное как есть."""
    numbered = _NUMBERED.match(raw)
    return f"Вариант {numbered.group(1)}" if numbered else raw


def parse_archive(markup: str) -> list[ArchiveVariant]:
    """Разметка архива → варианты в порядке страницы. Повтор одного kim отбрасывается."""
    found: list[ArchiveVariant] = []
    seen: set[str] = set()
    year: str | None = None
    section: str | None = None
    for token in _TOKEN.finditer(markup):
        if token.group("year") is not None:
            year = _year(_text(token.group("year")))
            section = None
            continue
        if token.group("section") is not None:
            section = _text(token.group("section"))
            continue
        links = _LINK.findall(token.group("variant") or "")
        if not (year and section and links):
            continue
        href, label = links[0]
        name = _name(_text(label))
        if not name:
            continue
        url = BASE_URL + href if href.startswith("/") else href
        kim = _KIM.search(href)
        item = ArchiveVariant(
            year=year,
            section=section,
            name=name[:200],
            source_url=url[:500],
            kim=kim.group(1) if kim else None,
        )
        if item.key in seen:
            continue
        seen.add(item.key)
        found.append(item)
    return found


def fetch_archive_markup() -> str:
    """Скачать JS-чанк страницы архива (в нём вся разметка)."""
    try:
        with httpx.Client(timeout=_TIMEOUT, headers=_HEADERS, follow_redirects=True) as client:
            page = client.get(ARCHIVE_URL)
            page.raise_for_status()
            entry = _INDEX_CHUNK.search(page.text)
            if not entry:
                raise ArchiveError("на странице архива не нашёлся главный скрипт index-*.js")
            index = client.get(BASE_URL + entry.group(1))
            index.raise_for_status()
            chunk = _ARCHIVE_CHUNK.search(index.text)
            if not chunk:
                raise ArchiveError("в index-*.js не нашёлся чанк ArchivePage-*.js")
            archive = client.get(f"{BASE_URL}/{chunk.group(0)}")
            archive.raise_for_status()
            return archive.text
    except httpx.HTTPError as exc:
        raise ArchiveError(f"KompEGE не ответил: {exc}") from exc


def fetch_archive() -> list[ArchiveVariant]:
    """Скачать и разобрать архив целиком."""
    return parse_archive(fetch_archive_markup())
