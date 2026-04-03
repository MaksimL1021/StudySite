import json
with open('data/tasks.json', 'r') as f:
    db = json.load(f)

for k, v in db.items():
    if v.get('template_type') == '3':
        try:
            ans = json.loads(v['answer'])
            print(ans)
        except Exception as e:
            pass
