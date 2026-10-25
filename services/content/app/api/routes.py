"""Content HTTP endpoints. Routes stay thin — they only translate to/from schemas.

Gated by a valid access token: course content is paid material. Per-course
entitlement checks (via the access service) come on top of auth later.
"""

import json
import re
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, File, Form, UploadFile, status

from app.api.deps import (
    AdminDep,
    AnnouncementServiceDep,
    BlockServiceDep,
    ContentServiceDep,
    CourseAccessDep,
    CurrentUserIdDep,
    EditorDep,
    VariantServiceDep,
    VideoServiceDep,
)
from app.core.exceptions import ValidationError
from app.services.content import FileSlot, UploadedFile
from sfc_schemas.content import (
    AnnouncementIn,
    AnnouncementSchema,
    BlockTitle,
    BlockTitleIn,
    NumberDetail,
    NumberSkeleton,
    NumberSummary,
    NumberTemplateSchema,
    TaskAnswerUpdate,
    TaskBodyUpdate,
    TaskOut,
    Timecode,
    VariantIn,
    VariantSchema,
    VariantUpdate,
    VideoSchema,
)

router = APIRouter(prefix="/content", tags=["content"])

# Все эндпоинты платные: доступ гейтится по активному гранту на курс `?course=...`
# (CourseAccessDep). CurrentUserIdDep оставляем как явную отметку «нужен вход».


@router.get("/numbers", response_model=list[NumberSummary])
async def list_numbers(
    user_id: CurrentUserIdDep, _access: CourseAccessDep, service: ContentServiceDep
) -> list[NumberSummary]:
    """List every номер that has tasks (ЕГЭ order)."""
    return await service.list_numbers()


@router.get("/skeleton", response_model=list[NumberSkeleton])
async def read_skeleton(
    user_id: CurrentUserIdDep, _access: CourseAccessDep, service: ContentServiceDep
) -> list[NumberSkeleton]:
    """Lightweight skeleton of every номер (faces → block ids) for progress stats."""
    return await service.skeleton()


@router.get("/numbers/{number}", response_model=NumberDetail)
async def get_number(
    number: str, user_id: CurrentUserIdDep, _access: CourseAccessDep, service: ContentServiceDep
) -> NumberDetail:
    """Return one номер with its tasks (signed image URLs)."""
    return await service.get_number(number)


async def _read_upload(file: UploadFile | None) -> UploadedFile | None:
    """Прочитать загруженный файл формы; пустое поле формы считаем отсутствием файла
    (браузер присылает пустую часть, если input остался пустым)."""
    if file is None or not file.filename:
        return None
    return UploadedFile(
        filename=file.filename,
        content_type=file.content_type or "application/octet-stream",
        data=await file.read(),
    )


# Время метки: «02:40», «75:00» или «1:02:40». Пара к `parseTime` во фронте
# (`lib/razbor.ts`): секунды и минуты при часах двузначные и до 59.
_TIME_RE = re.compile(r"^(?:(\d{1,2}):([0-5]\d)|(\d{1,3})):([0-5]\d)$")


def _time_seconds(time: str) -> int:
    match = _TIME_RE.match(time.strip())
    if match is None:
        raise ValidationError(f"«{time}» не похоже на время: пиши как 02:40 или 1:02:40")
    hours, minutes_with_hours, minutes, seconds = match.groups()
    if hours is not None:
        return int(hours) * 3600 + int(minutes_with_hours) * 60 + int(seconds)
    return int(minutes) * 60 + int(seconds)


def _parse_timecodes(raw: str) -> list[Timecode]:
    """Таймкоды едут в форме строкой JSON: multipart других структур не знает.

    Проверяем формат времени и кладём по возрастанию: плеер режет линию на главы
    по порядку меток, и перепутанный порядок давал бы куски отрицательной ширины.
    Форма проверяет то же самое, но запрос может прийти и в обход неё.
    """
    try:
        items = [Timecode(**item) for item in json.loads(raw)]
    except (ValueError, TypeError) as exc:
        raise ValidationError("таймкоды пришли в непонятном виде") from exc
    timed = sorted(((_time_seconds(t.time), t) for t in items), key=lambda pair: pair[0])
    for (prev, _), (cur, t) in zip(timed, timed[1:], strict=False):
        if prev == cur:
            raise ValidationError(f"две метки на одно время: {t.time}")
    return [t for _, t in timed]


# Правка задач из админки. Права те же, что и у объявлений: пишет редактор (админ
# или помощник). id задачи — это ключ объекта в бакете (со слэшами и кириллицей),
# поэтому он едет в теле или в форме, а не в пути. Заводятся задачи по-прежнему
# выгрузкой (`app.import_*`), из админки их только правят.


