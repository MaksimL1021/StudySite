import json
from dataclasses import asdict

from app.application.imports.dto import ImportReport


def report_to_dict(report: ImportReport) -> dict:
    return asdict(report)


def report_to_json(report: ImportReport) -> str:
    return json.dumps(report_to_dict(report), ensure_ascii=False, indent=2)


def report_to_text(report: ImportReport) -> str:
    lines = [
        f"Source: {report.source_folder}",
        f"Rows: total={report.total_rows}, valid={report.valid_rows}, created={report.created_rows}, skipped={report.skipped_rows}",
        f"Errors: {len(report.errors)}",
    ]
    for item in report.errors[:50]:
        lines.append(f"  - row {item.row_number} [{item.field}] {item.message}")
    if len(report.errors) > 50:
        lines.append(f"  ... and {len(report.errors) - 50} more")
    return "\n".join(lines)
