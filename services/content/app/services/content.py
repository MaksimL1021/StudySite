"""Content service — the authority on a course's editorial material.

Reads the task catalogue and hands out short-lived signed URLs for the images in
object storage. Answers are never exposed here (input checking will be a separate
server-side endpoint once answers are finalised).
"""

from dataclasses import dataclass
from pathlib import Path
from typing import Literal

from app.core.config import Settings
from app.core.exceptions import NotFoundError, ValidationError
from app.core.storage import delete_object, presigned_get_url, put_object_bytes
from app.models.task import ContentTask
from app.repositories.block import ContentBlockRepository
from app.repositories.task import ContentTaskRepository
from sfc_schemas.content import (
    BlockTitle,
    Face,
    FaceBlocks,
    NumberDetail,
    NumberSkeleton,
    NumberSummary,
    NumberTemplateSchema,
    TaskOut,
)

# Порядок граней, в котором их показывают грид и «План».
FACE_ORDER: tuple[Face, ...] = (Face.kr, Face.dz, Face.repeat, Face.new)

# Какой из двух приложенных файлов задачи меняем: «А» (основной) или «Б» (второй
# вариант входных данных, например у №27).
FileSlot = Literal["a", "b"]

# Что можно приложить к задаче: входные данные к задачам, которые решают программой.
ALLOWED_FILE_SUFFIXES = frozenset({".txt", ".csv", ".xls", ".xlsx", ".ods"})
MAX_FILE_BYTES = 15 * 1024 * 1024


@dataclass(frozen=True)
class UploadedFile:
    """Загруженный из админки файл: имя нужно ради расширения, тип уходит в бакет."""

    filename: str
    content_type: str
    data: bytes


def _number_sort_key(number: str) -> tuple[int, int]:
    """Numeric order for номера, with the combined «19-21» sitting after 19."""
    head, _, tail = number.partition("-")
    return (int(head), int(tail) if tail else 0)