@router.get("/numbers/{number}/template", response_model=NumberTemplateSchema)
async def read_number_template(
    number: str, editor: EditorDep, service: ContentServiceDep
) -> NumberTemplateSchema:
    """Бывают ли в номере приложенные файлы: по этому шаблону админка показывает
    кнопки файлов, а сервис валидирует замену."""
    return await service.number_template(number)


@router.get("/tasks/without-answer", response_model=list[TaskOut])
async def list_tasks_without_answer(editor: EditorDep, service: ContentServiceDep) -> list[TaskOut]:
    """Задачи без ответа: редактор закрывает их потоком, одну за другой."""
    return await service.tasks_without_answer()


@router.patch("/tasks/body", response_model=TaskOut)
async def update_task_body(
    update: TaskBodyUpdate, editor: EditorDep, service: ContentServiceDep
) -> TaskOut:
    """Переписать условие задачи (расшифровка скриншота). Пустая строка
    возвращает условие к картинке."""
    return await service.set_body(update.task_id, update.body_text)


@router.patch("/tasks/answer", response_model=TaskOut)
async def update_task_answer(
    update: TaskAnswerUpdate, editor: EditorDep, service: ContentServiceDep
) -> TaskOut:
    """Поправить ответ задачи. Пустая строка стирает ответ."""
    return await service.set_answer(update.task_id, update.answer)


@router.delete("/tasks/file", response_model=TaskOut)
async def detach_task_file(
    task_id: str, slot: FileSlot, admin: AdminDep, service: ContentServiceDep
) -> TaskOut:
    """Снять приложенный файл. Только админ: у ученика пропадёт кнопка скачивания,
    а сам объект удаляется из хранилища."""
    return await service.detach_file(task_id, slot)


@router.put("/tasks/file", response_model=TaskOut)
async def replace_task_file(
    editor: EditorDep,
    service: ContentServiceDep,
    task_id: Annotated[str, Form()],
    slot: Annotated[FileSlot, Form()],
    file: Annotated[UploadFile, File()],
) -> TaskOut:
    """Заменить приложенный файл с входными данными («А» или «Б»)."""
    upload = await _read_upload(file)
    if upload is None:
        raise ValidationError("файл не выбран")
    return await service.replace_file(task_id, slot, upload)


# Названия работ номера. Слаг работы менять нельзя (по нему стоят отметки
# «пройдено»), поэтому название ходит отдельной строкой: читается вместе с
# номером (NumberDetail.blocks), пишется редактором, удаляется админом.


@router.put("/blocks", response_model=list[BlockTitle])
async def set_block_title(
    update: BlockTitleIn, editor: EditorDep, service: BlockServiceDep
) -> list[BlockTitle]:
    """Назвать работу номера. Пустое название возвращает подпись по умолчанию."""
    return await service.set_title(update.number, update.gran_slug, update.title)


@router.delete("/blocks", status_code=status.HTTP_204_NO_CONTENT)
async def delete_block_title(
    number: str, block: str, admin: AdminDep, service: BlockServiceDep
) -> None:
    """Убрать название работы: она вернётся к подписи по умолчанию."""
    await service.delete(number, block)


# Видео-разборы работ номера. Чтение — по доступу к курсу (как и сам контент),
# запись — редактору, удаление — админу.


@router.get("/numbers/{number}/videos", response_model=list[VideoSchema])
async def list_number_videos(
    number: str,
    user_id: CurrentUserIdDep,
    _access: CourseAccessDep,
    service: VideoServiceDep,
) -> list[VideoSchema]:
    """Разборы всех работ номера: по одному на блок грани."""
    return await service.list_for_number(number)


@router.put("/videos", response_model=VideoSchema)
async def upsert_video(
    editor: EditorDep,
    service: VideoServiceDep,
    number: Annotated[str, Form()],
    gran_slug: Annotated[str, Form()],
    timecodes: Annotated[str, Form()] = "[]",
    file: Annotated[UploadFile | None, File()] = None,
) -> VideoSchema:
    """Завести или переписать разбор работы (редактор).

    Файл едет multipart и уходит в хранилище потоком: разборы тяжёлые, целиком в
    память их поднимать нельзя. При правке файл можно не присылать — тогда
    меняются только таймкоды.
    """
    upload = file if file is not None and file.filename else None
    return await service.upsert(
        number=number,
        gran_slug=gran_slug,
        timecodes=_parse_timecodes(timecodes),
        filename=upload.filename if upload else None,
        stream=upload.file if upload else None,
        content_type=(upload.content_type if upload else None) or "video/mp4",
    )


@router.delete("/videos", status_code=status.HTTP_204_NO_CONTENT)
async def delete_video(number: str, block: str, admin: AdminDep, service: VideoServiceDep) -> None:
    """Убрать разбор работы. Только админ: у учеников на работе стоят отметки."""
    await service.delete(number, block)


