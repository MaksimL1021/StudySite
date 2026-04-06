from dataclasses import dataclass


@dataclass
class TaskPageQuery:
    number: str
    content_type: str
