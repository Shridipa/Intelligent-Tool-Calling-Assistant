const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface Message {
  role: "user" | "assistant";
  content: string;
}

export interface ChatResponse {
  session_id: string;
  reply: string;
}

export interface ToolResult {
  result: unknown;
  error?: string;
}

export interface RAGResult {
  id: string;
  snippet: string;
  distance: number;
}

// ── Chat ──────────────────────────────────────────────────
export async function sendChat(
  message: string,
  sessionId?: string
): Promise<ChatResponse> {
  const res = await fetch(`${BASE_URL}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, user_id: sessionId }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Chat error ${res.status}: ${err}`);
  }
  return res.json();
}

export async function streamChat(
  message: string,
  sessionId?: string,
  onChunk?: (text: string) => void
): Promise<string> {
  const res = await fetch(`${BASE_URL}/api/chat/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, user_id: sessionId }),
  });
  
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Chat error ${res.status}: ${err}`);
  }
  
  if (!res.body) throw new Error("No response body");
  
  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let fullText = "";
  
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });
    fullText += chunk;
    if (onChunk) onChunk(chunk);
  }
  
  return fullText;
}

export async function getSessionHistory(
  sessionId: string
): Promise<Message[]> {
  const res = await fetch(`${BASE_URL}/api/sessions/${sessionId}/history`);
  if (!res.ok) throw new Error("Failed to load history");
  const data = await res.json();
  return data.messages as Message[];
}

// ── Tools ─────────────────────────────────────────────────
export async function fetchTools(): Promise<string[]> {
  const res = await fetch(`${BASE_URL}/api/tools`);
  if (!res.ok) throw new Error("Failed to load tools");
  const data = await res.json();
  return data.tools as string[];
}

export async function runTool(
  tool: string,
  payload: Record<string, unknown>
): Promise<ToolResult> {
  const res = await fetch(`${BASE_URL}/api/tool/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tool, payload }),
  });
  if (!res.ok) throw new Error(`Tool error ${res.status}`);
  return res.json();
}

// ── RAG ───────────────────────────────────────────────────
export async function uploadDocument(file: File): Promise<{ chunks: number }> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${BASE_URL}/api/rag/upload`, {
    method: "POST",
    body: form,
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Upload error ${res.status}: ${err}`);
  }
  return res.json();
}

export async function queryRAG(
  query: string,
  topK = 5
): Promise<RAGResult[]> {
  const res = await fetch(`${BASE_URL}/api/rag/query`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, top_k: topK }),
  });
  if (!res.ok) throw new Error("RAG query failed");
  const data = await res.json();
  return data.results as RAGResult[];
}

// ── Health ────────────────────────────────────────────────
export async function checkHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${BASE_URL}/api/health`, {
      signal: AbortSignal.timeout(3000),
    });
    return res.ok;
  } catch {
    return false;
  }
}
