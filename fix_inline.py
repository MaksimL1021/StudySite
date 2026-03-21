import re
with open("app/templates/admin/inline_editor.html", "r") as f:
    text = f.read()

# Make it more robust by just selecting the final div in header__inner
text = re.sub(r'const headerChildren = headerInner.children;\s*if \(headerChildren.length >= 3\) \{\s*actionArea = headerChildren\[headerChildren.length - 1\];\s*\}', r"actionArea = headerInner.lastElementChild;", text)
with open("app/templates/admin/inline_editor.html", "w") as f:
    f.write(text)
print("Updated")
