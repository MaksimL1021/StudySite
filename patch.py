import re

file_path = '/Users/alongus/Documents/Studyyy/StudySite/app/api/pages.py'
with open(file_path, 'r') as f:
    content = f.read()

content = re.sub(r'templates\.TemplateResponse\(\n\s+"', r'templates.TemplateResponse(\n            request,\n            "', content)
content = re.sub(r'templates\.TemplateResponse\(\n\s+template_name,', r'templates.TemplateResponse(\n        request,\n        template_name,', content)

with open(file_path, 'w') as f:
    f.write(content)
