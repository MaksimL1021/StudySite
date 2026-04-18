from datetime import datetime
from pathlib import Path
import re
import uuid

from sqlalchemy import delete, select

from app.domain.tasks.value_objects import ContentSelector
from app.infrastructure.db.models.task import TaskOrm
from app.infrastructure.db.session import get_session_factory
from app.repositories.tasks import TaskData, TaskRepository


def _safe_int(value: str, fallback: int = 999999) -> int:
    return int(value) if str(value).isdigit() else fallback


def _now_str() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def _split_name_and_suffix(filename: str) -> tuple[str, str]:
    suffix = "".join(Path(filename).suffixes)
    if suffix:
        return filename[: -len(suffix)], suffix
    return filename, ""


def _make_unique_name(filename: str, occupied_names: set[str]) -> str:
    if filename not in occupied_names:
        return filename

    stem, suffix = _split_name_and_suffix(filename)
    idx = 2
    while True:
        candidate = f"{stem}_{idx}{suffix}"
        if candidate not in occupied_names:
            return candidate
        idx += 1


_SAFE_TOKEN_RE = re.compile(r"[^0-9A-Za-z_-]+")


def _safe_token(value: str) -> str:
    token = _SAFE_TOKEN_RE.sub("_", (value or "").strip())
    token = token.strip("_")
    return token or "x"


def _normalize_section_token(content_type: str) -> str:
    return _safe_token(content_type).lower()


def _fallback_content_type(content_type: str) -> str | None:
    normalized = (content_type or "").strip().lower()
    if normalized in {"dz", "kr"}:
        return f"{normalized}1"
    if normalized in {"dz1", "kr1"}:
        selector = ContentSelector.from_legacy(normalized)
        return selector.mode.value
    return None


