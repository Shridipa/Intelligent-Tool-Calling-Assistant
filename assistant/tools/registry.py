from typing import Callable, Any, Dict

class ToolRegistry:
    """Simple registry mapping tool names to callables.

    Each callable receives a single ``payload`` dict and returns any JSON‑serialisable value.
    """

    def __init__(self):
        self._registry: Dict[str, Callable[[Dict[str, Any]], Any]] = {}

    def register(self, name: str, func: Callable[[Dict[str, Any]], Any]):
        if name in self._registry:
            raise ValueError(f"Tool '{name}' is already registered")
        self._registry[name] = func

    def get(self, name: str) -> Callable[[Dict[str, Any]], Any]:
        try:
            return self._registry[name]
        except KeyError:
            raise KeyError(f"Tool '{name}' not found in registry")

    def list_tools(self) -> list[str]:
        return list(self._registry.keys())
