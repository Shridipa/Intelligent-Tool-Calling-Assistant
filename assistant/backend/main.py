import uuid
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from fastapi.responses import StreamingResponse

from .llm import call_llm, stream_llm
from assistant.memory.sqlite import SessionStore
from assistant.memory.chromadb_wrapper import EmbeddingStore
from assistant.memory.embedder import embed_texts

app = FastAPI(
    title="Intelligent Tool Calling Assistant API",
    version="1.0.0",
    description="A personal AI assistant with tool calling, RAG, and persistent memory.",
)

# ── CORS ─────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Singletons ────────────────────────────────────────────────────────────────
_session_store = SessionStore()
_embedding_store = EmbeddingStore()

# ── Tool registry ─────────────────────────────────────────────────────────────
from ..tools.registry import ToolRegistry
from ..tools.calculator import calculate as calc_tool
from ..tools.datetime_tool import now as now_tool
from ..tools.file_reader import read_file as read_tool
from ..tools.search_agent import search as search_tool

_tool_registry = ToolRegistry()
_tool_registry.register("calculator", calc_tool)
_tool_registry.register("datetime", now_tool)
_tool_registry.register("file_reader", read_tool)
_tool_registry.register("search", search_tool)

# ── RAG routers ───────────────────────────────────────────────────────────────
from ..rag.upload import router as rag_upload_router
from ..rag.query import router as rag_query_router
app.include_router(rag_upload_router, prefix="/api")
app.include_router(rag_query_router, prefix="/api")

# ─────────────────────────────────────────────────────────────────────────────
# Health & info
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/")
def read_root():
    return {"message": "Intelligent Tool Calling Assistant Backend is running! Access the frontend at http://localhost:3000"}

@app.get("/api/health")
def health():
    return {"status": "ok", "version": "1.0.0"}

@app.get("/api/tools")
def list_tools():
    """Return the list of registered tools."""
    return {"tools": _tool_registry.list_tools()}

# ─────────────────────────────────────────────────────────────────────────────
# Chat
# ─────────────────────────────────────────────────────────────────────────────

class ChatRequest(BaseModel):
    user_id: str | None = None
    message: str

class ChatResponse(BaseModel):
    session_id: str
    reply: str

@app.post("/api/chat", response_model=ChatResponse)
async def chat_endpoint(req: ChatRequest):
    session_id = req.user_id or _session_store.create_session()
    _session_store.save_message(session_id, "user", req.message)
    history = _session_store.get_history(session_id)
    reply = await call_llm(history)
    
    # Sanitization
    unwanted = ["temp_preferences_custom", "agent_state", "memory_context", "tool_trace", "system_prompt"]
    for u in unwanted:
        reply = reply.replace(u, "")
    reply = reply.strip()
    
    _session_store.save_message(session_id, "assistant", reply)
    return ChatResponse(session_id=session_id, reply=reply)

async def stream_and_sanitize(stream_gen, session_id: str):
    unwanted = [
        "temp_preferences_custom",
        "agent_state",
        "memory_context",
        "tool_trace",
        "system_prompt"
    ]
    buffer = ""
    full_response = ""
    
    async for chunk in stream_gen:
        buffer += chunk
        for u in unwanted:
            buffer = buffer.replace(u, "")
            
        max_partial_len = 0
        for u in unwanted:
            for i in range(1, len(u)):
                if buffer.endswith(u[:i]):
                    max_partial_len = max(max_partial_len, i)
        
        if max_partial_len > 0:
            yield_str = buffer[:-max_partial_len]
            buffer = buffer[-max_partial_len:]
        else:
            yield_str = buffer
            buffer = ""
            
        if yield_str:
            full_response += yield_str
            yield yield_str
            
    for u in unwanted:
        buffer = buffer.replace(u, "")
    if buffer:
        full_response += buffer
        yield buffer
        
    _session_store.save_message(session_id, "assistant", full_response.strip())

@app.post("/api/chat/stream")
async def chat_stream_endpoint(req: ChatRequest):
    session_id = req.user_id or _session_store.create_session()
    _session_store.save_message(session_id, "user", req.message)
    history = _session_store.get_history(session_id)
    
    # We yield Server-Sent Events (SSE) or just raw text stream. 
    # Actually, returning plain text stream is easier to parse with simple fetch.
    return StreamingResponse(stream_and_sanitize(stream_llm(history), session_id), media_type="text/plain")

@app.get("/api/sessions/{session_id}/history")
def get_session_history(session_id: str):
    """Return full chat history for a session."""
    history = _session_store.get_history(session_id)
    return {"session_id": session_id, "messages": history}

# ─────────────────────────────────────────────────────────────────────────────
# Embeddings
# ─────────────────────────────────────────────────────────────────────────────

class EmbedRequest(BaseModel):
    ids: list[str]
    texts: list[str]

class EmbedResponse(BaseModel):
    status: str

@app.post("/api/embeddings/add", response_model=EmbedResponse)
def add_embeddings(req: EmbedRequest):
    if len(req.ids) != len(req.texts):
        raise HTTPException(status_code=400, detail="ids and texts length mismatch")
    embeddings = embed_texts(req.texts)
    _embedding_store.add_documents(req.ids, req.texts, embeddings)
    return EmbedResponse(status="ok")

class QueryRequest(BaseModel):
    query: str
    top_k: int = 5

class QueryResult(BaseModel):
    id: str
    document: str
    distance: float

class QueryResponse(BaseModel):
    results: list[QueryResult]

@app.post("/api/embeddings/query", response_model=QueryResponse)
def query_embeddings(req: QueryRequest):
    query_emb = embed_texts([req.query])
    matches = _embedding_store.query(query_emb, n_results=req.top_k)
    return QueryResponse(results=[QueryResult(**m) for m in matches])

# ─────────────────────────────────────────────────────────────────────────────
# Tool execution
# ─────────────────────────────────────────────────────────────────────────────

class ToolRequest(BaseModel):
    tool: str
    payload: dict

class ToolResponse(BaseModel):
    result: dict | str | float | list | None
    error: str | None = None

@app.post("/api/tool/run", response_model=ToolResponse)
def run_tool(req: ToolRequest):
    try:
        func = _tool_registry.get(req.tool)
        result = func(req.payload)
        return ToolResponse(result=result)
    except KeyError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        return ToolResponse(result=None, error=str(e))
