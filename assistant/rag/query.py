from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from ..memory.chromadb_wrapper import EmbeddingStore
from ..memory.embedder import embed_texts
from typing import List

router = APIRouter()
_embedding_store = EmbeddingStore()

class QueryRequest(BaseModel):
    query: str
    top_k: int = 5

class DocumentResult(BaseModel):
    id: str
    snippet: str
    distance: float

class QueryResponse(BaseModel):
    results: List[DocumentResult]

@router.post("/rag/query", response_model=QueryResponse)
async def rag_query(req: QueryRequest):
    # Embed the query
    query_emb = embed_texts([req.query])
    matches = _embedding_store.query(query_emb, n_results=req.top_k)
    # Return snippets (documents) with distances
    return QueryResponse(
        results=[
            DocumentResult(id=m["id"], snippet=m["document"], distance=m["distance"]) for m in matches
        ]
    )
