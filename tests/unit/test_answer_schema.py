from app.common.enums import AnswerKind
from app.domain.tasks.answer_schema import (
    PairAnswerPayload,
    SingleAnswerPayload,
    parse_legacy_answer,
    serialize_legacy_answer,
    normalize_legacy_answer,
)
from app.domain.tasks.value_objects import (
    ContentSelector,
    build_content_label,
    normalize_content_type,
)


def test_content_selector_parses_legacy_versioned_mode() -> None:
    selector = ContentSelector.from_legacy("kr2")
    assert selector.mode.value == "kr"
    assert selector.mode_version == 2
    assert selector.to_legacy() == "kr2"


def test_normalize_content_type_accepts_legacy_variants() -> None:
    assert normalize_content_type("kr") == "kr"
    assert normalize_content_type("kr2") == "kr"
    assert normalize_content_type("kr_v2") == "kr"
    assert normalize_content_type("dz-3") == "dz"


def test_build_content_label_formats_versioned_variants() -> None:
    assert build_content_label("kr") == "КР"
    assert build_content_label("dz") == "ДЗ"
    assert build_content_label("kr2") == "КР 2"
    assert build_content_label("dz_v4") == "ДЗ 4"


def test_single_answer_round_trip() -> None:
    payload = parse_legacy_answer("1", "57")
    assert isinstance(payload, SingleAnswerPayload)
    assert payload.value == "57"
    assert serialize_legacy_answer("1", payload) == "57"


def test_single_answer_semicolon_as_new_line() -> None:
    payload = parse_legacy_answer("1", "1 2; 5 3")
    assert isinstance(payload, SingleAnswerPayload)
    assert payload.value == "1 2\n5 3"
    assert serialize_legacy_answer("1", payload) == "1 2\n5 3"


def test_pair_answer_round_trip_as_two_lines() -> None:
    payload = parse_legacy_answer("3", '["11", "100"]')
    assert isinstance(payload, PairAnswerPayload)
    assert payload.values == ["11", "100"]
    assert serialize_legacy_answer("3", payload) == "11\n100"


def test_matrix_answer_from_new_lines() -> None:
    kind, canonical, legacy = normalize_legacy_answer("5.2", "1 2\n3 4")
    assert kind == AnswerKind.MATRIX
    assert canonical["kind"] == "matrix"
    assert canonical["values"][0] == ["1", "2"]
    assert canonical["values"][1] == ["3", "4"]
    assert legacy.startswith("[[")


def test_matrix_answer_from_semicolon_row_separator() -> None:
    kind, canonical, legacy = normalize_legacy_answer("5.2", "1 2; 5 2")
    assert kind == AnswerKind.MATRIX
    assert canonical["kind"] == "matrix"
    assert canonical["values"][0] == ["1", "2"]
    assert canonical["values"][1] == ["5", "2"]
    assert legacy.startswith("[[")


def test_blocks_ab_from_json() -> None:
    kind, canonical, legacy = normalize_legacy_answer("7", '[["A", "B"], ["C", "D"]]')
    assert kind == AnswerKind.BLOCKS_AB
    assert canonical["block_a"] == ["A", "B"]
    assert canonical["block_b"] == ["C", "D"]
    assert legacy == '[["A", "B"], ["C", "D"]]'
