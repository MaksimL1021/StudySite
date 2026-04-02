import json
import os
import re

TASKS_FILE = "data/tasks.json"
UPLOADS_DIR = "app/static/uploads"

with open(TASKS_FILE, 'r', encoding='utf-8') as f:
    tasks = json.load(f)

changed = False

# Pattern: 32 hex chars followed by an underscore OR a dot
pattern = re.compile(r'^([a-fA-F0-9]{32})_?(.+)$')

for task_id, task in tasks.items():
    fields_to_check = ['file_filename', 'file_b_filename']
    for field in fields_to_check:
        current_name = task.get(field)
        
        # Skip empty names or those already containing '_original_'
        if not current_name or not isinstance(current_name, str):
            continue
        if '_original_' in current_name:
            continue
            
        # Match against our pattern to extract UUID and remainder
        match = pattern.match(current_name)
        if match:
            uuid_part = match.group(1)
            remainder = match.group(2)
            
            # If the old name was just `[uuid.hex].ext` (like my manual upload earlier)
            # remainder will be `.ext` or something. If it started with underscore, it will be `remainder`
            
            # First, check what the original file name was. Was it `_[filename]`?
            # the regex skips the `_` if we use `_?` but let's be careful.
            
            # Let's write a targeted replace:
            # If it's `32chars_filename.ext`, replace with `32chars_original_filename.ext`
            # If it's `32chars.ext`, replace with `32chars_original_Файл_Задание_[num]_[prob_num].ext`
            
            if current_name.startswith(uuid_part + '_'):
                new_name = f"{uuid_part}_original_{current_name[33:]}"
            else:
                ext = os.path.splitext(current_name)[1]
                task_type = "Файл_Б" if field == 'file_b_filename' else "Файл"
                num = task.get('number', 'unknown')
                prob_num = task.get('problem_number', 'unknown')
                new_name = f"{uuid_part}_original_{task_type}_Задание_{num}_{prob_num}{ext}"
                
            old_path = os.path.join(UPLOADS_DIR, current_name)
            new_path = os.path.join(UPLOADS_DIR, new_name)
            
            if os.path.exists(old_path):
                print(f"Renaming {current_name} -> {new_name}")
                os.rename(old_path, new_path)
                task[field] = new_name
                changed = True
            else:
                print(f"Warning: File {old_path} not found. Updating reference only.")
                # We update the db anyway so we keep things consistent
                task[field] = new_name
                changed = True

if changed:
    with open(TASKS_FILE, 'w', encoding='utf-8') as f:
        json.dump(tasks, f, ensure_ascii=False, indent=4)
    print("Tasks and files updated successfully!")
else:
    print("No files needed renaming.")
