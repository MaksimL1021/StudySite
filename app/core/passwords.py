"""Хэширование паролей: bcrypt для новых, sha256 для доставшихся от старой версии.

Старые записи в `users.password_hash` это голый sha256 без соли, то есть пароль
из такой базы перебирается по радужным таблицам. Переписать их разом нельзя:
самого пароля у нас нет, есть только хэш. Поэтому проверка умеет оба формата, а
при успешном входе по старому хэшу вызывающий код перезаписывает его bcrypt'ом
(см. `needs_rehash`): база вычищается сама, по мере того как люди заходят.
"""

import hashlib

import bcrypt

# Префикс bcrypt-хэша ($2a$/$2b$/$2y$). Он же и признак «это уже не sha256»:
# длина не годится, у sha256 она ровно 64 символа, а у bcrypt 60.
_BCRYPT_PREFIX = "$2"


def hash_password(password: str) -> str:
    """Вернуть bcrypt-хэш пароля."""
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def hash_password_legacy(password: str) -> str:
    """Вернуть старый sha256-хэш. Нужен только тестам и разбору старых данных."""
    return hashlib.sha256(password.encode()).hexdigest()


def verify_password(password: str, hashed: str) -> bool:
    """Проверить пароль против bcrypt- или старого sha256-хэша."""
    if not hashed:
        return False
    if hashed.startswith(_BCRYPT_PREFIX):
        try:
            return bcrypt.checkpw(password.encode(), hashed.encode())
        except ValueError:
            # Битый хэш в базе: вход по нему не пускаем, но и падать незачем.
            return False
    return hashlib.sha256(password.encode()).hexdigest() == hashed


def needs_rehash(hashed: str) -> bool:
    """True, если хэш ещё в старом формате и его пора заменить на bcrypt."""
    return bool(hashed) and not hashed.startswith(_BCRYPT_PREFIX)
