# 🤖 Intelligent Tool Calling Assistant

A full-stack AI assistant with **tool calling**, **persistent memory**, **semantic search (RAG)**, and a premium **Next.js chat UI** — all powered by a **100% free stack**.

[![Python](https://img.shields.io/badge/Python-3.10+-blue?logo=python)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-green?logo=fastapi)](https://fastapi.tiangolo.com)
[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org)
[![LangGraph](https://img.shields.io/badge/LangGraph-1.2-orange)](https://langchain-ai.github.io/langgraph/)
[![OpenRouter](https://img.shields.io/badge/OpenRouter-Free_Tier-purple)](https://openrouter.ai)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## ✨ Features

| Feature | Details |
|---|---|
| 🧠 **LangGraph ReAct Agent** | Full tool-calling loop — no intermediate reasoning shown to users |
| 🔧 **Built-in Tools** | Calculator, DateTime, Web Search (DuckDuckGo), File Reader |
| 💾 **Persistent Memory** | SQLite session history per user |
| 🔍 **Semantic Search (RAG)** | ChromaDB + Sentence Transformers for document Q&A |
| 📡 **Streaming Responses** | Server-sent streaming from backend to frontend |
| 🖥️ **Premium Chat UI** | Next.js 15 with Markdown rendering and dark mode |
| 🆓 **100% Free Stack** | OpenRouter free tier — no paid API keys needed |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────┐
│            Next.js Frontend             │
│         (Streaming Chat UI)             │
└──────────────────┬──────────────────────┘
                   │ HTTP / Streaming
┌──────────────────▼──────────────────────┐
│           FastAPI Backend               │
│     /api/chat  /api/chat/stream         │
│     /api/tool/run  /api/rag/*           │
└──────────────────┬──────────────────────┘
                   │
┌──────────────────▼──────────────────────┐
│      LangGraph ReAct Agent              │
│   (Runs full tool loop, returns only    │
│    the final answer to the user)        │
└──────┬──────────┬──────────┬────────────┘
       │          │          │
  ┌────▼───┐ ┌───▼────┐ ┌───▼──────────┐
  │ Tools  │ │ Memory │ │   LLM Layer  │
  │ calc   │ │ SQLite │ │  OpenRouter  │
  │ search │ │ChromaDB│ │  DeepSeek V3 │
  │ files  │ │  RAG   │ │  (or any)    │
  │ clock  │ └────────┘ └──────────────┘
  └────────┘
```

---

## 📁 Project Structure

```
├── assistant/
│   ├── backend/
│   │   ├── main.py            # FastAPI routes
│   │   ├── llm.py             # LangGraph agent wrapper
│   │   ├── langgraph_tools.py # Tool bindings for LangGraph
│   │   └── config.py          # API key & model config
│   ├── tools/
│   │   ├── calculator.py      # Safe math expression evaluator
│   │   ├── search_agent.py    # DuckDuckGo web search (ddgs)
│   │   ├── datetime_tool.py   # Current date/time
│   │   ├── file_reader.py     # Read local files
│   │   └── registry.py        # Tool registry
│   ├── memory/
│   │   ├── sqlite.py          # Session & chat history store
│   │   ├── chromadb_wrapper.py # Vector DB wrapper
│   │   └── embedder.py        # Sentence Transformers embeddings
│   ├── rag/
│   │   ├── upload.py          # Document ingestion endpoint
│   │   └── query.py           # RAG query endpoint
│   └── frontend/              # Next.js 15 app
│       ├── app/
│       │   ├── page.tsx       # Main chat interface
│       │   ├── layout.tsx
│       │   └── globals.css
│       └── lib/
│           └── api.ts         # API client helpers
├── requirements.txt
├── run.py                     # One-command startup
└── .env                       # API keys (not committed)
```

---

## 🚀 Quick Start

### 1. Clone the repo

```bash
git clone https://github.com/Shridipa/Intelligent-Tool-Calling-Assistant.git
cd Intelligent-Tool-Calling-Assistant
```

### 2. Set up environment variables

Create a `.env` file in the project root:

```env
OPENROUTER_API_KEY=sk-or-...
DEFAULT_MODEL=deepseek/deepseek-chat
```

Get a free API key at [openrouter.ai](https://openrouter.ai).

### 3. Install Python dependencies

```bash
pip install -r requirements.txt
```

### 4. Start the backend

```bash
uvicorn assistant.backend.main:app --reload --host 0.0.0.0 --port 8000
```

### 5. Start the frontend

```bash
cd assistant/frontend
npm install
npm run dev
```

### 6. Open the app

Visit **[http://localhost:3000](http://localhost:3000)** 🎉

---

## 🔧 Available Tools

| Tool | Description | Example Query |
|---|---|---|
| **Calculator** | Safe math expression evaluation | `"What is 15% of 84000?"` |
| **Web Search** | DuckDuckGo search via `ddgs` | `"Who won the latest FIFA World Cup?"` |
| **DateTime** | Current date & time | `"What day is it today?"` |
| **File Reader** | Read content from local files | `"Read the file notes.txt"` |

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/chat` | Non-streaming chat |
| `POST` | `/api/chat/stream` | Streaming chat response |
| `GET` | `/api/tools` | List registered tools |
| `POST` | `/api/tool/run` | Directly invoke a tool |
| `POST` | `/api/rag/upload` | Upload a document for RAG |
| `POST` | `/api/rag/query` | Query uploaded documents |
| `GET` | `/api/health` | Health check |

---

## 🛣️ Roadmap

- [x] Phase 0: Project scaffolding
- [x] Phase 1: Tool calling (Calculator, Search, DateTime, File Reader)
- [x] Phase 2: LangGraph ReAct agent integration
- [x] Phase 3: Persistent SQLite memory
- [x] Phase 4: ChromaDB semantic search
- [x] Phase 5: RAG document upload & query
- [x] Phase 6: Streaming markdown frontend
- [ ] Phase 7: Multi-agent supervisor architecture
- [ ] Phase 8: Google Calendar & Gmail integration
- [ ] Phase 9: Voice input/output
- [ ] Phase 10: MCP (Model Context Protocol) support

---

## 📄 License

MIT — feel free to fork and build on top of this.
