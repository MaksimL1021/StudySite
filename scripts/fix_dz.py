import glob

files = glob.glob("/Users/maks/Documents/projects/StudySite/StudySite/app/templates/dz/Шаблон*.html")

for filepath in files:
    with open(filepath, "r", encoding="utf-8") as f:
        content = f.read()

    # Скрываем task-status визуально (если где-то есть inline стили, base.html перекроет их !important)
    # Но надежнее просто заменить текст на кнопке "Ответить" на "Сохранить ответ"
    content = content.replace(">Ответить</button>", ">Сохранить ответ</button>")
    
    with open(filepath, "w", encoding="utf-8") as f:
        f.write(content)

print("Updated all templates text.")
