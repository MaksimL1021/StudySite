import re

with open('/Users/nikitaivashov/Documents/Site/StudySite/app/api/pages.py', 'r', encoding='utf-8') as f:
    text = f.read()

# Add descs definition at module level so all routes can use it
descs_code = """
descs = {
    1: "Анализ информационных моделей",
    2: "Таблицы истинности логических выражений",
    3: "Поиск и сортировка в базах данных",
    4: "Кодирование и декодирование данных. Условие Фано",
    5: "Анализ алгоритмов для исполнителей",
    6: "Циклические алгоритмы для Исполнителя",
    7: "Кодирование графической и звуковой информации",
    8: "Комбинаторика",
    9: "Обработка числовой информации в электронных таблицах",
    10: "Поиск слова в текстовом документе",
    11: "Вычисление количества информации",
    12: "Машина Тьюринга",
    13: "IP адреса и маски",
    14: "Позиционные системы счисления",
    15: "Истинность логического выражения",
    16: "Вычисление значения рекурсивной функции",
    17: "Обработка целочисленных данных. Проверка делимости",
    18: "Динамическое программирование в электронных таблицах",
    19: "Теория игр",
    22: "Многопоточные вычисления",
    23: "Динамическое программирование (количество программ)",
    24: "Обработка символьных строк",
    25: "Обработка целочисленных данных. Поиск делителей",
    26: "Обработка данных с помощью сортировки",
    27: "Анализ данных"
}

def get_desc(num_str: str) -> str:
    if num_str in ("19-21", "19", "20", "21"):
        return "Теория игр"
    try:
        return descs.get(int(num_str), "Задание")
    except ValueError:
        return "Задание"
"""

# Insert descs_code after templates = Jinja2Templates(...)
text = re.sub(r'templates = Jinja2Templates\(directory="app/templates"\)', r'templates = Jinja2Templates(directory="app/templates")' + descs_code, text)

# Remove old descs = {...} from page_numbers
text = re.sub(r'    descs = \{.*?\n    \}\n', '', text, flags=re.DOTALL)

# In page_number_detail, add desc
text = re.sub(
    r'"number": number\},',
    r'"number": number, "desc": get_desc(number)},',
    text
)

# In page_content_type, add desc
text = re.sub(
    r'"content_type": content_type\},',
    r'"content_type": content_type, "desc": get_desc(number)},',
    text
)

with open('/Users/nikitaivashov/Documents/Site/StudySite/app/api/pages.py', 'w', encoding='utf-8') as f:
    f.write(text)

