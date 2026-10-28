"""User/profile business logic. All rules live here, not in the routes."""

from uuid import UUID

from app.core.exceptions import ForbiddenError, UserNotFoundError
from app.models.user import User
from app.repositories.user import UserRepository
from sfc_schemas.user import UserPage, UserRole, UserSchema


class UserService:
    """Профиль и админский список: репозиторий плюс правила доступа."""

    def __init__(self, users: UserRepository) -> None:
        self._users = users

    async def list_users(self, query: str, limit: int, offset: int) -> UserPage:
        """Страница списка пользователей для админки (поиск по логину и имени)."""
        users = await self._users.list_page(query, limit, offset)
        return UserPage(
            items=[UserSchema.model_validate(user) for user in users],
            total=await self._users.count(query),
        )

    async def set_role(self, admin: User, user_id: UUID, role: UserRole) -> User:
        """Выдать или снять роль. «Снять» — это вернуть `student`, базовый уровень.

        Себе роль не меняем: админ, случайно разжаловавший сам себя, теряет
        доступ к этому же экрану и вернуть права сможет только руками в базе.
        А если админ в системе один, вместе с ним их теряет и вся платформа.
        """
        if user_id == admin.id:
            raise ForbiddenError("Свою роль здесь не меняют: попроси другого админа")
        user = await self._users.get_by_id(user_id)
        if user is None:
            raise UserNotFoundError()
        return await self._users.update_role(user, role)

    async def delete_user(self, admin: User, user_id: UUID) -> None:
        """Удалить аккаунт из админки (лишний, заведённый с опечаткой, ушедший ученик).

        Себя не удаляем по той же причине, что и роль себе не меняем: админ
        остался бы без экрана, а платформа, если он один, без админа. Сессия
        удалённого гаснет сама: обновить токен ему не даст auth (пользователя
        нет), а выданный access доживает свой срок.
        """
        if user_id == admin.id:
            raise ForbiddenError("Себя здесь не удаляют: попроси другого админа")
        user = await self._users.get_by_id(user_id)
        if user is None:
            raise UserNotFoundError()
        await self._users.delete(user)

    async def update_name(self, user: User, full_name: str) -> User:
        """Change the user's display name."""
        return await self._users.update_full_name(user, full_name)
