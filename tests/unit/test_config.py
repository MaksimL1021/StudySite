from app.core.config import Settings, settings


def test_settings_default_values():
    s = Settings()
    assert s.PROJECT_NAME == "StudySite"
    assert s.API_V1_STR == "/api/v1"
    assert "sqlite" in s.DATABASE_URL
    assert getattr(s, "DEBUG", True)


def test_global_settings_object():
    assert settings.PROJECT_NAME == "StudySite"
