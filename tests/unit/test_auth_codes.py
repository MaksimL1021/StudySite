from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest

from app.application.auth.codes import CodePurpose, CodeService, generate_code
from app.core.config import settings
from app.infrastructure.db.models.auth_code import AuthCodeOrm
from app.infrastructure.db.session import get_session_factory, init_db, reset_db_engine_cache


@pytest.fixture
def code_service(tmp_path: Path):
    db_file = tmp_path / "test_codes.db"
    previous_url = settings.DATABASE_URL
    settings.DATABASE_URL = f"sqlite:///{db_file}"
    reset_db_engine_cache()
    init_db()
    try:
        yield CodeService(max_attempts=3)
    finally:
        settings.DATABASE_URL = previous_url
        reset_db_engine_cache()


def test_generate_code_is_six_digits():
    for _ in range(50):
        code = generate_code()
        assert len(code) == 6
        assert code.isdigit()


def test_issue_and_verify_once(code_service):
    issued = code_service.issue("student", CodePurpose.REGISTER, ttl_minutes=30)

    assert code_service.verify("student", CodePurpose.REGISTER, issued.code) == ""
    # Второй раз тот же код уже не принимается: он одноразовый.
    assert code_service.verify("student", CodePurpose.REGISTER, issued.code) is None


def test_wrong_code_keeps_it_alive_until_attempts_run_out(code_service):
    issued = code_service.issue("student", CodePurpose.RESET, ttl_minutes=15)

    assert code_service.verify("student", CodePurpose.RESET, "000000") is None
    # Промах не съел код: верный ввод всё ещё проходит.
    assert code_service.verify("student", CodePurpose.RESET, issued.code) == ""

    issued = code_service.issue("student", CodePurpose.RESET, ttl_minutes=15)
    for _ in range(3):
        assert code_service.verify("student", CodePurpose.RESET, "000000") is None
    # Бюджет попыток исчерпан, код выброшен.
    assert code_service.verify("student", CodePurpose.RESET, issued.code) is None


def test_reissue_resets_attempts_and_replaces_previous(code_service):
    first = code_service.issue("student", CodePurpose.REGISTER, ttl_minutes=30)
    code_service.verify("student", CodePurpose.REGISTER, "000000")
    code_service.verify("student", CodePurpose.REGISTER, "000000")

    second = code_service.issue("student", CodePurpose.REGISTER, ttl_minutes=30)

    assert code_service.verify("student", CodePurpose.REGISTER, first.code) is None
    assert code_service.verify("student", CodePurpose.REGISTER, second.code) == ""


def test_purposes_do_not_substitute_each_other(code_service):
    register = code_service.issue("student", CodePurpose.REGISTER, ttl_minutes=30)
    code_service.issue("student", CodePurpose.RESET, ttl_minutes=15)

    assert code_service.verify("student", CodePurpose.RESET, register.code) is None
    assert code_service.verify("student", CodePurpose.REGISTER, register.code) == ""


def test_expired_code_is_rejected_and_removed(code_service):
    issued = code_service.issue("student", CodePurpose.REGISTER, ttl_minutes=30)
    with get_session_factory()() as session:
        row = session.get(AuthCodeOrm, ("student", CodePurpose.REGISTER.value))
        row.expires_at = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(minutes=1)
        session.commit()

    assert code_service.verify("student", CodePurpose.REGISTER, issued.code) is None
    with get_session_factory()() as session:
        assert session.get(AuthCodeOrm, ("student", CodePurpose.REGISTER.value)) is None


def test_email_change_code_carries_new_address(code_service):
    issued = code_service.issue(
        "student", CodePurpose.EMAIL_CHANGE, ttl_minutes=30, payload="new@mail.ru"
    )

    assert code_service.verify("student", CodePurpose.EMAIL_CHANGE, issued.code) == "new@mail.ru"


def test_code_is_not_stored_in_plain_text(code_service):
    issued = code_service.issue("student", CodePurpose.REGISTER, ttl_minutes=30)

    with get_session_factory()() as session:
        row = session.get(AuthCodeOrm, ("student", CodePurpose.REGISTER.value))
        assert issued.code not in row.code_hash
        assert row.code_hash.startswith("$2")


def test_purge_expired_removes_only_stale_rows(code_service):
    code_service.issue("fresh", CodePurpose.REGISTER, ttl_minutes=30)
    code_service.issue("stale", CodePurpose.REGISTER, ttl_minutes=30)
    with get_session_factory()() as session:
        row = session.get(AuthCodeOrm, ("stale", CodePurpose.REGISTER.value))
        row.expires_at = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(minutes=1)
        session.commit()

    assert code_service.purge_expired() == 1
    with get_session_factory()() as session:
        assert session.get(AuthCodeOrm, ("fresh", CodePurpose.REGISTER.value)) is not None
