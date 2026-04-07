"""Canonical seed data for variants trees (real/yandex/author)."""

from typing import Any

# Константы seed-структуры для вариантов

REAL_VARIANTS: list[dict[str, Any]] = [
    {
        "group_title": "Учебный год 2025/2026",
        "variants": [
            {"title": "Демоверсия", "url": "https://kompege.ru/variant?kim=25107025"},
            {"title": "ЕГКР 13.12.25", "url": "https://kompege.ru/variant?kim=25135392"},
            {"title": "Апробация 04.03.26", "url": "https://kompege.ru/variant?kim=25163454"},
            {"title": "Апробация 04.03.26 ||", "url": "https://kompege.ru/variant?kim=25164989"},
        ],
    }
]

YANDEX_VARIANTS: list[dict[str, Any]] = [
    {
        "group_title": "Учебный год 2025/2026",
        "variants": [
            {
                "title": "Вариант 1",
                "url": "https://education.yandex.ru/ege/inf/variants/1decd02c-afee-4aa5-8ec7-894193d09b6d/task/1?start=1",
            },
            {
                "title": "Вариант 2",
                "url": "https://education.yandex.ru/ege/inf/variants/1a3ef411-5279-45cd-b289-f28ce60c1e98/task/1?start=1",
            },
            {
                "title": "Вариант 3",
                "url": "https://education.yandex.ru/ege/inf/variants/b6ef96f5-76bf-4431-944a-41dc71fae510/task/1?start=1",
            },
            {
                "title": "Вариант 4",
                "url": "https://education.yandex.ru/ege/inf/variants/150e8d92-f069-48fc-8fc9-19abe03284de/task/1?start=1",
            },
            {
                "title": "Вариант 5",
                "url": "https://education.yandex.ru/ege/inf/variants/a6a4b4dd-d13a-41ef-966e-116b4d116acc/task/1?start=1",
            },
            {
                "title": "Вариант 6",
                "url": "https://education.yandex.ru/ege/inf/variants/1702dcb6-47f6-4681-8306-545fc6426aa5/task/1?start=1",
            },
            {
                "title": "Вариант 7",
                "url": "https://education.yandex.ru/ege/inf/variants/f8ea37b1-c785-4244-b1d0-f931a42a12e6/task/1?start=1",
            },
            {
                "title": "Вариант 8",
                "url": "https://education.yandex.ru/ege/inf/variants/df420cd1-49fb-4a15-9fbe-53256c5ba422/task/1?start=1",
            },
        ],
    }
]

AUTHOR_VARIANTS: list[dict[str, Any]] = [
    {
        "year": "Учебный год 2025/2026",
        "authors": [
            {
                "author_name": "В. Лашин и К. Иглина",
                "variants": [
                    {"title": "Вариант 1", "url": "https://kompege.ru/variant?kim=25114534"},
                    {"title": "Вариант 2", "url": "https://kompege.ru/variant?kim=25116548"},
                    {"title": "Вариант 3", "url": "https://kompege.ru/variant?kim=25120738"},
                    {"title": "Вариант 4", "url": "https://kompege.ru/variant?kim=25126584"},
                    {"title": "Вариант 5", "url": "https://kompege.ru/variant?kim=25136078"},
                    {"title": "Вариант 6", "url": "https://kompege.ru/variant?kim=25147031"},
                    {"title": "Вариант 7", "url": "https://kompege.ru/variant?kim=25155916"},
                    {"title": "Вариант 8", "url": "https://kompege.ru/variant?kim=25167211"},
                ],
            },
            {
                "author_name": "Л. Шастин и Д. Бахтиева",
                "variants": [
                    {"title": "Вариант 1", "url": "https://kompege.ru/variant?kim=25112400"},
                    {"title": "Вариант 2", "url": "https://kompege.ru/variant?kim=25121225"},
                    {"title": "Вариант 3", "url": "https://kompege.ru/variant?kim=25141101"},
                    {"title": "Вариант 4", "url": "https://kompege.ru/variant?kim=25141693"},
                    {"title": "Вариант 5", "url": "https://kompege.ru/variant?kim=25149146"},
                    {"title": "Вариант 6", "url": "https://kompege.ru/variant?kim=25143017"},
                    {"title": "Вариант 7", "url": "https://kompege.ru/variant?kim=25165560"},
                ],
            },
            {
                "author_name": "С. Сергеев и М. Вардоева",
                "variants": [
                    {"title": "Вариант 1", "url": "https://kompege.ru/variant?kim=25122069"},
                    {"title": "Вариант 2", "url": "https://kompege.ru/variant?kim=25124687"},
                    {"title": "Вариант 3", "url": "https://kompege.ru/variant?kim=25134173"},
                    {"title": "Вариант 4", "url": "https://kompege.ru/variant?kim=25142942"},
                    {"title": "Вариант 5", "url": "https://kompege.ru/variant?kim=25151832"},
                ],
            },
            {
                "author_name": "Д. Байт",
                "variants": [
                    {"title": "Вариант 1", "url": "https://kompege.ru/variant?kim=25109507"},
                    {"title": "Вариант 2", "url": "https://kompege.ru/variant?kim=25115343"},
                    {"title": "Вариант 3", "url": "https://kompege.ru/variant?kim=25124397"},
                    {"title": "Вариант 4", "url": "https://kompege.ru/variant?kim=25135264"},
                    {"title": "Вариант 5", "url": "https://kompege.ru/variant?kim=25143077"},
                    {"title": "Вариант 6", "url": "https://kompege.ru/variant?kim=25154203"},
                ],
            },
            {
                "author_name": "А. Рогов",
                "variants": [
                    {"title": "Вариант 1", "url": "https://kompege.ru/variant?kim=25138308"},
                    {"title": "Вариант 2", "url": "https://kompege.ru/variant?kim=25138309"},
                    {"title": "Вариант 3", "url": "https://kompege.ru/variant?kim=25138311"},
                    {"title": "Вариант 4", "url": "https://kompege.ru/variant?kim=25138312"},
                    {"title": "Вариант 5", "url": "https://kompege.ru/variant?kim=25138313"},
                    {"title": "Вариант 6", "url": "https://kompege.ru/variant?kim=25138319"},
                    {"title": "Вариант 7", "url": "https://kompege.ru/variant?kim=25140442"},
                    {"title": "Вариант 8", "url": "https://kompege.ru/variant?kim=25140443"},
                    {"title": "Вариант 9", "url": "https://kompege.ru/variant?kim=25140444"},
                    {"title": "Вариант 10", "url": "https://kompege.ru/variant?kim=25140445"},
                ],
            },
        ],
    }
]