class DbTaskRepository(TaskRepository):
    def __init__(self, uploads_dir: Path | None = None):
        self._uploads_dir = uploads_dir or Path("app/static/uploads")
        self._uploads_dir.mkdir(parents=True, exist_ok=True)

    @staticmethod
    def _session_factory():
        return get_session_factory()

    def _build_task_attachment_name(self, task: TaskOrm, field_name: str, source_name: str) -> str:
        _, suffix = _split_name_and_suffix(source_name)
        base = (
            f"{_safe_token(task.number)}"
            f"_{_normalize_section_token(task.content_type)}"
            f"_{_safe_token(task.problem_number)}"
        )

        if (task.number or "").strip() == "27" and field_name == "file_filename":
            return f"{base}_A{suffix}"
        if (task.number or "").strip() == "27" and field_name == "file_b_filename":
            return f"{base}_Б{suffix}"

        if field_name == "file_filename":
            return f"{base}{suffix}"
        if field_name == "file_b_filename":
            return f"{base}_b{suffix}"

        return f"{base}_image{suffix}"

    def _rename_group_attachments(self, group_rows: list[TaskOrm]) -> None:
        if not group_rows:
            return

        planned_moves: list[tuple[TaskOrm, str, str, str]] = []
        for row in group_rows:
            for field_name in ("image_filename", "file_filename", "file_b_filename"):
                source_name = getattr(row, field_name)
                if not source_name:
                    continue
                target_name = self._build_task_attachment_name(row, field_name, source_name)
                if source_name == target_name:
                    continue
                planned_moves.append((row, field_name, source_name, target_name))

        if not planned_moves:
            return

        moved_to_tmp: list[tuple[Path, TaskOrm, str, str, str]] = []
        try:
            for row, field_name, source_name, target_name in planned_moves:
                source_path = self._uploads_dir / source_name
                if not source_path.exists():
                    continue

                tmp_name = f"tmp_{uuid.uuid4().hex}_{source_name}"
                tmp_path = self._uploads_dir / tmp_name
                source_path.rename(tmp_path)
                moved_to_tmp.append((tmp_path, row, field_name, source_name, target_name))

            if not moved_to_tmp:
                return

            occupied_names = {path.name for path in self._uploads_dir.iterdir() if path.is_file()}

            for tmp_path, row, field_name, _source_name, target_name in moved_to_tmp:
                occupied_names.discard(tmp_path.name)
                final_name = _make_unique_name(target_name, occupied_names)
                final_path = self._uploads_dir / final_name
                tmp_path.rename(final_path)
                setattr(row, field_name, final_name)
                occupied_names.add(final_name)
        except Exception:
            for tmp_path, _row, _field_name, source_name, _target_name in moved_to_tmp:
                if not tmp_path.exists():
                    continue
                rollback_name = source_name
                rollback_name = _make_unique_name(
                    rollback_name, {p.name for p in self._uploads_dir.iterdir() if p.is_file()}
                )
                tmp_path.rename(self._uploads_dir / rollback_name)
            raise

    def _to_data(self, task: TaskOrm) -> TaskData:
        return TaskData(
            id=task.id,
            content_type=task.content_type,
            template_type=task.template_type,
            number=task.number,
            problem_number=task.problem_number,
            text=task.text,
            answer=task.answer,
            image_filename=task.image_filename,
            file_filename=task.file_filename,
            file_b_filename=task.file_b_filename,
            created_at=task.created_at,
            created_by=task.created_by,
            mode=task.mode,
            mode_version=task.mode_version,
            collection_id=task.collection_id,
            order_index=task.order_index,
            prompt_type=task.prompt_type,
            prompt_text=task.prompt_text,
            answer_kind=task.answer_kind,
            answer_payload=task.answer_payload,
            updated_at=task.updated_at,
        )

    def list_tasks(self) -> list[TaskData]:
        with self._session_factory()() as session:
            rows = session.execute(select(TaskOrm)).scalars().all()
            rows.sort(
                key=lambda item: (
                    _safe_int(item.number),
                    _safe_int(item.problem_number),
                    item.created_at,
                )
            )
            return [self._to_data(row) for row in rows]

    def get_task(self, task_id: str) -> TaskData | None:
        with self._session_factory()() as session:
            row = session.get(TaskOrm, task_id)
            if not row:
                return None
            return self._to_data(row)

    def get_tasks_by_number(self, number: str, content_type: str) -> list[TaskData]:
        with self._session_factory()() as session:
            rows = (
                session.execute(
                    select(TaskOrm).where(
                        TaskOrm.number == number, TaskOrm.content_type == content_type
                    )
                )
                .scalars()
                .all()
            )

            # Compatibility fallback: if first-version rows were stored as dz1/kr1,
            # base routes (/dz, /kr) should still render and vice versa.
            if not rows:
                fallback = _fallback_content_type(content_type)
                if fallback:
                    rows = (
                        session.execute(
                            select(TaskOrm).where(
                                TaskOrm.number == number,
                                TaskOrm.content_type == fallback,
                            )
                        )
                        .scalars()
                        .all()
                    )

            rows.sort(key=lambda item: _safe_int(item.problem_number))
            return [self._to_data(row) for row in rows]

    def create_task(self, data: TaskData) -> TaskData:
        with self._session_factory()() as session:
            group_rows = (
                session.execute(
                    select(TaskOrm).where(
                        TaskOrm.content_type == data.content_type,
                        TaskOrm.number == data.number,
                    )
                )
                .scalars()
                .all()
            )
            group_rows.sort(key=lambda item: _safe_int(item.problem_number))

            target_pos = _safe_int(data.problem_number, fallback=len(group_rows) + 1)
            if target_pos <= 0:
                target_pos = len(group_rows) + 1

            for row in group_rows:
                current = _safe_int(row.problem_number)
                if current >= target_pos:
                    row.problem_number = str(current + 1)
                    row.order_index = (row.order_index or current) + 1
                    row.updated_at = _now_str()

            created = TaskOrm(
                id=data.id or str(uuid.uuid4()),
                content_type=data.content_type,
                template_type=data.template_type,
                number=data.number,
                problem_number=str(target_pos),
                text=data.text,
                answer=data.answer,
                image_filename=data.image_filename,
                file_filename=data.file_filename,
                file_b_filename=data.file_b_filename,
                created_at=data.created_at or _now_str(),
                updated_at=data.updated_at or _now_str(),
                created_by=data.created_by,
                mode=data.mode,
                mode_version=data.mode_version,
                collection_id=data.collection_id,
                order_index=data.order_index or target_pos,
                prompt_type=data.prompt_type,
                prompt_text=data.prompt_text,
                answer_kind=data.answer_kind,
                answer_payload=data.answer_payload,
            )
            session.add(created)
            session.commit()
            session.refresh(created)
            return self._to_data(created)

    def update_task(self, task_id: str, fields: dict) -> TaskData | None:
        with self._session_factory()() as session:
            row = session.get(TaskOrm, task_id)
            if not row:
                return None

            for key, value in fields.items():
                if hasattr(row, key):
                    setattr(row, key, value)
            row.updated_at = _now_str()

            session.add(row)
            session.commit()
            session.refresh(row)
            return self._to_data(row)

    def delete_task(self, task_id: str) -> bool:
        with self._session_factory()() as session:
            row = session.get(TaskOrm, task_id)
            if not row:
                return False

            content_type = row.content_type
            number = row.number
            deleted_pos = _safe_int(row.problem_number)

            session.execute(delete(TaskOrm).where(TaskOrm.id == task_id))

            group_rows = (
                session.execute(
                    select(TaskOrm).where(
                        TaskOrm.content_type == content_type,
                        TaskOrm.number == number,
                    )
                )
                .scalars()
                .all()
            )
            for item in group_rows:
                current = _safe_int(item.problem_number)
                if current > deleted_pos:
                    item.problem_number = str(current - 1)
                    item.order_index = max((item.order_index or current) - 1, 1)
                    item.updated_at = _now_str()

            session.commit()
            return True

    def reorder_tasks(self, task_ids: list[str]) -> bool:
        with self._session_factory()() as session:
            normalized_ids: list[str] = []
            seen_ids: set[str] = set()
            for raw_id in task_ids:
                task_id = str(raw_id).strip()
                if not task_id or task_id in seen_ids:
                    continue
                seen_ids.add(task_id)
                normalized_ids.append(task_id)

            if not normalized_ids:
                return False

            incoming_rows = (
                session.execute(select(TaskOrm).where(TaskOrm.id.in_(normalized_ids)))
                .scalars()
                .all()
            )
            if not incoming_rows:
                return False

            anchor = incoming_rows[0]
            group_content_type = anchor.content_type
            group_number = anchor.number

            for row in incoming_rows:
                if row.content_type != group_content_type or row.number != group_number:
                    return False

            group_rows = (
                session.execute(
                    select(TaskOrm).where(
                        TaskOrm.content_type == group_content_type,
                        TaskOrm.number == group_number,
                    )
                )
                .scalars()
                .all()
            )
            if not group_rows:
                return False

            group_rows.sort(
                key=lambda item: (
                    item.order_index
                    if item.order_index is not None
                    else _safe_int(item.problem_number),
                    _safe_int(item.problem_number),
                    item.created_at,
                )
            )
            rows_by_id = {row.id: row for row in group_rows}

            final_order_ids: list[str] = []
            for task_id in normalized_ids:
                if task_id in rows_by_id:
                    final_order_ids.append(task_id)

            for row in group_rows:
                if row.id not in final_order_ids:
                    final_order_ids.append(row.id)

            for idx, task_id in enumerate(final_order_ids, start=1):
                row = rows_by_id[task_id]
                row.problem_number = str(idx)
                row.order_index = idx
                row.updated_at = _now_str()

            self._rename_group_attachments(group_rows)
            session.commit()
            return True
