import re

with open("app/templates/dz/Шаблон1.html", "r", encoding="utf-8") as f:
    content = f.read()

# Replace button text
content = content.replace("Ответить</button>", "Сохранить ответ</button>")

# Also we want to add an onclick wrapper to give visual feedback that the answer is saved
# Actually it's easier to modify checkTestAnswer to change button text temporarily.
# Let's see if we can just append a simple script at the end of base.html that hooks into task-submit-btn
