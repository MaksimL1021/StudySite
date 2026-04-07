import pytest
from pathlib import Path
import pandas as pd
from app.imports.task_import.parser import TaskImportParser
from unittest.mock import patch

@pytest.fixture
def parser():
    return TaskImportParser()

def test_extract_folder_meta(parser):
    number, ctype = parser._extract_folder_meta(Path("/tmp/17_dz"))
    assert number == "17"
    assert ctype == "dz"

def test_extract_folder_meta_invalid(parser):
    with pytest.raises(ValueError, match="Folder name must be in format"):
        parser._extract_folder_meta(Path("/tmp/invalidname"))

def test_find_source_file_not_found(parser, tmp_path):
    with pytest.raises(FileNotFoundError, match="No .xlsx or .csv"):
        parser._find_source_file(tmp_path)

def test_find_source_file_success(parser, tmp_path):
    (tmp_path / "data.csv").touch()
    f = parser._find_source_file(tmp_path)
    assert f.name == "data.csv"

def test_nullable_str(parser):
    assert parser._nullable_str(None) is None
    assert parser._nullable_str(float("nan")) is None
    assert parser._nullable_str("  ") is None
    assert parser._nullable_str(" hello ") == "hello"

def test_parse_folder_not_found(parser):
    with pytest.raises(FileNotFoundError, match="Import folder not found"):
        parser.parse_folder("/tmp/does/not/exist/99_kr")

@patch('app.imports.task_import.parser.pd.read_csv')
@patch('app.imports.task_import.parser.TaskImportParser._find_source_file')
def test_parse_folder_missing_columns(mock_find, mock_read_csv, parser, tmp_path):
    folder = tmp_path / "17_kr"
    folder.mkdir()
    
    source = folder / "data.csv"
    source.touch()
    
    mock_find.return_value = source
    mock_read_csv.return_value = pd.DataFrame({"wrong": [1]})
    
    with pytest.raises(ValueError, match="missing required columns"):
        parser.parse_folder(str(folder))

@patch('app.imports.task_import.parser.pd.read_csv')
@patch('app.imports.task_import.parser.TaskImportParser._find_source_file')
def test_parse_folder_success(mock_find, mock_read_csv, parser, tmp_path):
    folder = tmp_path / "17_kr"
    folder.mkdir()
    
    source = folder / "data.csv"
    source.touch()
    mock_find.return_value = source
    
    df = pd.DataFrame({
        "ответ": ["answer1", "answer2"],
        "текст": ["t1", "t2"],
        "шаблон": ["tp1", None]
    })
    mock_read_csv.return_value = df
    
    rows = parser.parse_folder(str(folder))
    
    assert len(rows) == 2
    assert rows[0].raw_answer == "answer1"
    assert rows[0].text == "t1"
    assert rows[0].raw_template_type == "tp1"
    
    assert rows[1].raw_answer == "answer2"
    assert rows[1].text == "t2"
    assert rows[1].raw_template_type is None
    
    assert mock_read_csv.called
