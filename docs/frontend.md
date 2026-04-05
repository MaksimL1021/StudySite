# Frontend и шаблоны

## 1. Технологии

- Jinja2 templates
- Vanilla JS (inline + /static/js/api.js)
- Постепенный переход к модульному JS в /static/js/core
- CSS: единый файл /static/css/main.css
- SortableJS (CDN) для drag-and-drop

## 2. Базовый шаблон

app/templates/base.html отвечает за:

- общий header/footer;
- подсветку активного раздела;
- кнопку "Изменить" для admin;
- глобальные модальные окна;
- глобальные скрипты finish/restart/edit mode;
- подключение /static/js/api.js.

С этапа modularization:

- edit-mode логика вынесена в /static/js/core/edit-mode.js;
- base.html оставляет совместимость через window.toggleEditMode для существующих onclick в шаблонах.

## 3. Разделы UI

- home.html — карточки входа в разделы.
- numbers.html — сетка номеров.
- number_detail.html — выбор КР/ДЗ и версий (kr2/dz2).
- variants.html — вкладки real/author/yandex, admin CRUD и reorder.
- links.html — список ссылок и admin reorder.
- admin.html — управление пользователями.

## 4. Семейство шаблонов ДЗ

Папка app/templates/dz:

- Шаблон1.html — базовый тип, одиночный ответ.
- Шаблон2.html — вариант с файлами.
- Шаблон3.html — парные ответы.
- Шаблон4.html — специальная форма для 19-21.
- Шаблон5_base.html — таблица для задачи 25.
- Шаблон5.html — конфигурация matrix_columns = 2.
- Шаблон6.html — двухчастные ответы.
- Шаблон7.html — структура с блоками A/B.

ДЗ-страницы поддерживают:

- сохранение ответов в localStorage;
- финальный экран результатов;
- режим "решать заново";
- проверку по data-answer в карточке задачи.

## 5. Семейство шаблонов КР

Папка app/templates/kr:

- Шаблон1.html
- Шаблон2.html
- Шаблон3.html

Логика КР:

- вместо сохранения ответа пользователь раскрывает правильный ответ кнопкой "Показать ответ";
- есть навигация по карточкам задач.
- в KR шаблонах, где ответ хранится строкой с разделителем `;`, каждая часть отображается с новой строки.

## 6. Макросы и переиспользование

app/templates/macros/components.html:

- pill
- button
- number_card
- variant_card
- variants_grid
- variants_group
- resource_row

## 7. Admin inline editor

app/templates/admin/inline_editor.html:

- modal добавления новой задачи;
- динамический UI ответа по template_type;
- drag&drop сортировка задач в .task-list;
- кнопки удаления задач;
- переключение обязательности Файл А/Файл Б по номеру/шаблону.

## 8. Слабые места фронтенда

1. Большое количество inline-скриптов в шаблонах.
2. Часть бизнес-логики проверки ответов выполняется на клиенте.
3. Повторяемость CSS/JS блоков между шаблонами 1..7.
4. Зависимость от CDN SortableJS без локального fallback.