# Объявления курса. Чтение — как и остальной контент, по активному доступу к курсу;
# запись — только редакторам (EditorDep: админ и помощники), гранта им не требуется.


@router.get("/announcements", response_model=list[AnnouncementSchema])
async def list_announcements(
    course: str,
    user_id: CurrentUserIdDep,
    _access: CourseAccessDep,
    service: AnnouncementServiceDep,
) -> list[AnnouncementSchema]:
    """Лента объявлений курса, новое сверху."""
    announcements = await service.list_for_course(course)
    return [AnnouncementSchema.model_validate(item) for item in announcements]


@router.post(
    "/announcements", response_model=AnnouncementSchema, status_code=status.HTTP_201_CREATED
)
async def create_announcement(
    course: str,
    draft: AnnouncementIn,
    editor: EditorDep,
    service: AnnouncementServiceDep,
) -> AnnouncementSchema:
    """Опубликовать объявление в курсе (редактор)."""
    announcement = await service.create(course, draft, editor.sub)
    return AnnouncementSchema.model_validate(announcement)


@router.patch("/announcements/{announcement_id}", response_model=AnnouncementSchema)
async def update_announcement(
    announcement_id: UUID,
    draft: AnnouncementIn,
    editor: EditorDep,
    service: AnnouncementServiceDep,
) -> AnnouncementSchema:
    """Переписать объявление (редактор). id сохраняется: по нему стоят отметки
    «прочитано» у учеников."""
    announcement = await service.update(announcement_id, draft)
    return AnnouncementSchema.model_validate(announcement)


@router.delete("/announcements/{announcement_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_announcement(
    announcement_id: UUID, admin: AdminDep, service: AnnouncementServiceDep
) -> None:
    """Удалить объявление. Только админ: помощник пишет и правит, но не убирает
    из ленты то, что ученики уже прочитали."""
    await service.delete(announcement_id)


# Витрина «Варианты»: год → раздел → вариант. Сам вариант решается на источнике,
# у нас витрина и таймкоды разбора. Чтение — по доступу к курсу, запись —
# редактору, удаление — админу (как и у объявлений).


@router.get("/variants", response_model=list[VariantSchema])
async def list_variants(
    user_id: CurrentUserIdDep, _access: CourseAccessDep, service: VariantServiceDep
) -> list[VariantSchema]:
    """Вся витрина вариантов: свежий год сверху."""
    return await service.list_all()


@router.post("/variants", response_model=VariantSchema, status_code=status.HTTP_201_CREATED)
async def create_variant(
    draft: VariantIn, editor: EditorDep, service: VariantServiceDep
) -> VariantSchema:
    """Добавить вариант в витрину (редактор). Разбор заводится отдельно, на
    самой странице варианта."""
    return await service.create(draft)


@router.patch("/variants/{variant_id}", response_model=VariantSchema)
async def update_variant(
    variant_id: str, draft: VariantUpdate, editor: EditorDep, service: VariantServiceDep
) -> VariantSchema:
    """Переписать вариант (редактор). id сохраняется: по нему стоят отметки
    «решено». Разбор эта правка не трогает."""
    return await service.update(variant_id, draft)


@router.delete("/variants/{variant_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_variant(variant_id: str, admin: AdminDep, service: VariantServiceDep) -> None:
    """Убрать вариант из витрины вместе с файлом разбора. Только админ: у учеников
    на нём стоят отметки."""
    await service.delete(variant_id)


@router.put("/variants/{variant_id}/video", response_model=VariantSchema)
async def upsert_variant_video(
    variant_id: str,
    editor: EditorDep,
    service: VariantServiceDep,
    timecodes: Annotated[str, Form()] = "[]",
    file: Annotated[UploadFile | None, File()] = None,
) -> VariantSchema:
    """Завести или переписать разбор варианта (редактор).

    Устроено как разбор работы номера: файл едет multipart и уходит в хранилище
    потоком, а при правке его можно не присылать — тогда меняются только таймкоды.
    """
    upload = file if file is not None and file.filename else None
    return await service.set_video(
        variant_id,
        _parse_timecodes(timecodes),
        filename=upload.filename if upload else None,
        stream=upload.file if upload else None,
        content_type=(upload.content_type if upload else None) or "video/mp4",
    )


@router.delete("/variants/{variant_id}/video", response_model=VariantSchema)
async def delete_variant_video(
    variant_id: str, admin: AdminDep, service: VariantServiceDep
) -> VariantSchema:
    """Убрать разбор варианта: сам вариант остаётся в витрине, у учеников на нём
    стоят отметки «решено». Только админ, как и остальные удаления."""
    return await service.delete_video(variant_id)
