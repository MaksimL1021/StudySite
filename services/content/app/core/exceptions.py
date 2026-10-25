"""HTTP error contract for the content service."""

from fastapi import HTTPException, status


class InvalidTokenError(HTTPException):
    """Raised when a JWT is missing, malformed, expired or of the wrong type."""

    def __init__(self, detail: str = "Could not validate credentials") -> None:
        super().__init__(
            status.HTTP_401_UNAUTHORIZED,
            detail,
            headers={"WWW-Authenticate": "Bearer"},
        )


class NotFoundError(HTTPException):
    """Raised when a requested content item does not exist."""

    def __init__(self, detail: str = "Not found") -> None:
        super().__init__(status.HTTP_404_NOT_FOUND, detail)


class ValidationError(HTTPException):
    """Raised when an admin payload is well-formed but not acceptable (wrong file
    type, too large, wrong order of fields)."""

    def __init__(self, detail: str) -> None:
        super().__init__(status.HTTP_422_UNPROCESSABLE_ENTITY, detail)


class ForbiddenError(HTTPException):
    """Raised when the caller has no active access to the requested course."""

    def __init__(self, detail: str = "Нет доступа к курсу") -> None:
        super().__init__(status.HTTP_403_FORBIDDEN, detail)
