import os
import sys
import uuid
import json
import shutil
import pathlib
import pandas as pd
from datetime import datetime

# Настройте пути относительно запускаемого скрипта
BASE_DIR = pathlib.Path(__file__).parent
UPLOAD_DIR = BASE_DIR / "app" / "static" / "uploads"
DATA_DIR = BASE_DIR / "data"
TASKS_JSON = DATA_DIR / "tasks.json"

# Словари маппинга номеров на шаблоны
MAP_DZ = {
    "1": "1", "2": "1", "4": "1", "5": "1", "6": "1", "7": "1", "8": "1",
    "11": "1", "12": "1", "13": "1", "14": "1", "15": "1", "16": "1", "23": "1",
    "3": "2", "9": "2", "10": "2", "22": "2", "24": "2",
    "17": "3", "18": "3",
    "19": "4", "20": "4", "21": "4", "19-21": "4",
    "25": "5.1", # По умолчанию 1 столбец. Если нужно больше, указывайте в файле или вручную
    "26": "6",
    "27": "7"
}

MAP_KR = {
    "1": "1", "2": "1", "4": "1", "5": "1", "6": "1", "7": "1", "8": "1",
    "11": "1", "12": "1", "13": "1", "14": "1", "15": "1", "16": "1",
    "19-21": "1", "19": "1", "20": "1", "21": "1", "23": "1", "25": "1",
    "3": "2", "9": "2", "10": "2", "17": "2", "18": "2", "22": "2", "24": "2", "26": "2",
    "27": "3"
}

def get_template(number: str, content_type: str) -> str:
    if content_type.startswith("dz"):
        return MAP_DZ.get(number, "1")
    elif content_type.startswith("kr"):
        return MAP_KR.get(number, "1")
    return "1"

def parse_answer(raw_answer: str, template: str) -> str:
    """
    Разбирает ответ из Excel (обычно с разделителями \n)
    в формат JSON строки, необходимый для tasks.json.
    """
    if pd.isna(raw_answer):
        return ""
    
    raw_str = str(raw_answer).strip()
    # Разбиваем по новым строкам для составных типов
    parts = [p.strip() for p in raw_str.split('\n') if p.strip()]
    
    if template in ["1", "2"]:
        return raw_str
    elif template in ["3", "6"]:
        # Ожидается ["значение1", "значение2"]
        if len(parts) >= 2:
            return json.dumps([parts[0], parts[1]], ensure_ascii=False)
        elif len(parts) == 1:
            return json.dumps([parts[0], ""], ensure_ascii=False)
        return json.dumps(["", ""], ensure_ascii=False)
    
    elif template == "4": # 19-21 (3 строки по 2 значения)
        # Ожидается 6 значений, которые бьются на пары
        arr = [[], [], []]
        for i in range(3):
            val1 = parts[i*2] if i*2 < len(parts) else ""
            val2 = parts[i*2+1] if i*2+1 < len(parts) else ""
            arr[i] = [val1, val2]
        return json.dumps(arr, ensure_ascii=False)
    
    elif template == "7": # 2 матрицы по 2 значения
        arr = [[], []]
        for i in range(2):
            val1 = parts[i*2] if i*2 < len(parts) else ""
            val2 = parts[i*2+1] if i*2+1 < len(parts) else ""
            arr[i] = [val1, val2]
        return json.dumps(arr, ensure_ascii=False)
    
    elif str(template).startswith("5."):
        # Для 25 номера (шаблон 5.X) - 10 строк
        # Предполагаем, что юзер пишет каждую ячейку через '\n', 
        # или каждую строку через '\n', а элементы внутри через пробел.
        # Ниже реализация: каждая строка Excel (\n) - это строка таблицы (1 значение или список разделенный пробелами)
        # В БД сохраняем 10 массивов
        cols = int(template.split('.')[1]) if '.' in template else 1
        arr = [[] for _ in range(10)]
        for i in range(min(10, len(parts))):
            row_parts = parts[i].split()
            # Добиваем до нужного числа колонок
            row_vals = [row_parts[c] if c < len(row_parts) else "" for c in range(cols)]
            arr[i] = row_vals
        return json.dumps(arr, ensure_ascii=False)

    return raw_str

def load_tasks() -> dict:
    if not TASKS_JSON.exists():
        return {}
    with open(TASKS_JSON, 'r', encoding='utf-8') as f:
        try:
            return json.load(f)
        except json.JSONDecodeError:
            return {}

def save_tasks(tasks: dict):
    with open(TASKS_JSON, 'w', encoding='utf-8') as f:
        json.dump(tasks, f, indent=4, ensure_ascii=False)

