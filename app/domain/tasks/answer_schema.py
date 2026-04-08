import json
from typing import Annotated, Literal

from pydantic import BaseModel, Field, ValidationError, field_validator

from app.common.enums import AnswerKind


class SingleAnswerPayload(BaseModel):
    kind: Literal["single"] = AnswerKind.SINGLE.value
    value: str = ""


class PairAnswerPayload(BaseModel):
    kind: Literal["pair"] = AnswerKind.PAIR.value
    values: list[str] = Field(default_factory=lambda: ["", ""])

    @field_validator("values")
    @classmethod
    def _validate_pair(cls, value: list[str]) -> list[str]:
        if len(value) != 2:
            raise ValueError("pair answer must contain exactly 2 values")
        return [str(v) for v in value]


class PairsAnswerPayload(BaseModel):
    kind: Literal["pairs"] = AnswerKind.PAIRS.value
    values: list[list[str]] = Field(default_factory=list)

    @field_validator("values")
    @classmethod
    def _validate_pairs(cls, value: list[list[str]]) -> list[list[str]]:
        normalized: list[list[str]] = []
        for pair in value:
            if len(pair) != 2:
                raise ValueError("every pair must contain exactly 2 values")
            normalized.append([str(pair[0]), str(pair[1])])
        return normalized


class MatrixAnswerPayload(BaseModel):
    kind: Literal["matrix"] = AnswerKind.MATRIX.value
    values: list[list[str]] = Field(default_factory=list)


class BlocksABAnswerPayload(BaseModel):
    kind: Literal["blocks_ab"] = AnswerKind.BLOCKS_AB.value
    block_a: list[str] = Field(default_factory=lambda: ["", ""])
    block_b: list[str] = Field(default_factory=lambda: ["", ""])

    @field_validator("block_a", "block_b")
    @classmethod
    def _validate_block(cls, value: list[str]) -> list[str]:
        if len(value) != 2:
            raise ValueError("each block must contain exactly 2 values")
        return [str(v) for v in value]


AnswerPayload = Annotated[
    SingleAnswerPayload
    | PairAnswerPayload
    | PairsAnswerPayload
    | MatrixAnswerPayload
    | BlocksABAnswerPayload,
    Field(discriminator="kind"),
]


def infer_answer_kind(template_type: str) -> AnswerKind:
    template_type = str(template_type or "").strip()
    if template_type in {"1", "2"}:
        return AnswerKind.SINGLE
    if template_type in {"3", "6"}:
        return AnswerKind.PAIR
    if template_type == "4":
        return AnswerKind.PAIRS
    if template_type.startswith("5"):
        return AnswerKind.MATRIX
    if template_type == "7":
        return AnswerKind.BLOCKS_AB
    return AnswerKind.SINGLE


def _loads_maybe_json(raw_value: str):
    try:
        return json.loads(raw_value)
    except (TypeError, json.JSONDecodeError):
        return None


def _to_lines(raw_value: str, *, split_semicolons: bool = False) -> list[str]:
    if raw_value is None:
        return []
    normalized = str(raw_value).replace("\r\n", "\n").replace("\r", "\n")
    if split_semicolons:
        normalized = normalized.replace(";", "\n")
    return [part.strip() for part in normalized.split("\n") if part.strip()]


