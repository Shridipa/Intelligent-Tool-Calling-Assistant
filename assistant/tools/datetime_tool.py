from datetime import datetime

def now(_: dict) -> str:
    """Return the current UTC timestamp as ISO‑8601 string.
    Payload is ignored but kept for a uniform signature.
    """
    return datetime.utcnow().isoformat() + "Z"
