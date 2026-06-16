# Intelligent Personal Assistant with Tool Calling

## System Design Diagram
```
Frontend
    ↓
FastAPI Backend
    ↓
Agent Orchestrator (LangGraph)
    ↓
Tool Layer
    ↓
Memory Layer
    ↓
LLM Layer
    ↓
Database
```

## Technology Stack

**AI**
- LangChain
- LangGraph
- OpenRouter
- DeepSeek V3

**Backend**
- FastAPI
- Pydantic
- Uvicorn

**Memory**
- SQLite
- ChromaDB

**Embeddings**
- Sentence Transformers

**Frontend**
- React
- Next.js
- Tailwind

## Folder Structure
```
assistant/
├── backend/
├── frontend/
├── agents/
├── tools/
├── memory/
├── rag/
├── database/
├── tests/
└── docs/
```
