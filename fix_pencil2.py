with open("app/templates/admin/inline_editor.html", "r") as f:
    lines = f.readlines()

new_lines = []
skip = False
for line in lines:
    if "// Кнопка редактирования" in line:
        skip = True
    if not skip:
        new_lines.append(line)
    if skip and "card.appendChild(editBtn);" in line:
        skip = False

with open("app/templates/admin/inline_editor.html", "w") as f:
    f.writelines(new_lines)
print("Removed edit btn")
