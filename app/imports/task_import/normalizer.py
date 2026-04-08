from pathlib import Path
import re
import unicodedata

from app.application.imports.dto import NormalizedImportRow, RawImportRow
from app.domain.tasks.answer_schema import normalize_legacy_answer


class TaskImportNormalizer:
    MAP_DZ = {
        "1": "1",
        "2": "1",
        "4": "1",
        "5": "1",
        "6": "1",
        "7": "1",
        "8": "1",
        "11": "1",
        "12": "1",
        "13": "1",
        "14": "1",
        "15": "1",
        "16": "1",
        "23": "1",
        "3": "2",
        "9": "2",
        "10": "2",
        "22": "2",
        "24": "2",
        "17": "3",
        "18": "3",
        "19": "4",
        "20": "4",
        "21": "4",
        "19-21": "4",
        "25": "5.1",
        "26": "6",
        "27": "7",
    }
    MAP_KR = {
        "1": "1",
        "2": "1",
        "4": "1",
        "5": "1",
        "6": "1",
        "7": "1",
        "8": "1",
        "11": "1",
        "12": "1",
        "13": "1",
        "14": "1",
        "15": "1",
        "16": "1",
        "19-21": "1",
        "19": "1",
        "20": "1",
        "21": "1",
        "23": "1",
        "25": "1",
        "3": "2",
        "9": "2",
        "10": "2",
        "17": "2",
        "18": "2",
        "22": "2",
        "24": "2",
        "26": "2",
        "27": "3",
    }

    def normalize_rows(self, rows: list[RawImportRow]) -> list[NormalizedImportRow]:
        normalized: list[NormalizedImportRow] = []
        for raw in rows:
            template_type = self._resolve_template(raw)
            answer_kind, answer_payload, answer_legacy = normalize_legacy_answer(
                template_type=template_type,
                raw_answer=raw.raw_answer,
            )
            normalized.append(
                NormalizedImportRow(
                    raw=raw,
                    template_type=template_type,
                    text=raw.text.strip(),
                    image_path=self._find_file(raw.source_folder, raw.image_name),
                    file_a_path=self._find_file(raw.source_folder, raw.file_a_name),
                    file_b_path=self._find_file(raw.source_folder, raw.file_b_name),
                    answer_legacy=answer_legacy,
                    answer_kind=answer_kind.value,
                    answer_payload=answer_payload,
                )
            )
        return normalized

    def _resolve_template(self, raw: RawImportRow) -> str:
        if raw.raw_template_type:
            return raw.raw_template_type

        mode = raw.content_type.lower()
        if mode.startswith("dz"):
            if raw.number == "25":
                inferred_template = self._infer_dz25_matrix_template(raw.raw_answer)
                if inferred_template:
                    return inferred_template
            return self.MAP_DZ.get(raw.number, "1")
        if mode.startswith("kr"):
            return self.MAP_KR.get(raw.number, "1")
        return "1"

    @staticmethod
    def _infer_dz25_matrix_template(raw_answer: str) -> str | None:
        raw_text = str(raw_answer or "")
        first_block = raw_text.split(";", 1)[0]
        normalized = first_block.replace("\r\n", "\n").replace("\r", "\n")
        first_non_empty_line = next(
            (line.strip() for line in normalized.split("\n") if line.strip()), ""
        )
        if not first_non_empty_line:
            return None

        cells = [cell for cell in first_non_empty_line.split() if cell]
        if not cells:
            return None

        return f"5.{len(cells)}"

    @staticmethod
    def _normalize_filename_key(value: str) -> str:
        # Match common legacy variants: unicode spaces/dashes, | vs _, and Latin/Cyrillic A/B.
        text = unicodedata.normalize("NFKC", value or "").strip().lower()
        text = text.replace("|", " ").replace("_", " ")
        text = text.replace("а", "a").replace("в", "b")
        text = re.sub(r"[^\w.\-\s]", " ", text)
        text = re.sub(r"\s+", " ", text).strip()
        return text

    @classmethod
    def _find_file(cls, folder: Path, filename: str) -> Path | None:
        if not filename:
            return None

        direct = folder / filename
        if direct.exists() and direct.is_file():
            return direct

        target_key = cls._normalize_filename_key(filename)

        for file in folder.rglob("*"):
            if not file.is_file():
                continue
            if file.name == filename:
                return file
            if cls._normalize_filename_key(file.name) == target_key:
                return file
        return None
