import json
import os

from app.application.variants.seed_data import REAL_VARIANTS, YANDEX_VARIANTS, AUTHOR_VARIANTS

DB_PATH = "data/variants.json"

def _load():
    if not os.path.exists(DB_PATH):
        # Create default data if file doesn't exist
        os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
        default_data = {
            "real": REAL_VARIANTS,
            "yandex": YANDEX_VARIANTS,
            "author": AUTHOR_VARIANTS
        }
        with open(DB_PATH, "w", encoding="utf-8") as f:
            json.dump(default_data, f, ensure_ascii=False, indent=4)
        return default_data

    with open(DB_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def _save(data):
    with open(DB_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=4)

def get_variants():
    return _load()


def _reorder_items(items: list[dict], old_index: int, new_index: int) -> list[dict] | None:
    if not (0 <= old_index < len(items) and 0 <= new_index <= len(items)):
        return None

    reordered = list(items)
    moved = reordered.pop(old_index)
    reordered.insert(new_index, moved)
    return reordered

def add_variant(tab_type: str, group_idx: int, title: str, url: str, author_idx: int = None):
    data = _load()
    new_var = {"title": title, "url": url}
    if tab_type in ['real', 'yandex']:
        data[tab_type][group_idx]['variants'].append(new_var)
    elif tab_type == 'author':
        data['author'][group_idx]['authors'][author_idx]['variants'].append(new_var)
    _save(data)
    return True

def reorder_variants(tab_type: str, group_idx: int, author_idx: int, old_index: int, new_index: int):
    data = _load()
    if tab_type in ['real', 'yandex']:
        v_list = data[tab_type][group_idx]['variants']
    elif tab_type == 'author':
        if author_idx is None or author_idx == -1:
            return False
        v_list = data['author'][group_idx]['authors'][author_idx]['variants']
    else:
        return False

    reordered = _reorder_items(v_list, old_index, new_index)
    if reordered is None:
        return False

    if tab_type in ['real', 'yandex']:
        data[tab_type][group_idx]['variants'] = reordered
    else:
        data['author'][group_idx]['authors'][author_idx]['variants'] = reordered

    _save(data)
    return True

def delete_variant(tab_type: str, group_idx: int, author_idx: int, index: int):
    data = _load()
    if tab_type in ['real', 'yandex']:
        v_list = data[tab_type][group_idx]['variants']
    elif tab_type == 'author':
        if author_idx is None or author_idx == -1:
            return False
        v_list = data['author'][group_idx]['authors'][author_idx]['variants']
    else:
        return False
        
    if 0 <= index < len(v_list):
        v_list.pop(index)
        _save(data)
        return True
    return False
