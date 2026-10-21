"""
config.py — Конфигурация приложения.
Загружает настройки из переменных окружения и файла .env.
"""

from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


_BASE_DIR = Path(__file__).resolve().parents[2]
_DEFAULT_DB_PATH = (_BASE_DIR / "data" / "studysite.db").as_posix()


class Settings(BaseSettings):
    PROJECT_NAME: str = "StudySite"
    API_V1_STR: str = "/api/v1"
    SECRET_KEY: str = "change-me-in-production-please"
    DEBUG: bool = True
    DATABASE_URL: str = f"sqlite:///{_DEFAULT_DB_PATH}"

    # Имя, которым подписаны письма с кодами.
    PRODUCT_NAME: str = "StudySite"

    # SMTP-релей. Пустой SMTP_HOST это режим разработки: письмо не уходит никуда,
    # а печатается в лог вместе с кодом, чтобы флоу можно было пройти локально
    # без почтового сервера.
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USERNAME: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_USE_TLS: bool = False  # SMTPS, обычно порт 465
    SMTP_START_TLS: bool = True  # STARTTLS, обычно порт 587
    SMTP_FROM: str = "no-reply@localhost"

    # Сроки жизни кодов. Их же печатает письмо, поэтому менять надо здесь, а не
    # в тексте: шаблон берёт минуты отсюда.
    VERIFICATION_TTL_MINUTES: int = 30
    RESET_TTL_MINUTES: int = 15
    EMAIL_CHANGE_TTL_MINUTES: int = 30
    # Сколько неверных попыток переживает один код, прежде чем его выбросят.
    CODE_MAX_ATTEMPTS: int = 5

    # Рубильник лимита попыток (вход, регистрация, коды). Сами лимиты заданы
    # правилами в app/application/auth/rate_limit.py; переменная нужна, чтобы
    # погасить защиту одной правкой .env, если она начнёт мешать живым людям.
    RATE_LIMIT_ENABLED: bool = True
    # Верить ли X-Real-IP и X-Forwarded-For. Включать ТОЛЬКО за обратным прокси:
    # без прокси заголовок подставляет сам клиент и обходит лимит попыток. Зато
    # за прокси без этого все посетители выглядят одним адресом, и лимит на вход
    # блокирует всех сразу.
    TRUST_PROXY_HEADERS: bool = False

    # Cookie сессии. Secure обязателен, когда сайт на https: иначе cookie
    # уезжает и по голому http.
    SESSION_COOKIE_SECURE: bool = False
    SESSION_MAX_AGE_DAYS: int = 14

    model_config = SettingsConfigDict(env_file=".env", case_sensitive=True)

    @property
    def registration_enabled(self) -> bool:
        """Можно ли регистрироваться и менять почту.

        Весь флоу держится на письме с кодом. Без настроенного релея письмо
        печатается в лог: в разработке это рабочий режим, а на проде ученик
        зарегистрировался бы и остался с заблокированным аккаунтом, потому что
        кода он никогда не увидит. Поэтому на проде без SMTP_HOST регистрация
        просто закрыта, а не «вроде работает».
        """
        return bool(self.SMTP_HOST) or self.DEBUG


settings = Settings()
