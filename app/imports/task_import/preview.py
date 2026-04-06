from app.application.imports.dto import ImportValidationIssue, NormalizedImportRow, PreviewAction


class TaskImportPreviewBuilder:
    def build(
        self,
        rows: list[NormalizedImportRow],
        issues: list[ImportValidationIssue],
    ) -> list[PreviewAction]:
        by_row: dict[int, list[ImportValidationIssue]] = {}
        for issue in issues:
            by_row.setdefault(issue.row_number, []).append(issue)

        actions: list[PreviewAction] = []
        for row in rows:
            row_issues = by_row.get(row.raw.row_number, [])
            has_errors = any(item.level == "error" for item in row_issues)
            action = "skip" if has_errors else "create_task"
            actions.append(
                PreviewAction(
                    row_number=row.raw.row_number,
                    action=action,
                    content_type=row.raw.content_type,
                    number=row.raw.number,
                    template_type=row.template_type,
                    issues=row_issues,
                )
            )
        return actions