class ContentService:
    """Business layer for reading course content."""

    def __init__(
        self,
        repo: ContentTaskRepository,
        blocks: ContentBlockRepository,
        settings: Settings,
    ) -> None:
        self._repo = repo
        self._blocks = blocks
        self._settings = settings

    async def list_numbers(self) -> list[NumberSummary]:
        """Return every номер that has tasks, in ЕГЭ order."""
        counts = sorted(await self._repo.number_counts(), key=lambda c: _number_sort_key(c[0]))
        return [NumberSummary(id=number, task_count=count) for number, count in counts]

    async def skeleton(self) -> list[NumberSkeleton]:
        """Скелет всех номеров: грани → id блоков и названия работ, без задач и
        картинок. Названия едут сюда же, чтобы «План» подписывал работы так же, как
        страница номера, а не своими «Классная работа 1»."""
        by_number: dict[str, dict[Face, list[str]]] = {}
        for number, face, gran in await self._repo.all_face_blocks():
            by_number.setdefault(number, {}).setdefault(Face(face), []).append(gran)
        titles: dict[str, list[BlockTitle]] = {}
        for block in await self._blocks.list_all():
            titles.setdefault(block.number, []).append(
                BlockTitle(gran_slug=block.gran_slug, title=block.title)
            )
        skeletons: list[NumberSkeleton] = []
        for number in sorted(by_number, key=_number_sort_key):
            faces = [
                FaceBlocks(face=face, blocks=sorted(by_number[number][face]))
                for face in FACE_ORDER
                if face in by_number[number]
            ]
            skeletons.append(NumberSkeleton(id=number, faces=faces, blocks=titles.get(number, [])))
        return skeletons

    async def number_template(self, number: str) -> NumberTemplateSchema:
        """Шаблон номера по его собственным задачам.

        Номера устроены по-разному: у №27 к каждой задаче два файла входных
        данных, а у №5 файлов не бывает вовсе. Админка по этому шаблону решает,
        показывать ли кнопки файлов, и по нему же валидируется замена — иначе в
        номер приезжает то, чего в нём отродясь не было.

        Пустой номер ничего не ограничивает: структуры ещё нет.
        """
        total, files, files_b = await self._repo.structure(number)
        empty = total == 0
        suffixes = sorted({Path(key).suffix.lower() for key in await self._repo.file_keys(number)})
        return NumberTemplateSchema(
            number=number,
            allows_file=empty or files > 0,
            allows_file_b=empty or files_b > 0,
            file_suffixes=suffixes,
        )

    async def tasks_without_answer(self) -> list[TaskOut]:
        """Задачи без ответа — «дыры», которые редактору надо закрыть.

        Порядок номеров тот же, что в сетке (ЕГЭ-порядок, «19-21» после 19), чтобы
        заполнять их подряд и не перескакивать.
        """
        tasks = await self._repo.list_without_answer()
        ordered = sorted(
            tasks, key=lambda t: (_number_sort_key(t.number), t.gran_slug, t.subnumber)
        )
        return [self._to_out(task) for task in ordered]

    async def set_body(self, task_id: str, body_text: str) -> TaskOut:
        """Переписать условие задачи; пустая строка возвращает её к картинке.

        Шаблоном номера тут НЕ ограничиваем, в отличие от замены файла:
        расшифровка скриншота в текст — это и есть способ, которым номер
        переезжает с картинок на markdown, и запрещать её значило бы запретить
        саму работу над контентом.

        Скриншот при расшифровке не трогаем: он ещё нужен, пока текст не
        вычитали, а чистит его отдельный проход (`app.prune_base_images`).
        """
        task = await self._repo.get(task_id)
        if task is None:
            raise NotFoundError(f"задача {task_id} не найдена")
        task.body_text = body_text.strip() or None
        return self._to_out(task)

    async def detach_file(self, task_id: str, slot: FileSlot) -> TaskOut:
        """Снять ошибочно приложенный файл и удалить сам объект.

        Замена файла у админки была, а снятия нет, хотя приложить не тот файл
        легко: ключ объекта задаётся задачей, и чужая таблица так и висит кнопкой
        скачивания у ученика.

        Файл «А» не снимаем, пока есть «Б»: второй вариант входных данных без
        первого не имеет смысла, и такую пару надо разбирать осознанно.
        """
        task = await self._repo.get(task_id)
        if task is None:
            raise NotFoundError(f"задача {task_id} не найдена")
        key = task.file_key_b if slot == "b" else task.file_key
        if not key:
            raise ValidationError("у задачи нет такого файла")
        if slot == "a" and task.file_key_b:
            raise ValidationError("сначала сними файл «Б»: без «А» он не имеет смысла")

        if slot == "b":
            task.file_key_b = None
        else:
            task.file_key = None
        delete_object(key, self._settings)
        return self._to_out(task)

    async def set_answer(self, task_id: str, answer: str) -> TaskOut:
        """Поправить ответ задачи (админка). Пустая строка стирает ответ.

        404, если задачи нет: id задачи — это ключ объекта в бакете, и опечатка
        в нём иначе прошла бы молча.
        """
        task = await self._repo.get(task_id)
        if task is None:
            raise NotFoundError(f"задача {task_id} не найдена")
        task.answer = answer.strip() or None
        return self._to_out(task)

    async def replace_file(self, task_id: str, slot: FileSlot, upload: UploadedFile) -> TaskOut:
        """Заменить приложенный файл с входными данными (админка).

        Ключ объекта строится из самой задачи (номер/грань/подномер), как это
        делает разовый импорт (``app.import_files``), поэтому файл ложится туда
        же, куда лёг бы при обычной выгрузке. Если расширение изменилось, старый
        объект удаляем: он больше ни на что не ссылается.
        """
        task = await self._repo.get(task_id)
        if task is None:
            raise NotFoundError(f"задача {task_id} не найдена")
        if slot == "b" and not task.file_key:
            raise ValidationError("сначала нужен файл «А»")

        # Файлы бывают не у всех номеров. Разрешаем там, где они уже есть по номеру
        # или у самой задачи: вторая проверка нужна, чтобы починить единственный файл
        # в номере, где его больше ни у кого нет.
        template = await self.number_template(task.number)
        slot_filled = task.file_key_b if slot == "b" else task.file_key
        if not slot_filled:
            if not template.allows_file:
                raise ValidationError(f"к задачам номера {task.number} файлы не прикладывают")
            if slot == "b" and not template.allows_file_b:
                raise ValidationError(f"в номере {task.number} второго файла не бывает")

        suffix = Path(upload.filename).suffix.lower()
        if suffix not in ALLOWED_FILE_SUFFIXES:
            allowed = ", ".join(sorted(ALLOWED_FILE_SUFFIXES))
            raise ValidationError(f"такой файл приложить нельзя, допустимы: {allowed}")
        if len(upload.data) > MAX_FILE_BYTES:
            raise ValidationError(f"файл больше {MAX_FILE_BYTES // (1024 * 1024)} МБ")

        key = f"numbers/{task.number}/{task.gran_slug}/{task.subnumber}"
        key += f"-b{suffix}" if slot == "b" else suffix
        put_object_bytes(key, upload.data, self._settings, upload.content_type)

        previous = task.file_key_b if slot == "b" else task.file_key
        if slot == "b":
            task.file_key_b = key
        else:
            task.file_key = key
        if previous and previous != key:
            delete_object(previous, self._settings)
        return self._to_out(task)

    async def get_number(self, number: str) -> NumberDetail:
        """Return one номер with its tasks (signed image URLs). 404 if it has none.

        Названия работ едут вместе с задачами: страница номера рисует их на тех же
        карточках, и отдельный запрос ради одной строки на работу был бы лишним
        хопом через гейт доступа.
        """
        tasks = await self._repo.list_for_number(number)
        if not tasks:
            raise NotFoundError(f"номер {number} не найден")
        titles = await self._blocks.list_for_number(number)
        return NumberDetail(
            id=number,
            tasks=[self._to_out(task) for task in tasks],
            blocks=[BlockTitle(gran_slug=b.gran_slug, title=b.title) for b in titles],
        )

    def _file_url(self, task: ContentTask, key: str | None, suffix: str = "") -> str | None:
        """Подписанная ссылка на приложенный файл; расширение из самого ключа
        (не всегда .txt - бывают и .xlsx/.xls/.ods)."""
        if not key:
            return None
        return presigned_get_url(
            key,
            self._settings,
            download_name=f"{task.number}-{task.subnumber}{suffix}{Path(key).suffix}",
        )

    def _to_out(self, task: ContentTask) -> TaskOut:
        return TaskOut(
            id=task.id,
            number=task.number,
            subnumber=task.subnumber,
            gran_slug=task.gran_slug,
            face=Face(task.face) if task.face else None,
            # Картинку условия подписываем, ТОЛЬКО если её реально покажут: когда у
            # задачи есть body_text, фронт рисует текст (и figure_url, если он есть),
            # а сам скриншот не открывает никогда. Таких задач подавляющее
            # большинство, и подпись каждой ссылки - основная трата времени на этом
            # эндпоинте; заодно объект скриншота у транскрибированных задач уже
            # удалён из бакета (app.prune_base_images), то есть ссылка вела в никуда.
            image_url=(None if task.body_text else presigned_get_url(task.id, self._settings)),
            answer=task.answer,
            body_text=task.body_text,
            figure_url=(
                presigned_get_url(task.figure_key, self._settings) if task.figure_key else None
            ),
            file_url=self._file_url(task, task.file_key, suffix="-А" if task.file_key_b else ""),
            file_url_b=self._file_url(task, task.file_key_b, suffix="-Б"),
        )
