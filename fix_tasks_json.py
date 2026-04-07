import json

with open("data/tasks.json", "r", encoding="utf-8") as f:
    data = json.load(f)

for tid, t in data.items():
    if t.get("content_type") == "kr1":
        t["content_type"] = "kr"
    if t.get("content_type") == "dz1":
        t["content_type"] = "dz"

with open("data/tasks.json", "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=4)
