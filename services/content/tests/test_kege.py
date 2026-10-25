"""Разбор архива KompEGE на куске разметки в том виде, в каком она лежит в JS-чанке."""

from app.kege import parse_archive

MARKUP = (
    '<div class="main" data-v-1><h1 data-v-1>Варианты за 2026/27 учебный год</h1>'
    '<div data-v-1><span style="font-weight:600;" data-v-1>Открытые пробники</span><br>'
    '<div class="variant" data-v-1><a href="/variant?kim=25208834" data-v-1>Демоверсия</a>\\xA0 '
    '<a href="https://rutube.ru/video/x" data-v-1><img src="data:x"></a></div></div>'
    '<div data-v-1><span style="font-weight:600;" data-v-1>Варианты от Э. Носирова</span>'
    '<div class="variant" data-v-1><a href="/variant?kim=25216779" data-v-1>Вариант #1</a></div>'
    '<div class="variant" data-v-1><a href="/variant?kim=25216779" data-v-1>Вариант #1</a></div>'
    '<div class="variant" data-v-1><a href="/variant?kim=25121892" data-v-1>Тыквенный гроб 😈</a></div>'
    "</div><h1 data-v-1>Варианты за 2024/25 учебный год</h1>"
    '<span style="font-weight:600;" data-v-1>Варианты от Яндекса</span>'
    '<div class="variant" data-v-1><a href="https://vk.cc/cBeoFF" data-v-1>Вариант I</a></div>'
)


def test_parses_years_sections_and_names() -> None:
    items = parse_archive(MARKUP)
    assert [(i.year, i.section, i.name) for i in items] == [
        ("2026/2027", "Открытые пробники", "Демоверсия"),
        ("2026/2027", "Варианты от Э. Носирова", "Вариант 1"),
        ("2026/2027", "Варианты от Э. Носирова", "Тыквенный гроб"),
        ("2024/2025", "Варианты от Яндекса", "Вариант I"),
    ]


def test_kim_and_external_links() -> None:
    demo, nosirov, _, yandex = parse_archive(MARKUP)
    assert demo.slug == "kim-25208834"
    assert demo.key == "kim:25208834"
    assert demo.source_url == "https://kompege.ru/variant?kim=25208834"
    assert nosirov.kim == "25216779"
    assert yandex.kim is None
    assert yandex.key == "url:https://vk.cc/cBeoFF"
    assert yandex.slug.startswith("ext-")
