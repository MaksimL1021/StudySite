with open('app/templates/admin/inline_editor.html', 'r', encoding='utf-8') as f:
    text = f.read()

target = "const delBtns = card.querySelectorAll('.inline-delete-btn');"
new_code = """
            const edBtns = card.querySelectorAll('.edit-task-btn');
            edBtns.forEach(b => b.remove());
            
            const delBtns = card.querySelectorAll('.inline-delete-btn');
"""

if target in text:
    text = text.replace(target, new_code)
    with open('app/templates/admin/inline_editor.html', 'w', encoding='utf-8') as f:
        f.write(text)
    print("Fixed edit-task-btn deletion.")
