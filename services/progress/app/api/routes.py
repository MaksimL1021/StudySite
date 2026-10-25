"""Progress HTTP endpoints. Routes stay thin — they only translate to/from schemas."""

from fastapi import APIRouter, status

from app.api.deps import CurrentUserIdDep, ProgressServiceDep
from sfc_schemas.progress import ProgressFlagUpdate, ProgressNamespace, ProgressState

router = APIRouter(prefix="/progress", tags=["progress"])


@router.get("/{course_id}", response_model=ProgressState)
async def read_progress(
    course_id: str, user_id: CurrentUserIdDep, service: ProgressServiceDep
) -> ProgressState:
    """Return the current user's full progress in one course (all namespaces)."""
    return await service.get_state(user_id, course_id)


@router.put("/{course_id}/{namespace}", status_code=status.HTTP_204_NO_CONTENT)
async def set_progress_flag(
    course_id: str,
    namespace: ProgressNamespace,
    update: ProgressFlagUpdate,
    user_id: CurrentUserIdDep,
    service: ProgressServiceDep,
) -> None:
    """Set or clear one marker for the current user (idempotent)."""
    await service.set_flag(user_id, course_id, namespace, update)
