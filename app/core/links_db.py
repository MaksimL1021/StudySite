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
        original_positions = sorted(new_order)
        items = [data[i] for i in new_order]
        for pos, item in zip(original_positions, items):
            data[pos] = item
    elif 0 <= old_index < len(data) and 0 <= new_index < len(data):
        item = data.pop(old_index)
        data.insert(new_index, item)
    _save(data)
    return True
