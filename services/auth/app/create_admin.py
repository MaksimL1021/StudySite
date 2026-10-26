"""Завести или починить аккаунт администратора из командной строки.

Первый админ не может появиться через API: заводить аккаунты разрешено только
админу, а его ещё нет. Делать это руками в psql неудобно и опасно: bcrypt-хэш
начинается с `$2b$`, и оболочка норовит съесть из него часть.

    docker compose -f docker-compose.prod.yml run --rm auth \
        python -m app.create_admin --username admin --password 'секрет'

Команда идемпотентна: если такой логин уже есть, она не падает, а обновляет
пароль и поднимает роль до админа. То есть ей же чинят забытый пароль.
"""

import argparse
import asyncio

from sqlalchemy import select

from app.core.security import hash_password
from app.db.session import get_sessionmaker
from app.models.user import User
from sfc_schemas.user import UserRole


async def upsert_admin(username: str, password: str, full_name: str) -> str:
    """Создать админа или обновить существующего. Вернуть, что именно произошло."""
    async with get_sessionmaker()() as session:
        existing = (
            await session.execute(select(User).where(User.username == username))
        ).scalar_one_or_none()
        if existing is None:
            session.add(
                User(
                    username=username,
                    hashed_password=hash_password(password),
                    full_name=full_name,
                    role=UserRole.ADMIN,
                )
            )
            await session.commit()
            return f"создан администратор {username}"
        existing.hashed_password = hash_password(password)
        existing.role = UserRole.ADMIN
        existing.is_active = True
        await session.commit()
        return f"обновлён пароль и роль у {username}"


def main() -> None:
    parser = argparse.ArgumentParser(description="Завести администратора площадки")
    parser.add_argument("--username", required=True, help="логин администратора")
    parser.add_argument("--password", required=True, help="пароль администратора")
    parser.add_argument("--name", default="Администратор", help="имя, видное в профиле")
    args = parser.parse_args()
    print(asyncio.run(upsert_admin(args.username, args.password, args.name)))


if __name__ == "__main__":
    main()
