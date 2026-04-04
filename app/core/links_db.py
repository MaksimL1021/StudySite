import json
import os

DB_PATH = "data/links.json"

DEFAULT_LINKS = []

def _load():
    if not os.path.exists(DB_PATH):
        os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
        with open(DB_PATH, "w", encoding="utf-8") as f:
            json.dump(DEFAULT_LINKS, f, ensure_ascii=False, indent=4)
        return DEFAULT_LINKS

    with open(DB_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def _save(data):
    with open(DB_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=4)

def get_links():
    return _load()


def _reorder_partial(items: list[dict], new_order: list[int]) -> list[dict] | None:
    if any(index < 0 or index >= len(items) for index in new_order):
        return None

    reordered = list(items)
    source_positions = sorted(new_order)
    source_items = [items[index] for index in new_order]
    for position, item in zip(source_positions, source_items, strict=False):
        reordered[position] = item
    return reordered

def add_link(title: str, url: str, link_type: str, category: str):
    data = _load()
    data.append({
        "title": title,
        "url": url,
        "type": link_type,
        "category": category
    })
    _save(data)
    return True

def delete_link(index: int):
    data = _load()
    if 0 <= index < len(data):
        data.pop(index)
        _save(data)
        return True
    return False

def reorder_links(old_index: int, new_index: int, new_order: list[int] = None):
    data = _load()
    if new_order is not None:
        reordered = _reorder_partial(data, new_order)
        if reordered is None:
            return False
        data = reordered
    elif 0 <= old_index < len(data) and 0 <= new_index < len(data):
        reordered = list(data)
        item = reordered.pop(old_index)
        reordered.insert(new_index, item)
        data = reordered
    else:
        return False

    _save(data)
    return True
