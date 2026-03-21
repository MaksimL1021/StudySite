import re
with open("app/api/pages.py", "r") as f:
    text = f.read()

text = text.replace("from app.core.variants_data import REAL_VARIANTS, YANDEX_VARIANTS, AUTHOR_VARIANTS", "from app.core.variants_db import get_variants")

text = re.sub(r'\"real_variants\": REAL_VARIANTS,?', '\"real_variants\": get_variants()[\'real\'],', text)
text = re.sub(r'\"yandex_variants\": YANDEX_VARIANTS,?', '\"yandex_variants\": get_variants()[\'yandex\'],', text)
text = re.sub(r'\"author_variants\": AUTHOR_VARIANTS,?', '\"author_variants\": get_variants()[\'author\'],', text)

with open("app/api/pages.py", "w") as f:
    f.write(text)
print("Updated via regex")
