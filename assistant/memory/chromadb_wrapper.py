import os
from pathlib import Path
from typing import List

import chromadb
from chromadb.config import Settings

# Simple wrapper around ChromaDB collection for embeddings
class EmbeddingStore:
    def __init__(self, collection_name: str = "assistant_embeddings"):
        # Store data in a "chroma" folder under project root
        db_path = Path(__file__).resolve().parents[2] / "chroma"
        os.makedirs(db_path, exist_ok=True)
        self.client = chromadb.Client(Settings(
            persist_directory=str(db_path),
        ))
        # Get or create collection
        self.collection = self.client.get_or_create_collection(name=collection_name)

    def add_documents(self, ids: List[str], documents: List[str], embeddings: List[List[float]]):
        """Insert documents with pre‑computed embeddings.
        ``ids`` must be unique strings.
        """
        self.collection.add(ids=ids, documents=documents, embeddings=embeddings)
        self.client.persist()

    def query(self, query_embeddings: List[List[float]], n_results: int = 5) -> List[dict]:
        """Return the top ``n_results`` matches for each query embedding.
        Returns list of dicts with ``id``, ``document`` and ``distance`` keys.
        """
        results = self.collection.query(
            query_embeddings=query_embeddings,
            n_results=n_results,
            include=["documents", "distances", "ids"],
        )
        # Normalize result format
        formatted = []
        for i in range(len(results["ids"])):
            for j, doc_id in enumerate(results["ids"][i]):
                formatted.append({
                    "id": doc_id,
                    "document": results["documents"][i][j],
                    "distance": results["distances"][i][j],
                })
        return formatted
