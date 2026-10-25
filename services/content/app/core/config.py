"""Application settings loaded from environment / .env."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration for the content service."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Shared infra database (the content service owns the ``content_*`` tables).
    database_url: str
    # Потолок соединений с базой на процесс: pool_size + max_overflow. Базу делят
    # все сервисы, поэтому сумма потолков должна влезать в её max_connections
    # (100): семь сервисов с базой по 10 = 70, остальное остаётся миграциям,
    # бэкапу и ручному psql.
    db_pool_size: int = 5
    db_max_overflow: int = 5
    # Не держим соединение в пуле дольше получаса: так из него уходят те, что
    # молча умерли на стороне сети или постгреса.
    db_pool_recycle: int = 1800
    # Same JWT secret as auth, so access tokens validate here without a network hop.
    secret_key: str
    jwt_algorithm: str = "HS256"

    root_path: str = ""

    # Единственный курс площадки. Каталога нет: сайт и есть этот курс, а id
    # нужен как ключ объявлений, прогресса и адресов внутри курса.
    course_id: str = "ege-full-2027"

    # S3-compatible object storage holding course content (task images, later video).
    # In prod only these creds/endpoint change; the code is identical.
    s3_endpoint: str
    s3_access_key: str
    s3_secret_key: str
    s3_bucket: str
    s3_region: str = "us-east-1"
    s3_secure: bool = False
    # Адрес хранилища ДЛЯ САМОГО СЕРВИСА. `s3_endpoint` — браузерный: им подписывают
    # ссылки, и в нём стоит localhost или публичный IP. Из контейнера такой адрес
    # ведёт не туда (localhost — это сам контейнер), а класть и удалять объекты
    # сервис должен сам, поэтому для этого берётся имя сервиса в compose-сети.
    # Пусто — ходим по тому же адресу, что и подписываем.
    s3_internal_endpoint: str = ""
    # How long a presigned content URL stays valid, seconds. Все ссылки номера
    # выдаются разом при открытии, а ученик сидит на номере долго, поэтому берём
    # запас на учебную сессию (6 ч), иначе поздно открытые задачи «протухают» и
    # картинка условия не грузится. Гейт по доступу к курсу уже отсекает выдачу.
    s3_url_ttl: int = 21600
    # Отдельный, КОРОТКИЙ срок для разбора. Подписанная ссылка не привязана к
    # ученику: её можно переслать, и пока она жива, курс смотрит кто угодно.
    # У картинок укоротить срок нельзя (см. выше), а у видео можно: плеер на
    # ошибке загрузки сам перезапрашивает ссылку и продолжает с того же места,
    # причём счётчик повторов сбрасывается после каждой удачной загрузки, так
    # что и трёхчасовой просмотр переживает несколько протуханий.
    s3_video_url_ttl: int = 3600

    # Импорт витрины «Варианты» из архива KompEGE (app.sync_variants): берём учебные
    # годы начиная с этого. Старые годы архива в витрину не нужны.
    kege_min_year: str = "2025/2026"


@lru_cache
def get_settings() -> Settings:
    """Return a process-wide cached Settings instance."""
    return Settings()
