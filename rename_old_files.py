import json
import os

TASKS_FILE = "data/tasks.json"
UPLOADS_DIR = "app/static/uploads"

with open(TASKS_FILE, 'r', encoding='utf-8') as f:
    tasks = json.load(f)

changed = False
for task_id, task in tasks.items():
    fields_to_check = ['file_filename', 'file_b_filename']
    for field in fields_to_check:
        current_name = task.get(field)
        if current_name and isinstance(current_name, str) and '_original_' not in current_name:
            # Prevent renaming if the file is just not present for whatever reason
            old_path = os.path.join(UPLOADS_DIR, current_name)
            if not os.path.exists(old_path):
                print(f"Warning: file {old_path} not found. Skipping.")
                continue

            ext = os.path.splitext(current_name)[1]
            task_type = "Файл_Б" if field == 'file_b_filename' else "Файл"
            prob_num = task.get('problem_number', 'unknown')
            num = task.get('number', 'unknown')
            
            # create aesthetic original name
            new_original_name = f"{task_type}_Задание_{num}_{prob_num}{ext}"
            new_name = f"{current_name.replace(ext, '')}_original_{new_original_name}"
            
            new_path = os.path.join(UPLOADS_DIR, new_name)
            
            print(f"Renaming {current_name} -> {new_name}")
            os.rename(old_path, new_path)
            task[field] = new_name
            changed = True

if changed:
    with open(TASKS_FILE, 'w', encoding='utf-8') as f:
        json.dump(tasks, f, ensure_ascii=False, indent=4)
    print("Tasks updated successfully!")
else:
    print("No files needed renaming.")
