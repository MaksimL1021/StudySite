import shutil
import uuid
from pathlib import Path


class LocalFileStorage:
    def __init__(self, uploads_dir: Path):
        self.uploads_dir = uploads_dir
        self.uploads_dir.mkdir(parents=True, exist_ok=True)

    def store(self, src_path: Path) -> str:
        ext = src_path.suffix
        filename = f"{uuid.uuid4().hex}_original_{src_path.stem}{ext}"
        target = self.uploads_dir / filename
        shutil.copy2(src_path, target)
        return filename
