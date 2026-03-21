with open("app/templates/base.html", "r") as f:
    text = f.read()

if "admin/inline_editor.html" not in text:
    text = text.replace("{% block scripts %}{% endblock %}", "{% block scripts %}{% endblock %}\n{% if user and user.role == 'admin' %}\n{% include 'admin/inline_editor.html' %}\n{% endif %}")
    with open("app/templates/base.html", "w") as f:
        f.write(text)
    print("Injected into base.html")
else:
    print("Already injected")
