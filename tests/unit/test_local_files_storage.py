import uuid
from pathlib import Path
from app.infrastructure.storage.local_files import LocalFileStorage

def test_local_file_storage_init(tmp_path):
    uploads_dir = tmp_path / "uploads"
    assert not uploads_dir.exists()
    
    storage = LocalFileStorage(uploads_dir=uploads_dir)
    # The dir should be created automatically
    assert storage.uploads_dir == uploads_dir
    assert uploads_dir.exists()
    assert uploads_dir.is_dir()

def test_local_file_storage_store(tmp_path):
    uploads_dir = tmp_path / "uploads"
    storage = LocalFileStorage(uploads_dir=uploads_dir)
    
    # Create a source file to simulate an upload
    src_dir = tmp_path / "source"
    src_dir.mkdir()
    file_path = src_dir / "my_image.png"
    file_path.write_text("fake image content")
    
    saved_filename = storage.store(file_path)
    
    assert "_original_my_image.png" in saved_filename
    
    target_path = uploads_dir / saved_filename
    assert target_path.exists()
    assert target_path.read_text() == "fake image content"
