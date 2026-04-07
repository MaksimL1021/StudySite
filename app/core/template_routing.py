import os

from app.domain.tasks.value_objects import normalize_content_type

# Получаем абсолютный путь до директории app/templates, чтобы роутинг не зависел от того, откуда запущен скрипт
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEMPLATES_DIR = os.path.join(BASE_DIR, "templates")

# Карта соответствия для ДЗ: номер задания -> ID шаблона
NUMBER_TEMPLATE_MAP = {
    # Шаблон 1
    "1": "1",
    "2": "1",
    "4": "1",
    "5": "1",
    "6": "1",
    "7": "1",
    "8": "1",
    "11": "1",
    "12": "1",
    "13": "1",
    "14": "1",
    "15": "1",
    "16": "1",
    "23": "1",
    # Шаблон 2
    "3": "2",
    "9": "2",
    "10": "2",
    "22": "2",
    "24": "2",
    # Шаблон 3
    "17": "3",
    "18": "3",
    # Шаблон 4
    "19": "4",
    "20": "4",
    "21": "4",
    "19-21": "4",
    # Шаблон 5
    "25": "5",
    # Шаблон 6
    "26": "6",
    # Шаблон 7
    "27": "7",
}

# Карта соответствия для КР: номер задания -> ID шаблона
KR_NUMBER_TEMPLATE_MAP = {
    # Шаблон 1
    "1": "1",
    "2": "1",
    "4": "1",
    "5": "1",
    "6": "1",
    "7": "1",
    "8": "1",
    "11": "1",
    "12": "1",
    "13": "1",
    "14": "1",
    "15": "1",
    "16": "1",
    "19-21": "1",
    "23": "1",
    "25": "1",
    # Шаблон 2
    "3": "2",
    "9": "2",
    "10": "2",
    "17": "2",
    "18": "2",
    "22": "2",
    "24": "2",
    "26": "2",
    # Шаблон 3
    "27": "3",
}


def get_template_for_number(number: str, content_type: str) -> str:
    """
    Возвращает имя HTML-шаблона для данного номера и типа контента (kr/dz).
    Поддерживает варианты с указанием версии (например, kr_v2, dz_v2 и т.д.), ориентируясь на базовый тип (до первого_).
    В случае отсутствия запрашиваемого шаблона возвращает заглушку (task_detail.html).
    """
    try:
        base_type = normalize_content_type(content_type)
    except ValueError:
        return "task_detail.html"

    if base_type == "dz":
        template_id = NUMBER_TEMPLATE_MAP.get(number)
        if template_id:
            # Ищем шаблон в папке dz
            template_filename = f"dz/Шаблон{template_id}.html"
            template_path = os.path.join(TEMPLATES_DIR, "dz", f"Шаблон{template_id}.html")

            if os.path.exists(template_path):
                return template_filename

    elif base_type == "kr":
        template_id = KR_NUMBER_TEMPLATE_MAP.get(number)
        if template_id:
            # Ищем шаблон в папке kr
            template_filename = f"kr/Шаблон{template_id}.html"
            template_path = os.path.join(TEMPLATES_DIR, "kr", f"Шаблон{template_id}.html")

            if os.path.exists(template_path):
                return template_filename

    # Фоллбэк-шаблон для ненайденных номеров и нереализованных шаблонов (плэйсхолдер)
    return "task_detail.html"
