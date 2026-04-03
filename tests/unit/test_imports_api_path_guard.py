from pathlib import Path

import pytest
from fastapi import HTTPException

from app.api.v1.endpoints.imports import _resolve_folder


@pytest.mark.parametrize(
    "relative",
    [
        "import_data",
        "import_data_dz",
    ],
)
def test_resolve_folder_allows_whitelisted_roots(relative: str) -> None:
    resolved = _resolve_folder(relative)
    assert resolved.is_dir()


def test_resolve_folder_rejects_outside_whitelist(tmp_path: Path) -> None:
    outside = tmp_path / "outside"
    outside.mkdir()

    with pytest.raises(HTTPException) as exc:
        _resolve_folder(str(outside))
    assert exc.value.status_code == 400
