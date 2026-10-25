"""HTTP error contract for the user service."""

from fastapi import HTTPException, status


class InvalidTokenError(HTTPException):
    """Raised when the access token is missing, malformed, expired or wrong type."""

    def __init__(self, detail: str = "Сессия истекла, войдите заново.") -> None:
        super().__init__(
            status.HTTP_401_UNAUTHORIZED,
            detail,
            headers={"WWW-Authenticate": "Bearer"},
        )


class UserNotFoundError(HTTPException):
    """Raised when the token's subject no longer maps to a user."""

    def __init__(self) -> None:
        super().__init__(status.HTTP_404_NOT_FOUND, "Пользователь не найден.")


class ForbiddenError(HTTPException):
    """Raised when the caller is authenticated but lacks the rights."""

    def __init__(self, detail: str = "Недостаточно прав") -> None:
        super().__init__(status.HTTP_403_FORBIDDEN, detail)
