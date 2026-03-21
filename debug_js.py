
with open("app/templates/admin/inline_editor.html", "r") as f:
    text = f.read()

text = text.replace("if (!taskList || !headerInner) return;", """if (not taskList or not headerInner): return""")
# replace with properly formatted JS logging
text = text.replace("""if (not taskList or not headerInner): return""", """if (!taskList || !headerInner) { console.log("Missing DOM elements taskList or headerInner for inline editing"); return; }""")

with open("app/templates/admin/inline_editor.html", "w") as f:
    f.write(text)
print("Updated")

