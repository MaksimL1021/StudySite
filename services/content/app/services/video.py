"""Video service — видео-разборы работ номера.

Разбор привязан к блоку грани: в блоке идут задачи одной работы, видео у них
общее. Файл разбора лежит в нашем хранилище рядом с картинками задач, наружу
идёт подписанная ссылка — значит, разбор закрыт тем же гейтом по доступу к
курсу, что и остальной платный контент.
"""

from collections.abc import Sequence
from typing import BinaryIO

from app.core.config import Settings
from app.core.exceptions import NotFoundError, ValidationError
from app.core.storage import delete_object, presigned_get_url
from app.models.video import ContentVideo
from app.repositories.task import ContentTaskRepository
from app.repositories.video import VideoRepository
from app.services.video_file import store_video
from sfc_schemas.content import Timecode, VideoSchema


class VideoService:
    """Business layer for work videos."""

    def __init__(
        self, repo: VideoRepository, tasks: ContentTaskRepository, settings: Settings
    ) -> None:
        self._repo = repo
        self._tasks = tasks
        self._settings = settings

    def _to_out(self, video: ContentVideo) -> VideoSchema:
        return VideoSchema(
            id=video.id,
            number=video.number,
            gran_slug=video.gran_slug,
            video_url=presigned_get_url(
                video.file_key, self._settings, ttl=self._settings.s3_video_url_ttl
            ),
            timecodes=[Timecode(**t) for t in (video.timecodes or [])],
        )

    async def list_for_number(self, number: str) -> list[VideoSchema]:
        """Разборы всех работ номера, с подписанными ссылками на файлы."""
        videos: Sequence[ContentVideo] = await self._repo.list_for_number(number)
        return [self._to_out(v) for v in videos]

    async def upsert(
        self,
        number: str,
        gran_slug: str,
        timecodes: list[Timecode],
        filename: str | None,
        stream: BinaryIO | None,
        content_type: str,
    ) -> VideoSchema:
        """Завести или переписать разбор работы.

        Файл необязателен при правке: чаще всего меняют только таймкоды, и
        перезаливать ради этого сотни мегабайт бессмысленно. Для новой записи
        файл обязателен — разбор без видео не разбор.
        """
        blocks = await self._tasks.blocks_of(number)
        if gran_slug not in blocks:
            raise ValidationError(f"в номере {number} нет работы «{gran_slug}»")

        video = await self._repo.get(number, gran_slug)
        marks = [{"time": t.time, "label": t.label} for t in timecodes] or None

        if stream is None:
            if video is None:
                raise ValidationError("нужен файл разбора")
            video.timecodes = marks
            return self._to_out(video)

        key = store_video(
            f"videos/{number}/{gran_slug}", filename, stream, content_type, self._settings
        )

        if video is None:
            video = await self._repo.add(
                ContentVideo(number=number, gran_slug=gran_slug, file_key=key, timecodes=marks)
            )
            return self._to_out(video)

        previous = video.file_key
        video.file_key = key
        video.timecodes = marks
        # Сменилось расширение — старый файл больше не нужен и место занимать не
        # должен: разборы тяжёлые.
        if previous and previous != key:
            delete_object(previous, self._settings)
        return self._to_out(video)

    async def delete(self, number: str, gran_slug: str) -> None:
        """Убрать разбор работы вместе с файлом. 404, если его нет."""
        video = await self._repo.get(number, gran_slug)
        if video is None:
            raise NotFoundError(f"у работы «{gran_slug}» номера {number} нет разбора")
        key = video.file_key
        await self._repo.delete(video)
        delete_object(key, self._settings)
