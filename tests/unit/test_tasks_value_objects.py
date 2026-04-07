import pytest
from app.common.enums import Mode
from app.domain.tasks.value_objects import (
    ContentSelector,
    normalize_content_type,
    build_content_label,
)


def test_content_selector_from_legacy_valid():
    assert ContentSelector.from_legacy("kr").mode == Mode.KR
    assert ContentSelector.from_legacy("kr").mode_version == 1

    assert ContentSelector.from_legacy("dz").mode == Mode.DZ
    assert ContentSelector.from_legacy("dz").mode_version == 1

    assert ContentSelector.from_legacy("kr2").mode == Mode.KR
    assert ContentSelector.from_legacy("kr2").mode_version == 2

    assert ContentSelector.from_legacy("dz-3").mode == Mode.DZ
    assert ContentSelector.from_legacy("dz-3").mode_version == 3

    assert ContentSelector.from_legacy("kr_v4").mode == Mode.KR
    assert ContentSelector.from_legacy("kr_v4").mode_version == 4


def test_content_selector_to_legacy():
    assert ContentSelector(mode=Mode.KR, mode_version=1).to_legacy() == "kr"
    assert ContentSelector(mode=Mode.DZ, mode_version=1).to_legacy() == "dz"
    assert ContentSelector(mode=Mode.KR, mode_version=5).to_legacy() == "kr5"
    assert ContentSelector(mode=Mode.DZ, mode_version=10).to_legacy() == "dz10"


def test_content_selector_invalid():
    with pytest.raises(ValueError):
        ContentSelector.from_legacy("invalid_type")


def test_normalize_content_type():
    assert normalize_content_type("kr") == "kr"
    assert normalize_content_type("kr3") == "kr"
    assert normalize_content_type("dz-v2") == "dz"


def test_build_content_label():
    assert build_content_label("kr") == "КР"
    assert build_content_label("dz") == "ДЗ"
    assert build_content_label("kr2") == "КР 2"
    assert build_content_label("dz-5") == "ДЗ 5"
