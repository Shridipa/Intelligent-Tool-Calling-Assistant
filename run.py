"""
Entry point – run with:
    python run.py
or:
    uvicorn run:app --reload
"""
import uvicorn
from assistant.backend.main import app  # noqa: F401 (re-export for uvicorn)

if __name__ == "__main__":
    uvicorn.run(
        "assistant.backend.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info",
    )
