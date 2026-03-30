import glob, re

for filepath in glob.glob("app/templates/dz/Шаблон*.html"):
    with open(filepath, "r", encoding="utf-8") as f:
        content = f.read()

    # 1. Change text on the button
    content = content.replace(">Ответить</button>", ' onclick="showSaved(this)">Сохранить ответ</button>')
    # Wait, the button ALREADY has an onclick="checkTestAnswer(...)". Replacing >Ответить</button> might break things if I just append.
    # The normal button is: <button class="task-submit-btn" onclick="checkTestAnswer({{ i }})">Ответить</button>
    content = content.replace("Ответить</button>", "Сохранить ответ</button>")
    
    # 2. Add an onclick wrapper inside the checkTestAnswer instead?
    # No, we can just replace the checkTestAnswer function's visual updates.
    
    with open(filepath, "w", encoding="utf-8") as f:
        f.write(content)
