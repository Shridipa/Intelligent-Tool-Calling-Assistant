from pathlib import Path
from typing import Dict

def read_file(payload: Dict) -> str:
    """Read a file's content.
    Expected payload keys:
        - ``path``: absolute path to the file (str)
        - ``max_lines`` (optional): limit of lines to return (int)
    Returns the file content as a string (truncated if ``max_lines`` is set).
    """
    path = payload.get("path")
    if not path:
        raise ValueError("'path' is required")
    max_lines = payload.get("max_lines")
    file_path = Path(path)
    if not file_path.is_file():
        raise FileNotFoundError(f"File not found: {path}")
    with file_path.open("r", encoding="utf-8") as f:
        if max_lines is None:
            return f.read()
        lines = []
        for i, line in enumerate(f):
            if i >= max_lines:
                break
            lines.append(line)
        return "".join(lines)