def copy_file(src_path: pathlib.Path) -> str | None:
    """
    Копирует файл в папку uploads с уникальным префиксом.
    Возвращает новое имя файла.
    """
    if not src_path or not src_path.exists():
        return None
    
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    ext = src_path.suffix
    unique_name = f"{uuid.uuid4().hex}_original_{src_path.name}"
    dest_path = UPLOAD_DIR / unique_name
    shutil.copy2(src_path, dest_path)
    return unique_name

def find_file_in_folder(filename: str, folder: pathlib.Path) -> pathlib.Path | None:
    """
    Ищет файл в папке и всех её подпапках (рекурсивно).
    Возвращает путь к файлу или None, если не найдено.
    """
    if not filename:
        return None
    
    # Сначала проверяем прямой путь
    direct_path = folder / filename
    if direct_path.exists():
        return direct_path
        
    # Ищем рекурсивно по всем вложенным папкам
    for p in folder.rglob("*"):
        if p.is_file() and p.name == filename:
            return p
            
    return None

def process_folder(folder_path: str):
    folder = pathlib.Path(folder_path)
    if not folder.exists() or not folder.is_dir():
        print(f"Ошибка: Папка '{folder_path}' не найдена.")
        return

    # 1. Извлекаем номер и тим из названия (например 19-21_dz1)
    folder_name = folder.name
    if "_" not in folder_name:
        print(f"Ошибка: Название папки '{folder_name}' должно быть в формате НОМЕР_ТИП (например 19-21_dz1).")
        return
    
    number, content_type = folder_name.split("_", 1)
    template_type = get_template(number, content_type)
    print(f"Обработка заданий {number} (Тип: {content_type}, Шаблон: {template_type})")

    # 2. Ищем Excel файл
    excel_files = list(folder.glob("*.xlsx")) + list(folder.glob("*.csv"))
    if not excel_files:
        print("Ошибка: В папке не найден Excel или CSV файл.")
        return
    
    excel_path = excel_files[0]
    print(f"Найден файл с данными: {excel_path.name}")
    
    if excel_path.suffix.lower() == ".csv":
        df = pd.read_csv(excel_path)
    else:
        df = pd.read_excel(excel_path)

    # Ожидаемые колонки: Картинка, Файл А, Файл Б, Ответ
    # Для упрощения приводим названия к нижнему регистру
    df.columns = [str(c).lower().strip() for c in df.columns]
    
    tasks_db = load_tasks()
    added_count = 0

    for idx, row in df.iterrows():
        # Извлекаем данные
        pic_name = row.get("картинка", None)
        file_a_name = row.get("файл а", None)
        file_b_name = row.get("файл б", None)
        raw_answer = row.get("ответ", "")

        # Проверка картинки
        if pd.isna(pic_name):
            continue
        
        pic_path = find_file_in_folder(str(pic_name).strip(), folder)
        if not pic_path:
            print(f"Внимание: картинка {pic_name} не найдена в папке и подпапках. Пропуск строки {idx+2}.")
            continue
            
        # Копируем файлы
        image_filename = copy_file(pic_path)
        
        file_a_filename = None
        if not pd.isna(file_a_name) and str(file_a_name).strip():
            fa_path = find_file_in_folder(str(file_a_name).strip(), folder)
            if fa_path:
                file_a_filename = copy_file(fa_path)
            else:
                print(f"Внимание: Файл А ({file_a_name}) не найден.")

        file_b_filename = None
        if not pd.isna(file_b_name) and str(file_b_name).strip():
            fb_path = find_file_in_folder(str(file_b_name).strip(), folder)
            if fb_path:
                file_b_filename = copy_file(fb_path)
            else:
                print(f"Внимание: Файл Б ({file_b_name}) не найден.")

        # Парсим ответ
        processed_answer = parse_answer(raw_answer, template_type)

        # Создаем запись
        task_id = str(uuid.uuid4())
        new_task = {
            "id": task_id,
            "content_type": content_type,
            "template_type": template_type,
            "number": number,
            "problem_number": str(idx + 1), # Или брать откуда-то еще
            "text": "", # Текста нет, только картинка
            "answer": processed_answer,
            "image_filename": image_filename,
            "file_filename": file_a_filename,
            "file_b_filename": file_b_filename,
            "created_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "created_by": "auto_import"
        }
        
        tasks_db[task_id] = new_task
        added_count += 1

    save_tasks(tasks_db)
    print(f"Успешно обработано и добавлено задач: {added_count}")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Использование: python import_tasks.py путь/к/папке")
        print("Пример: python import_tasks.py ./19-21_dz1")
        sys.exit(1)
    
    process_folder(sys.argv[1])
