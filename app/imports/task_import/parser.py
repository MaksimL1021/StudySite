from pathlib import Path

import pandas as pd

from app.application.imports.dto import RawImportRow


class TaskImportParser:
    REQUIRED_COLUMNS = {"ответ"}

    @staticmethod
    def _clean_columns(columns) -> list[str]:
        return [str(col).strip().lower() for col in columns]

    @staticmethod
    def _extract_folder_meta(folder: Path) -> tuple[str, str]:
        if "_" not in folder.name:
            raise ValueError(
                "Folder name must be in format <number>_<content_type>, e.g. 17_dz or 24_kr2"
            )
        number, content_type = folder.name.split("_", 1)
        return number, content_type

    @staticmethod
    def _find_source_file(folder: Path) -> Path:
        candidates = list(folder.glob("*.xlsx")) + list(folder.glob("*.csv"))
        if not candidates:
            raise FileNotFoundError("No .xlsx or .csv file found in import folder")
        return candidates[0]

    def parse_folder(self, folder_path: str) -> list[RawImportRow]:
        folder = Path(folder_path).resolve()
        if not folder.exists() or not folder.is_dir():
            raise FileNotFoundError(f"Import folder not found: {folder_path}")

        number, content_type = self._extract_folder_meta(folder)
        source_file = self._find_source_file(folder)

        if source_file.suffix.lower() == ".csv":
            frame = pd.read_csv(source_file)
        else:
            frame = pd.read_excel(source_file)

        frame.columns = self._clean_columns(frame.columns)
        missing = [col for col in self.REQUIRED_COLUMNS if col not in frame.columns]
        if missing:
            raise ValueError(f"Import source is missing required columns: {', '.join(missing)}")

        rows: list[RawImportRow] = []
        for idx, row in frame.iterrows():
            row_number = idx + 2
            rows.append(
                RawImportRow(
                    source_folder=folder,
                    source_file=source_file,
                    row_number=row_number,
                    number=number,
                    content_type=content_type,
                    raw_template_type=self._nullable_str(row.get("шаблон", "")),
                    text=self._nullable_str(row.get("текст", "")) or "",
                    image_name=self._nullable_str(row.get("картинка", "")) or "",
                    file_a_name=self._nullable_str(row.get("файл а", "")) or "",
                    file_b_name=self._nullable_str(row.get("файл б", "")) or "",
                    raw_answer=self._nullable_str(row.get("ответ", "")) or "",
                )
            )

        return rows

    @staticmethod
    def _nullable_str(value) -> str | None:
        if value is None:
            return None
        if pd.isna(value):
            return None
        cleaned = str(value).strip()
        return cleaned or None