def parse_legacy_answer(template_type: str, raw_answer: str) -> AnswerPayload:
    raw_answer = "" if raw_answer is None else str(raw_answer)
    kind = infer_answer_kind(template_type)
    parsed = _loads_maybe_json(raw_answer)

    if kind == AnswerKind.SINGLE:
        single_lines = _to_lines(raw_answer, split_semicolons=True)
        if single_lines:
            return SingleAnswerPayload(value="\n".join(single_lines))
        return SingleAnswerPayload(value=raw_answer.strip())

    # Legacy import convention: ';' is used as a row separator in some spreadsheets.
    lines = _to_lines(raw_answer, split_semicolons=True)

    if kind == AnswerKind.PAIR:
        if isinstance(parsed, list):
            values = [str(parsed[i]) if i < len(parsed) else "" for i in range(2)]
            return PairAnswerPayload(values=values)
        if lines:
            # Legacy spreadsheets for pair templates may store both values in one line:
            # "v1 v2". Split this case into two cells.
            if len(lines) == 1:
                parts = lines[0].split()
                if len(parts) == 2:
                    return PairAnswerPayload(values=[parts[0], parts[1]])
            values = [lines[i] if i < len(lines) else "" for i in range(2)]
            return PairAnswerPayload(values=values)
        return PairAnswerPayload(values=["", ""])

    if kind == AnswerKind.PAIRS:
        if isinstance(parsed, list):
            pair_values: list[list[str]] = []
            for parsed_pair in parsed:
                if isinstance(parsed_pair, list) and len(parsed_pair) >= 2:
                    pair_values.append([str(parsed_pair[0]), str(parsed_pair[1])])
            if pair_values:
                return PairsAnswerPayload(values=pair_values)

        # Semicolon/newline indicates a new row (19/20/21), and spaces inside a row
        # indicate adjacent cells in that row, e.g. "22; 18 21; 17" ->
        # [["22", ""], ["18", "21"], ["17", ""]].
        if lines and len(lines) <= 3:
            row_pairs: list[list[str]] = []
            for row in range(3):
                parts = lines[row].split() if row < len(lines) else []
                left = parts[0] if len(parts) > 0 else ""
                right = parts[1] if len(parts) > 1 else ""
                row_pairs.append([left, right])
            return PairsAnswerPayload(values=row_pairs)

        # Backward-compatible fallback for legacy six-line format where each cell
        # was stored on a separate line.
        fallback_rows: list[list[str]] = []
        for row in range(3):
            left = lines[row * 2] if row * 2 < len(lines) else ""
            right = lines[row * 2 + 1] if row * 2 + 1 < len(lines) else ""
            fallback_rows.append([left, right])
        return PairsAnswerPayload(values=fallback_rows)

    if kind == AnswerKind.MATRIX:
        if isinstance(parsed, list):
            matrix_from_json: list[list[str]] = []
            for parsed_row in parsed:
                if isinstance(parsed_row, list):
                    matrix_from_json.append([str(cell) for cell in parsed_row])
            if matrix_from_json:
                return MatrixAnswerPayload(values=matrix_from_json)
        cols = 1
        if "." in str(template_type):
            _, maybe_cols = str(template_type).split(".", 1)
            if maybe_cols.isdigit():
                cols = int(maybe_cols)
        matrix_rows: list[list[str]] = []
        for row_idx in range(10):
            src = lines[row_idx].split() if row_idx < len(lines) else []
            row_values = [src[col] if col < len(src) else "" for col in range(cols)]
            matrix_rows.append(row_values)
        return MatrixAnswerPayload(values=matrix_rows)

    if kind == AnswerKind.BLOCKS_AB:
        if isinstance(parsed, list) and len(parsed) >= 2:
            a = parsed[0] if isinstance(parsed[0], list) else ["", ""]
            b = parsed[1] if isinstance(parsed[1], list) else ["", ""]
            return BlocksABAnswerPayload(
                block_a=[str(a[0]) if len(a) > 0 else "", str(a[1]) if len(a) > 1 else ""],
                block_b=[str(b[0]) if len(b) > 0 else "", str(b[1]) if len(b) > 1 else ""],
            )

        # Legacy spreadsheet format for template 7 often stores two pairs as:
        # "a1 a2; b1 b2". In this case each line represents a block (A/B).
        if len(lines) == 2:
            a_parts = lines[0].split()
            b_parts = lines[1].split()
            if len(a_parts) == 2 and len(b_parts) == 2:
                return BlocksABAnswerPayload(
                    block_a=[a_parts[0], a_parts[1]],
                    block_b=[b_parts[0], b_parts[1]],
                )

        a1 = lines[0] if len(lines) > 0 else ""
        a2 = lines[1] if len(lines) > 1 else ""
        b1 = lines[2] if len(lines) > 2 else ""
        b2 = lines[3] if len(lines) > 3 else ""
        return BlocksABAnswerPayload(block_a=[a1, a2], block_b=[b1, b2])

    return SingleAnswerPayload(value=raw_answer.strip())


def serialize_legacy_answer(template_type: str, payload: AnswerPayload) -> str:
    if infer_answer_kind(template_type) == AnswerKind.SINGLE and isinstance(
        payload, SingleAnswerPayload
    ):
        return payload.value

    if isinstance(payload, PairAnswerPayload):
        return "\n".join(payload.values)

    if isinstance(payload, PairsAnswerPayload):
        return json.dumps(payload.values, ensure_ascii=False)

    if isinstance(payload, MatrixAnswerPayload):
        return json.dumps(payload.values, ensure_ascii=False)

    if isinstance(payload, BlocksABAnswerPayload):
        return json.dumps([payload.block_a, payload.block_b], ensure_ascii=False)

    if isinstance(payload, SingleAnswerPayload):
        return payload.value

    return ""


def normalize_legacy_answer(template_type: str, raw_answer: str) -> tuple[AnswerKind, dict, str]:
    payload = parse_legacy_answer(template_type=template_type, raw_answer=raw_answer)
    try:
        canonical = payload.model_dump(mode="json")
    except ValidationError as exc:
        raise ValueError(f"Invalid answer payload: {exc}") from exc
    legacy = serialize_legacy_answer(template_type=template_type, payload=payload)
    return infer_answer_kind(template_type), canonical, legacy
