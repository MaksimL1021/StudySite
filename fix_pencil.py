import re

with open('app/templates/admin/inline_editor.html', 'r') as f:
    text = f.read()

# I want to delete the block that starts with "// Кнопка редактирования" 
# and ends with "card.appendChild(editBtn);"

pattern = r'\s*// Кнопка редактирования\s*const editBtn[^\}]+?card\.appendChild\(editBtn\);'

new_text = re.sub(pattern, '', text, flags=re.DOTALL)

with open('app/templates/admin/inline_editor.html', 'w') as f:
    f.write(new_text)

print("Removed editBtn logic")
