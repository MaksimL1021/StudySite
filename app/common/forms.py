"""Общие проверки полей форм.

Здесь живёт то, что иначе дублировалось бы в каждой форме: например, имя из
одних пробелов. Длину такое имя проходит, а после обрезки в базу уходит пустая
строка, поэтому обрезка должна быть ЧАСТЬЮ проверки, а не следовать за ней.
"""

from typing import Annotated

from pydantic import AfterValidator, Field


def _stripped_not_blank(value: str) -> str:
    stripped = value.strip()
    if not stripped:
        raise ValueError("value is blank")
    return stripped


def RequiredText(max_length: int) -> object:
    """Непустой текст: обрезается по краям и не может оказаться пустым."""
    return Annotated[
        str, Field(min_length=1, max_length=max_length), AfterValidator(_stripped_not_blank)
    ]
