import re

with open('app/templates/admin/inline_editor.html', 'r', encoding='utf-8') as f:
    text = f.read()

# Pattern to find the fetch with reorder and replace it
pattern = r"// Теперь собираем все текущие ID задач.*?await fetch\('/api/v1/tasks/reorder', \{.*?\}\);"
new_text = re.sub(pattern, "// Бэкенд теперь сам сдвигает номера задач безопасно", text, flags=re.DOTALL)

if new_text != text:
    with open('app/templates/admin/inline_editor.html', 'w', encoding='utf-8') as f:
        f.write(new_text)
    print("Fixed task creation logic.")
else:
    print("Could not find the target block.")
