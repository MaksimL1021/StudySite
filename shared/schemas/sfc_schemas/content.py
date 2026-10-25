"""Схемы сервиса content — редакторский материал курса (задания, объявления,
позже видео).

Контент организован по номерам ЕГЭ: номер → грань (КР/ДЗ/повторение/новый) →
задача. Бинарь (картинки задач, приложения, видео) лежит в S3; здесь ходят только
метаданные и коротко-живущие подписанные ссылки на объекты. Правильные ответы
клиенту НЕ отдаются (проверка ввода будет серверной) — в этих схемах их нет.

Идентификаторы задач совпадают по смыслу с item_id прогресса (namespace `works`):
контент и отметки «пройдено» сшиваются по одному ключу.
"""

from datetime import date
from enum import StrEnum
from uuid import UUID

from pydantic import BaseModel, Field, field_validator

from sfc_schemas.common import ORMModel


class Face(StrEnum):
    """Грань номера. У задачи может быть не проставлена, пока идёт канонизация
    исходных папок (в выгрузке грани названы вразнобой)."""

    kr = "kr"  # классная работа
    dz = "dz"  # домашняя работа
    repeat = "repeat"  # повторение
    new = "new"  # новый тип задач


class TaskOut(BaseModel):
    """Одна задача номера. `answer` показывается на странице разбора по кнопке
    (может быть None, если ответ пока не известен)."""

    id: str
    number: str
    subnumber: int
    gran_slug: str
    face: Face | None = None
    # Подписанная ссылка на скриншот условия (коротко живёт). None, когда условие
    # уже есть текстом (`body_text`): такой скриншот не показывается, поэтому его и
    # не подписываем — на больших номерах это основная трата времени эндпоинта.
    image_url: str | None = None
    answer: str | None = None
    # Текст условия (markdown), если задача только текстовая. None → показываем картинку
    # (`image_url`): в задании есть рисунок/схема.
    body_text: str | None = None
    # Подписанная ссылка на картинку-иллюстрацию для «гибридной» задачи: условие идёт
    # текстом (`body_text`), а непереводимый фрагмент (граф-схема, чертёж) показывается
    # рисунком ПОД текстом. None → иллюстрации нет.
    figure_url: str | None = None
    # Подписанная ссылка на приложенный файл с входными данными (задачи, которые
    # нужно решать программой). None — скачивать нечего.
    file_url: str | None = None
    # Второй приложенный файл («Б» вариант, например №27) — не None только вместе
    # с file_url; тогда фронт рисует две подписанные кнопки «А»/«Б» вместо одной.
    file_url_b: str | None = None


class NumberSummary(BaseModel):
    """Строка списка номеров: id карточки и сколько в нём задач."""

    id: str
    task_count: int


class BlockTitle(BaseModel):
    """Название одной работы номера, заданное редактором.

    Работы адресуются слагом папки из выгрузки (`кр1`, `сплиты_дз`), и он же
    служит ключом отметки «пройдено», поэтому переименовать саму работу нельзя —
    название ходит рядом. Работы, которой название не задали, в списке просто нет:
    страница подписывает её значением по умолчанию.
    """

    gran_slug: str
    title: str


class BlockTitleIn(BaseModel):
    """Правка названия работы из админки. Пустой `title` стирает название и
    возвращает работе подпись по умолчанию."""

    number: str = Field(min_length=1, max_length=16)
    gran_slug: str = Field(min_length=1, max_length=96)
    title: str = Field(max_length=120)


class NumberDetail(BaseModel):
    """Номер целиком: его задачи (с подписанными ссылками на картинки) и названия
    работ, которые задал редактор."""

    id: str
    tasks: list[TaskOut]
    blocks: list[BlockTitle] = Field(default_factory=list)


class FaceBlocks(BaseModel):
    """Грань и id её блоков (слаги папок-граней) — без задач и картинок."""

    face: Face
    blocks: list[str]


class NumberSkeleton(BaseModel):
    """Лёгкий «скелет» номера: только грани, id блоков и названия работ. Хватает,
    чтобы посчитать готовность (сколько блоков отмечено «пройдено») на гриде и в
    «Плане» и подписать работы так же, как на странице номера, не таская картинки и
    подписанные ссылки."""

    id: str
    faces: list[FaceBlocks]
    blocks: list[BlockTitle] = Field(default_factory=list)


