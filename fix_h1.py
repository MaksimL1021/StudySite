import os
import re
import glob

files = glob.glob('/Users/nikitaivashov/Documents/Site/StudySite/app/templates/kr/*.html') + glob.glob('/Users/nikitaivashov/Documents/Site/StudySite/app/templates/dz/*.html')

pattern = r'<h1 style="margin-bottom: 24px; color: var\(--color-graphite\); font-weight: 800; font-size: 1\.8rem;">.*?</h1>'
new_h1 = '<h1 style="margin-bottom: 24px; color: var(--color-graphite); font-weight: 800; font-size: 1.8rem;">\n        №{{ number }} {{ desc }}\n    </h1>'

for fpath in files:
    with open(fpath, 'r', encoding='utf-8') as f:
        text = f.read()
    
    new_text = re.sub(pattern, new_h1, text, flags=re.DOTALL)
    
    # Also fix title tags for KR: {% block title %}КР — Задание №{{ number }} — Study App{% endblock %}
    # and DZ: {% block title %}ДЗ — Задание №{{ number }} — Study App{% endblock %}
    new_text = re.sub(r'\{% block title %\}КР — Задание №\{\{ number \}\} — Study App\{% endblock %\}', r'{% block title %}КР — №{{ number }} {{ desc }} — Study App{% endblock %}', new_text)
    new_text = re.sub(r'\{% block title %\}ДЗ — Задание №\{\{ number \}\} — Study App\{% endblock %\}', r'{% block title %}ДЗ — №{{ number }} {{ desc }} — Study App{% endblock %}', new_text)
    
    if new_text != text:
        with open(fpath, 'w', encoding='utf-8') as f:
            f.write(new_text)

