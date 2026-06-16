import os
from pathlib import Path

# ── Load from environment ─────────────────────────────────────────────────────
OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY", "")

if not OPENROUTER_API_KEY:
    # Fallback: parse project root .env file
    env_path = Path(__file__).resolve().parents[3] / ".env"
    if not env_path.is_file():
        # Try one level up
        env_path = Path(__file__).resolve().parents[2] / ".env"
    if env_path.is_file():
        for line in env_path.read_text().splitlines():
            line = line.strip()
            if line.startswith("OPENROUTER_API_KEY="):
                OPENROUTER_API_KEY = line.split("=", 1)[1].strip().strip('"').strip("'")
                break

if not OPENROUTER_API_KEY:
    raise RuntimeError(
        "OpenRouter API key not set. "
        "Add OPENROUTER_API_KEY=<key> to the .env file in the project root."
    )

# ── Model config ──────────────────────────────────────────────────────────────
# DeepSeek V3 via OpenRouter (as specified in README)
DEFAULT_MODEL = os.getenv("DEFAULT_MODEL", "deepseek/deepseek-chat")
OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1"
