
with open('app/templates/admin/inline_editor.html', 'r') as f:
    text = f.read()
text = text.replace('if (' + chr(33) + 'taskList || ' + chr(33) + 'headerInner) return;', 
                    'if (' + chr(33) + 'taskList || ' + chr(33) + 'headerInner) { console.warn("Missing elements"); return; }')
with open('app/templates/admin/inline_editor.html', 'w') as f:
    f.write(text)

