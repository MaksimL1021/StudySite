"""Data-access layer for content tasks — the only place that talks to the DB session."""

from collections.abc import Sequence

from sqlalchemy import func, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.task import ContentTask


class ContentTaskRepository:
    """Read/write access to the content_tasks table."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def number_counts(self) -> Sequence[tuple[str, int]]:
        """Return ``(number, task_count)`` for every номер that has tasks."""
        result = await self._session.execute(
            select(ContentTask.number, func.count()).group_by(ContentTask.number)
        )
        return [(number, count) for number, count in result.all()]

    async def all_face_blocks(self) -> Sequence[tuple[str, str, str]]:
        """Все тройки (номер, грань, слаг-блок) с проставленной гранью — для скелета."""
        result = await self._session.execute(
            select(ContentTask.number, ContentTask.face, ContentTask.gran_slug)
            .where(ContentTask.face.is_not(None))
            .group_by(ContentTask.number, ContentTask.face, ContentTask.gran_slug)
        )
        # `face` в модели шире (может быть NULL), фильтр стоит в самом запросе;
        # повторяем его здесь, чтобы тип строки сходился без приведения.
        return [(number, face, gran) for number, face, gran in result.all() if face is not None]

    async def list_without_answer(self) -> Sequence[ContentTask]:
        """Задачи, у которых ответа нет, в порядке номер → блок → подномер.

        Номер сортируем в базе как текст: правильный порядок ЕГЭ («2» перед «10»)
        всё равно наводит сервис, он единственный знает про «19-21».
        """
        result = await self._session.execute(
            select(ContentTask)
            .where(or_(ContentTask.answer.is_(None), ContentTask.answer == ""))
            .order_by(ContentTask.number, ContentTask.gran_slug, ContentTask.subnumber)
        )
        return result.scalars().all()

    async def get(self, task_id: str) -> ContentTask | None:
        """Одна задача по ключу; None, если такой нет."""
        return await self._session.get(ContentTask, task_id)

    async def list_for_number(self, number: str) -> Sequence[ContentTask]:
        """Return a номер's tasks, ordered by грань then подномер."""
        result = await self._session.execute(
            select(ContentTask)
            .where(ContentTask.number == number)
            .order_by(ContentTask.gran_slug, ContentTask.subnumber)
        )
        return result.scalars().all()

    async def blocks_of(self, number: str) -> set[str]:
        """Слаги блоков номера — по ним проверяется, к чему цепляют разбор."""
        result = await self._session.execute(
            select(ContentTask.gran_slug).where(ContentTask.number == number).distinct()
        )
        return {slug for (slug,) in result.all()}

    async def structure(self, number: str) -> tuple[int, int, int]:
        """Счётчики номера: (всего задач, с файлом, со вторым файлом)."""
        result = await self._session.execute(
            select(
                func.count(),
                func.count().filter(ContentTask.file_key.is_not(None)),
                func.count().filter(ContentTask.file_key_b.is_not(None)),
            ).where(ContentTask.number == number)
        )
        total, files, files_b = result.one()
        return int(total), int(files), int(files_b)

    async def file_keys(self, number: str) -> Sequence[str]:
        """Ключи приложенных файлов номера — из них форма узнаёт привычные расширения."""
        result = await self._session.execute(
            select(ContentTask.file_key, ContentTask.file_key_b).where(ContentTask.number == number)
        )
        return [key for row in result.all() for key in row if key]

    async def upsert(self, task: ContentTask) -> None:
        """Insert or update one task by its key (idempotent re-import)."""
        await self._session.merge(task)

    async def set_body_text(self, task_id: str, body_text: str) -> bool:
        """Set the transcribed condition text on one task. False if no such task."""
        task = await self._session.get(ContentTask, task_id)
        if task is None:
            return False
        task.body_text = body_text
        return True

    async def set_figure_key(self, task_id: str, figure_key: str) -> bool:
        """Set the illustration image's bucket key (hybrid text+picture tasks).
        False if no such task."""
        task = await self._session.get(ContentTask, task_id)
        if task is None:
            return False
        task.figure_key = figure_key
        return True

    async def set_file_key(self, task_id: str, file_key: str) -> bool:
        """Set the attached input-data file's bucket key. False if no such task."""
        task = await self._session.get(ContentTask, task_id)
        if task is None:
            return False
        task.file_key = file_key
        return True

    async def set_file_key_b(self, task_id: str, file_key_b: str) -> bool:
        """Set the second attached file's bucket key («Б» вариант). False if no such task."""
        task = await self._session.get(ContentTask, task_id)
        if task is None:
            return False
        task.file_key_b = file_key_b
        return True

    async def set_answer(self, task_id: str, answer: str) -> bool:
        """Set the task's answer (single value or multi-line, e.g. table answers).
        False if no such task."""
        task = await self._session.get(ContentTask, task_id)
        if task is None:
            return False
        task.answer = answer
        return True

    async def set_face_for_gran(self, number: str, gran_slug: str, face: str) -> int:
        """Точечно переопределяет канонич. грань для всех задач (номер, слаг-грани) -
        когда автоопределение по имени слага (``canonical_face``) ошиблось (например
        слаг содержит "новый", но по факту это обычные КР/ДЗ, а не NEW). Возвращает
        число обновлённых строк."""
        result = await self._session.execute(
            update(ContentTask)
            .where(ContentTask.number == number, ContentTask.gran_slug == gran_slug)
            .values(face=face)
            .returning(ContentTask.id)
        )
        return len(result.all())
