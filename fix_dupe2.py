import re

with open('app/templates/admin/inline_editor.html', 'r', encoding='utf-8') as f:
    text = f.read()

# count occurrences
search_str = "let taskSortable = null;"
count = text.count(search_str)

if count > 1:
    print(f"Found {count} occurrences, stripping the last one...")
    
    # We find the last occurrence and remove it to the end of disableDragAndDrop
    # A safe way is to split by "let taskSortable = null;", keep the first two parts
    # and clean up the extra in the third.
    
    # Actually, simpler:
    pattern = r"let taskSortable = null;\n\nfunction enableDragAndDrop\(\).*?function disableDragAndDrop\(\) \{\n    if \(taskSortable\) \{\n        taskSortable.destroy\(\);\n        taskSortable = null;\n    \}\n\}\n"
    
    matches = list(re.finditer(pattern, text, flags=re.DOTALL))
    if len(matches) > 1:
        # remove the second match
        last_match = matches[-1]
        new_text = text[:last_match.start()] + text[last_match.end():]
        with open('app/templates/admin/inline_editor.html', 'w', encoding='utf-8') as f:
            f.write(new_text)
        print("Removed duplicated block!")
    else:
        print("Couldn't find duplicate via regex.")
else:
    print("Not duplicated.")
