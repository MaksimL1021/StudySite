import os
import glob
import re

template_dir = '/Users/alongus/Documents/Studyyy/StudySite/app/templates'
files = glob.glob(template_dir + '/**/*.html', recursive=True)

pattern = re.compile(
    r'\s*\{%\s*if\s+task\.file_filename\s*%\}'
    r'\s+<div[^>]*>'
    r'\s*<a\s+href="/static/uploads/\{\{\s*task\.file_filename\s*\}\}"\s+download\s+class="btn btn--outline btn--small">Скачать прикрепленный файл</a>'
    r'\s*</div>'
    r'\s*\{%\s*endif\s*%\}'
)

for path in files:
    if os.path.isfile(path):
        with open(path, 'r', encoding='utf-8') as f:
            content = f.read()
        
        new_content, count = pattern.subn('', content)
        if count > 0:
            with open(path, 'w', encoding='utf-8') as f:
                f.write(new_content)
            print(f"Updated {path}")
