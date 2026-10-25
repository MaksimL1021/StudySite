"""Progress service — the authority on a user's per-course learning progress.

Content-agnostic: it stores and returns opaque ``item_id`` markers grouped by
namespace, and never interprets them. Aggregates (percent complete, auto-computed
"block done", …) stay on the frontend, which owns the course content model.
"""

from uuid import UUID

from app.repositories.progress_flag import ProgressFlagRepository
from sfc_schemas.progress import ProgressFlagUpdate, ProgressNamespace, ProgressState


class ProgressService:
    """Business layer for reading and toggling progress markers."""

    def __init__(self, repo: ProgressFlagRepository) -> None:
        self._repo = repo

    async def get_state(self, user_id: UUID, course_id: str) -> ProgressState:
        """Return the user's full progress in one course, grouped by namespace.

        Every namespace is present (empty list when nothing is marked), so the
        client never has to guard for missing keys.
        """
        flags: dict[ProgressNamespace, list[str]] = {ns: [] for ns in ProgressNamespace}
        for flag in await self._repo.list_for_course(user_id, course_id):
            # Unknown namespaces (e.g. left over from a removed feature) are skipped
            # rather than crashing the whole course load.
            try:
                ns = ProgressNamespace(flag.namespace)
            except ValueError:
                continue
            flags[ns].append(flag.item_id)
        return ProgressState(flags=flags)

    async def set_flag(
        self,
        user_id: UUID,
        course_id: str,
        namespace: ProgressNamespace,
        update: ProgressFlagUpdate,
    ) -> None:
        """Set (``done``) or clear a single marker. Idempotent either way."""
        if update.done:
            await self._repo.add(user_id, course_id, namespace.value, update.item_id)
        else:
            await self._repo.remove(user_id, course_id, namespace.value, update.item_id)
