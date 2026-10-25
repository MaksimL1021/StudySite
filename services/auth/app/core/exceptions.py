"""HTTP error contract for the auth service.

These HTTPException subclasses *are* the API's error vocabulary; routes and
services raise them directly so every failure maps to a stable status + message.

Тексты по-русски: фронт показывает `detail` ученику как есть, и английская
фраза на русском экране читается как сбой, а не как объяснение. Сверять по ним
ничего нельзя (ни тесты, ни фронт этого не делают) — различают по статусу.
"""

from fastapi import HTTPException, status


class EmailAlreadyExistsError(HTTPException):
    """Raised when registering an email that is already taken."""

    def __init__(self) -> None:
        super().__init__(
            status.HTTP_409_CONFLICT, "Аккаунт с такой почтой уже есть. Попробуйте войти."
        )


class InvalidCredentialsError(HTTPException):
    """Raised when email/password do not match a user."""

    def __init__(self) -> None:
        super().__init__(status.HTTP_401_UNAUTHORIZED, "Неверная почта или пароль.")


class InvalidTokenError(HTTPException):
    """Raised when a JWT is missing, malformed, expired or of the wrong type."""

    def __init__(self, detail: str = "Сессия истекла, войдите заново.") -> None:
        super().__init__(
            status.HTTP_401_UNAUTHORIZED,
            detail,
            headers={"WWW-Authenticate": "Bearer"},
        )


class InactiveUserError(HTTPException):
    """Raised when authentication succeeds but the account is disabled."""

    def __init__(self) -> None:
        super().__init__(status.HTTP_403_FORBIDDEN, "Аккаунт отключён.")


class EmailNotVerifiedError(HTTPException):
    """Raised on login when the account exists but its email is not confirmed."""

    def __init__(self) -> None:
        super().__init__(
            status.HTTP_403_FORBIDDEN,
            "Почта не подтверждена. Вышлем новый код и подтвердим прямо здесь.",
        )


class InvalidVerificationCodeError(HTTPException):
    """Raised when an email-verification code is wrong, expired or already used."""

    def __init__(self) -> None:
        super().__init__(
            status.HTTP_400_BAD_REQUEST,
            "Код неверный или устарел. Запросите новый.",
        )


class InvalidResetCodeError(HTTPException):
    """Raised when a password-reset code is wrong, expired or already used."""

    def __init__(self) -> None:
        super().__init__(
            status.HTTP_400_BAD_REQUEST,
            "Код для смены пароля неверный или устарел. Запросите новый.",
        )


class TooManyAttemptsError(HTTPException):
    """Raised when a client spends its attempt budget (login, codes, registration).

    The message is deliberately the same whatever the limit was keyed on: a
    different wording for a known and an unknown email would turn the limiter
    itself into a way to enumerate accounts.
    """

    def __init__(self, retry_after_seconds: int) -> None:
        super().__init__(
            status.HTTP_429_TOO_MANY_REQUESTS,
            "Слишком много попыток. Попробуйте позже.",
            headers={"Retry-After": str(retry_after_seconds)},
        )
