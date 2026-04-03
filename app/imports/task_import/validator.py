from app.application.imports.dto import ImportValidationIssue, NormalizedImportRow


class TaskImportValidator:
    FILE_REQUIRED_TEMPLATES = {"2", "3", "6", "7"}

    def validate(self, rows: list[NormalizedImportRow]) -> list[ImportValidationIssue]:
        issues: list[ImportValidationIssue] = []

        for row in rows:
            has_text = bool(row.text.strip())
            has_image = row.image_path is not None

            if has_text and has_image:
                issues.append(
                    ImportValidationIssue(
                        row_number=row.raw.row_number,
                        field="condition",
                        message="Task cannot have both text and image condition at once",
                    )
                )

            if not has_text and not has_image:
                issues.append(
                    ImportValidationIssue(
                        row_number=row.raw.row_number,
                        field="condition",
                        message="Task must have either text or image condition",
                    )
                )

            if row.raw.image_name and row.image_path is None:
                issues.append(
                    ImportValidationIssue(
                        row_number=row.raw.row_number,
                        field="картинка",
                        message=f"Image file not found: {row.raw.image_name}",
                    )
                )

            requires_file = row.template_type in self.FILE_REQUIRED_TEMPLATES
            if requires_file and row.file_a_path is None:
                issues.append(
                    ImportValidationIssue(
                        row_number=row.raw.row_number,
                        field="файл а",
                        message="Template requires File A",
                    )
                )

            if row.template_type == "7" and row.file_b_path is None:
                issues.append(
                    ImportValidationIssue(
                        row_number=row.raw.row_number,
                        field="файл б",
                        message="Template 7 requires File B",
                    )
                )

            if row.raw.file_a_name and row.file_a_path is None:
                issues.append(
                    ImportValidationIssue(
                        row_number=row.raw.row_number,
                        field="файл а",
                        message=f"File A not found: {row.raw.file_a_name}",
                    )
                )

            if row.raw.file_b_name and row.file_b_path is None:
                issues.append(
                    ImportValidationIssue(
                        row_number=row.raw.row_number,
                        field="файл б",
                        message=f"File B not found: {row.raw.file_b_name}",
                    )
                )

        return issues
