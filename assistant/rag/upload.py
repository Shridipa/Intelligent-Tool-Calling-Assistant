import os
from pathlib import Path
from fastapi import APIRouter, File, UploadFile, HTTPException
from ..memory.embedder import embed_texts
from ..memory.chromadb_wrapper import EmbeddingStore
from typing import List

router = APIRouter()

# Re‑use the same embedding store singleton as in backend
_embedding_store = EmbeddingStore()

def _split_text(text: str, chunk_size: int = 500) -> List[str]:
    """Naïve splitter that breaks text into ``chunk_size``‑character chunks.
    Real implementations would use token‑aware splitting.
    """
    return [text[i:i+chunk_size] for i in range(0, len(text), chunk_size)]

@router.post("/rag/upload")
async def upload_document(file: UploadFile = File(...)):
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")
    content = await file.read()
    try:
        text = content.decode("utf-8")
    except UnicodeDecodeError:
        raise HTTPException(status_code=400, detail="File must be UTF‑8 text")
    # Split, embed, store
    chunks = _split_text(text)
    ids = [f"{file.filename}_{i}" for i in range(len(chunks))]
    embeddings = embed_texts(chunks)
    _embedding_store.add_documents(ids, chunks, embeddings)
    return {"status": "ok", "chunks": len(chunks)}
