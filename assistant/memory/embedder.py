from sentence_transformers import SentenceTransformer
from typing import List

# Load a lightweight model – can be swapped via env var later
_MODEL_NAME = "all-MiniLM-L6-v2"
_model = SentenceTransformer(_MODEL_NAME)

def embed_texts(texts: List[str]) -> List[List[float]]:
    """Return list of embedding vectors for the given texts."""
    return model.encode(texts, convert_to_numpy=True).tolist()
