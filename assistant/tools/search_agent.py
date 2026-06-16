import os
import json
import httpx
from typing import List, Dict

# Optional Tavily API key – can be set in environment or .env
_TAVILY_API_KEY = os.getenv("TAVILY_API_KEY")

def _tavily_search(query: str, max_results: int = 5) -> List[Dict]:
    if not _TAVILY_API_KEY:
        raise RuntimeError("Tavily API key not set")
    endpoint = "https://api.tavily.com/search"
    payload = {
        "api_key": _TAVILY_API_KEY,
        "query": query,
        "max_results": max_results,
        "include_domains": [],
    }
    resp = httpx.post(endpoint, json=payload, timeout=10.0)
    resp.raise_for_status()
    data = resp.json()
    # Expected format: {"results": [{"title":..., "url":..., "content":...}, ...]}
    return data.get("results", [])

def _duckduckgo_search(query: str, max_results: int = 5) -> List[Dict]:
    from ddgs import DDGS
    results = []
    try:
        with DDGS() as ddgs:
            # text search returns a generator of dicts with 'title', 'href', 'body'
            for r in ddgs.text(query, max_results=max_results):
                results.append({
                    "title": r.get("title", ""),
                    "url": r.get("href", ""),
                    "content": r.get("body", "")
                })
    except Exception as e:
        print(f"DDGS error: {e}")
    return results

def search(payload: Dict) -> List[Dict]:
    """Unified search tool.
    Expected payload keys:
        - ``query`` (str): search terms
        - ``max_results`` (int, optional): number of results (default 5)
    Returns a list of result dictionaries with ``title``, ``url`` and ``content`` keys.
    """
    query = payload.get("query")
    if not isinstance(query, str):
        raise ValueError("'query' must be a string")
    max_results = int(payload.get("max_results", 5))
    try:
        return _tavily_search(query, max_results)
    except Exception:
        # Fallback to DuckDuckGo if Tavily fails or no key
        return _duckduckgo_search(query, max_results)
