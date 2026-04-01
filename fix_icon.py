import re, glob
files = glob.glob('/Users/alongus/Documents/Studyyy/StudySite/app/templates/**/*.html', recursive=True)
old_btn_pattern = re.compile(r'<button([^>]*)class="task-icon-btn"([^>]*)>(.*?)</button>', re.DOTALL)
def repl(match):
    attrs1 = match.group(1)
    attrs2 = match.group(2)
    inner = match.group(3)
    if 'Скачать файл А' in attrs2 or 'Скачать файл А' in attrs1:
        f = 'task.file_filename'
    elif 'Скачать файл Б' in attrs2 or 'Скачать файл Б' in attrs1:
        f = 'task.file_b_filename'
    else:
        f = 'task.file_filename'
    return f'{{% if {f} %}}\n            <a href="/static/uploads/{{{{ {f} }}}}" download class="task-icon-btn"{attrs1}{attrs2}>\n{inner}</a>\n            {{% endif %}}'
for p in files:
    with open(p, 'r', encoding='utf-8') as file:
        c = file.read()
    new_c, cnt = old_btn_pattern.subn(repl, c)
    if cnt > 0:
        with open(p, 'w', encoding='utf-8') as file:
            file.write(new_c)
        print('Fixed: ' + p)
