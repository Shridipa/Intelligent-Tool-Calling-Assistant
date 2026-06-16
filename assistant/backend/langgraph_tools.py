from langchain_core.tools import tool
from assistant.tools.calculator import calculate
from assistant.tools.datetime_tool import now
from assistant.tools.file_reader import read_file
from assistant.tools.search_agent import search

@tool
def calculate_tool(expr: str) -> float:
    """Evaluate a simple arithmetic expression (e.g. "2 * (3 + 4)")."""
    return calculate({"expr": expr})

@tool
def datetime_tool() -> str:
    """Return the current UTC timestamp as ISO-8601 string."""
    return now({})

@tool
def file_reader_tool(path: str, max_lines: int = None) -> str:
    """Read a file's content from the given absolute path. Optionally limit the number of lines."""
    return read_file({"path": path, "max_lines": max_lines})

@tool
def search_tool(query: str, max_results: int = 5) -> list[dict]:
    """Search the internet for current information, news, or facts."""
    return search({"query": query, "max_results": max_results})

def get_langchain_tools():
    return [calculate_tool, datetime_tool, file_reader_tool, search_tool]
