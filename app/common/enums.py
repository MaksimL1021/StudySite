from enum import Enum


class Mode(str, Enum):
    KR = "kr"
    DZ = "dz"


class PromptType(str, Enum):
    TEXT = "text"
    IMAGE = "image"
    MIXED = "mixed"


class AnswerKind(str, Enum):
    SINGLE = "single"
    PAIR = "pair"
    PAIRS = "pairs"
    MATRIX = "matrix"
    BLOCKS_AB = "blocks_ab"


class AssetRole(str, Enum):
    PROMPT_IMAGE = "prompt_image"
    FILE_A = "file_a"
    FILE_B = "file_b"