class NumberTemplateSchema(BaseModel):
    """Бывают ли в номере приложенные файлы — по его собственным задачам.

    У номеров разная структура: к №27 идёт по два файла входных данных, а у №5 их
    не бывает вовсе. Админка по этому шаблону решает, показывать ли кнопки файлов,
    и сервис им же валидирует замену: приложить файл к номеру, где файлов нет,
    значит сломать единообразие.

    Пустой номер (задач ещё нет) не ограничивает ничего: структуры пока нет.
    """

    number: str
    allows_file: bool
    allows_file_b: bool
    # Какие расширения приложенных файлов в номере уже встречаются — подсказка форме.
    file_suffixes: list[str] = Field(default_factory=list)


class Timecode(BaseModel):
    """Метка нашего видео-разбора: время и о чём этот кусок."""

    time: str = Field(min_length=1, max_length=16)
    label: str = Field(min_length=1, max_length=200)


class VideoSchema(BaseModel):
    """Видео-разбор работы, как его отдаёт бэкенд.

    Файл лежит в нашем хранилище, наружу идёт коротко живущая подписанная ссылка —
    тот же приём, что у картинок задач.
    """

    id: UUID
    number: str
    gran_slug: str
    video_url: str
    timecodes: list[Timecode] = Field(default_factory=list)

    @field_validator("timecodes", mode="before")
    @classmethod
    def _none_is_empty(cls, value: object) -> object:
        """Отсутствие таймкодов лежит в базе как NULL, клиенту отдаём пустой список."""
        return value or []


class VariantIn(BaseModel):
    """Черновик варианта из админки: только витрина. Сам разбор (файл и таймкоды)
    заводится отдельно, на странице варианта, — там же, где его видно."""

    id: str = Field(min_length=1, max_length=64, pattern=r"^[a-z0-9][a-z0-9-]*$")
    year: str = Field(min_length=1, max_length=16)
    section: str = Field(min_length=1, max_length=200)
    name: str = Field(min_length=1, max_length=200)
    source_url: str = Field(min_length=1, max_length=500)


class VariantUpdate(BaseModel):
    """Правка варианта. `id` не меняется: по нему стоят отметки «решено».
    Разбор эта правка не трогает — он живёт своими эндпоинтами."""

    year: str = Field(min_length=1, max_length=16)
    section: str = Field(min_length=1, max_length=200)
    name: str = Field(min_length=1, max_length=200)
    source_url: str = Field(min_length=1, max_length=500)


class VariantSchema(BaseModel):
    """Вариант витрины вместе с нашим разбором.

    `video_url` — коротко живущая подписанная ссылка на файл разбора (тот же приём,
    что у картинок задач и разборов работ). None — разбора нет, страница варианта
    покажет пунктирную рамку вместо плеера.
    """

    id: str
    year: str
    section: str
    name: str
    source_url: str
    video_url: str | None = None
    timecodes: list[Timecode] = Field(default_factory=list)
    position: int


class TaskAnswerUpdate(BaseModel):
    """Правка ответа задачи из админки. Пустая строка стирает ответ («пока не
    известен»): у части задач ответа действительно нет."""

    task_id: str = Field(min_length=1, max_length=256)
    answer: str = Field(max_length=4000)


class TaskBodyUpdate(BaseModel):
    """Правка условия задачи (расшифровка скриншота в markdown).

    Пустая строка возвращает задачу к картинке: условие снова берётся из
    скриншота, как было до расшифровки.
    """

    task_id: str = Field(min_length=1, max_length=256)
    body_text: str = Field(max_length=20000)


class AnnouncementIn(BaseModel):
    """Черновик объявления, который пишет админ или помощник. `date` — дата, под
    которой объявление стоит в ленте (она же ключ сортировки), а не момент записи:
    её выставляет автор."""

    date: date
    title: str = Field(min_length=1, max_length=200)
    text: str = Field(min_length=1, max_length=4000)


class AnnouncementSchema(ORMModel):
    """Объявление курса, как его видят и ученик (лента), и редактор (правка).
    `id` служит и ключом отметки «прочитано» в прогрессе (namespace
    `announcements`)."""

    id: UUID
    course_id: str
    date: date
    title: str
    text: str
