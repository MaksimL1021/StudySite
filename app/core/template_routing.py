import os

# Получаем абсолютный путь до директории app/templates, чтобы роутинг не зависел от того, откуда запущен скрипт
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEMPLATES_DIR = os.path.join(BASE_DIR, "templates")

# Карта соответствия: номер задания -> ID шаблона
NUMBER_TEMPLATE_MAP = {
    # Шаблон 1
    "1": "1", "2": "1", "4": "1", "5": "1", "6": "1", "7": "1", "8": "1",
    "11": "1", "12": "1", "13": "1", "14": "1", "15": "1", "16": "1", "23": "1",
    # Шаблон 2
    "3": "2", "9": "2", "10": "2", "22": "2", "24": "2",
    # Шаблон 3
    "17": "3", "18": "3",
    # Шаблон 4
    "19-21": "4",
    # Шаблон 5
    "25": "5",
    # Шаблон 6
    "26": "6",
    # Шаблон 7
    "27": "7",
}

def get_template_for_number(number: str, content_type: str) -> str:
    """
    Возвращает имя HTML-шаблона для данного номера и типа контента (kr/dz).
    В случае отсутствия запрашиваемого шаблона возвращает заглушку (task_detail.html).
    """
    if content_type == "dz":
        template_id = NUMBER_TEMPLATE_MAP.get(number)
        if template_id:
            template_filename = f"Шаблон{template_id}.html"
            template_path = os.path.join(TEMPLATES_DIR, template_filename)
            
            # Если файл шаблона существует (т.е. шаблон сверстан), отдаем его
            if os.path.exists(template_path):
                return template_filename
                
    # Фоллбэк-шаблон для КР, ненайденных номеров и нереализованных шаблонов (плэйсхолдер)
    return "task_detail.html"
