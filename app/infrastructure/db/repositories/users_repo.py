from sqlalchemy import func, select

from app.infrastructure.db.models.user import UserOrm
from app.infrastructure.db.session import get_session_factory
from app.repositories.users import UserData, UserRepository


def normalize_email(email: str) -> str:
    """Привести адрес к виду, в котором он лежит в базе: без пробелов, в нижнем регистре."""
    return (email or "").strip().lower()


class DbUserRepository(UserRepository):
    @staticmethod
    def _session_factory():
        return get_session_factory()

    @staticmethod
    def _to_data(user: UserOrm) -> UserData:
        return UserData(
            username=user.username,
            password_hash=user.password_hash,
            name=user.name,
            role=user.role,
            created_by=user.created_by,
            created_at=user.created_at,
            email=user.email or "",
            email_verified=bool(user.email_verified),
        )

    def list_users(self) -> list[UserData]:
        with self._session_factory()() as session:
            rows = (
                session.execute(select(UserOrm).order_by(UserOrm.created_at, UserOrm.username))
                .scalars()
                .all()
            )
            return [self._to_data(row) for row in rows]

    def get_user(self, username: str) -> UserData | None:
        with self._session_factory()() as session:
            row = session.get(UserOrm, username)
            if not row:
                return None
            return self._to_data(row)

    def get_by_email(self, email: str) -> UserData | None:
        normalized = normalize_email(email)
        if not normalized:
            return None
        with self._session_factory()() as session:
            # Сравниваем в нижнем регистре и на стороне базы: адреса старых
            # записей могли попасть туда как их набрал человек.
            row = session.execute(
                select(UserOrm).where(func.lower(UserOrm.email) == normalized)
            ).scalar_one_or_none()
            if not row:
                return None
            return self._to_data(row)

    def create_user(self, data: UserData) -> UserData | None:
        with self._session_factory()() as session:
            existing = session.get(UserOrm, data.username)
            if existing:
                return None

            row = UserOrm(
                username=data.username,
                password_hash=data.password_hash,
                name=data.name,
                role=data.role,
                created_by=data.created_by,
                created_at=data.created_at,
                email=normalize_email(data.email) or None,
                email_verified=data.email_verified,
            )
            session.add(row)
            session.commit()
            return self._to_data(row)

    def delete_user(self, username: str) -> bool:
        with self._session_factory()() as session:
            row = session.get(UserOrm, username)
            if not row:
                return False

            session.delete(row)
            session.commit()
            return True

    def set_password_hash(self, username: str, password_hash: str) -> bool:
        return self._update(username, password_hash=password_hash)

    def set_email_verified(self, username: str, verified: bool) -> bool:
        return self._update(username, email_verified=verified)

    def set_email(self, username: str, email: str) -> bool:
        return self._update(username, email=normalize_email(email) or None)

    def set_name(self, username: str, name: str) -> bool:
        return self._update(username, name=name)

    def _update(self, username: str, **fields: object) -> bool:
        with self._session_factory()() as session:
            row = session.get(UserOrm, username)
            if not row:
                return False
            for name, value in fields.items():
                setattr(row, name, value)
            session.commit()
            return True
