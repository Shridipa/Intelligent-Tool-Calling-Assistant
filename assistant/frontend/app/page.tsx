"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  sendChat,
  streamChat,
  fetchTools,
  uploadDocument,
  checkHealth,
  Message,
} from "@/lib/api";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// ── Types ─────────────────────────────────────────────────
interface Session {
  id: string;
  label: string;
  messages: Message[];
  createdAt: number;
}

const ALL_TOOLS = [
  "Web Search",
  "Calculator",
  "Code Runner",
  "File Reader"
];

function formatTime(ts: number) {
  const now = new Date();
  const date = new Date(ts);
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (minutes < 60) return `${minutes || 1} min ago`;
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  if (days === 1) return 'Yesterday';
  return `${days} days ago`;
}

function newSessionLabel(idx: number) {
  return `New Conversation`;
}

// Removed custom renderContent

// ── Main Page ─────────────────────────────────────────────
export default function HomePage() {
  const [sessions, setSessions] = useState<Session[]>([
    { id: "mock1", label: "API integration help", messages: [], createdAt: Date.now() - 120000 },
    { id: "mock2", label: "Database schema design", messages: [], createdAt: Date.now() - 3600000 },
    { id: "mock3", label: "Code refactoring", messages: [], createdAt: Date.now() - 10800000 },
    { id: "mock4", label: "Data analysis request", messages: [], createdAt: Date.now() - 86400000 },
  ]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [tools, setTools] = useState<string[]>([]);
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [uploadStatus, setUploadStatus] = useState<{ type: "success" | "error"; msg: string } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeSession = sessions.find((s) => s.id === activeSessionId) ?? null;

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [activeSession?.messages, isLoading, scrollToBottom]);

  useEffect(() => {
    checkHealth().then(setBackendOnline);
    fetchTools()
      .then(setTools)
      .catch(() => setTools([]));
  }, []);

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 160) + "px";
  }, [inputText]);

  function createSession() {
    const id = crypto.randomUUID();
    const session: Session = {
      id,
      label: newSessionLabel(sessions.length),
      messages: [],
      createdAt: Date.now(),
    };
    setSessions((prev) => [session, ...prev]);
    setActiveSessionId(id);
    setInputText("");
  }

  async function handleSend(text?: string) {
    const msg = (text ?? inputText).trim();
    if (!msg || isLoading) return;

    let sessionId = activeSessionId;

    if (!sessionId) {
      const id = crypto.randomUUID();
      const session: Session = {
        id,
        label: msg.slice(0, 28) + (msg.length > 28 ? "…" : ""),
        messages: [],
        createdAt: Date.now(),
      };
      setSessions((prev) => [session, ...prev]);
      setActiveSessionId(id);
      sessionId = id;
    }

    const userMsg: Message = { role: "user", content: msg };
    const assistantMsg: Message = { role: "assistant", content: "" };

    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId ? { ...s, messages: [...s.messages, userMsg, assistantMsg] } : s
      )
    );
    setInputText("");
    setIsLoading(true);

    try {
      await streamChat(msg, sessionId, (chunk) => {
        setSessions((prev) =>
          prev.map((s) => {
            if (s.id !== sessionId) return s;
            const newMessages = [...s.messages];
            const lastIdx = newMessages.length - 1;
            newMessages[lastIdx] = {
              ...newMessages[lastIdx],
              content: newMessages[lastIdx].content + chunk,
            };
            return { ...s, messages: newMessages };
          })
        );
      });
    } catch (e) {
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== sessionId) return s;
          const newMessages = [...s.messages];
          newMessages[newMessages.length - 1] = {
            role: "assistant",
            content: `⚠️ Error: ${e instanceof Error ? e.message : "Unknown error"}. Make sure the backend is running on port 8000.`,
          };
          return { ...s, messages: newMessages };
        })
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  async function handleFileUpload(file: File) {
    setUploadStatus(null);
    try {
      const result = await uploadDocument(file);
      setUploadStatus({
        type: "success",
        msg: `Uploaded "${file.name}"`,
      });
    } catch (e) {
      setUploadStatus({
        type: "error",
        msg: `Upload failed: ${e instanceof Error ? e.message : "Unknown error"}`,
      });
    }
  }

  return (
    <div className="flex h-screen bg-[#F8FAFC] text-[#0F172A] font-sans overflow-hidden">
      
      {/* ── LEFT SIDEBAR (Claude Desktop Style) ───────────────────────────────────────── */}
      <aside className="w-[260px] shrink-0 border-r border-[#E5E7EB] bg-[#FAFAFC] flex flex-col h-full z-20 transition-all duration-300">
        <div className="p-4 flex items-center justify-between">
           <div className="flex items-center gap-2">
             <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center text-white shrink-0">
               <span className="material-symbols-outlined text-[18px]">temp_preferences_custom</span>
             </div>
             <span className="font-semibold text-[15px] tracking-tight">ITCA</span>
           </div>
           <button onClick={createSession} className="text-[#64748B] hover:text-black transition-colors p-1" title="New Session">
             <span className="material-symbols-outlined text-[20px]">edit_square</span>
           </button>
        </div>

        <div className="px-4 pb-4 pt-2">
           <button 
             onClick={createSession} 
             className="w-full bg-white border border-[#E2E8F0] shadow-sm text-[#0F172A] rounded-lg py-2 flex items-center gap-2 px-3 font-medium hover:bg-[#F8FAFC] transition-colors text-[14px]"
           >
             <span className="material-symbols-outlined text-[18px]">add</span>
             Start new chat
           </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 custom-scrollbar">
           <div className="text-[11px] font-semibold text-[#64748B] mb-2 px-2 tracking-wider uppercase mt-4">History</div>
           <div className="space-y-0.5">
             {sessions.map((s) => (
               <div
                 key={s.id}
                 onClick={() => setActiveSessionId(s.id)}
                 className={`rounded-md px-2 py-2 cursor-pointer flex items-center gap-3 transition-colors ${
                   s.id === activeSessionId
                     ? "bg-[#E2E8F0]/50 text-[#0F172A] font-medium"
                     : "text-[#475569] hover:bg-[#E2E8F0]/30"
                 }`}
               >
                 <span className="material-symbols-outlined text-[16px] opacity-70">chat_bubble</span>
                 <span className="text-[13px] truncate flex-1">{s.label}</span>
               </div>
             ))}
           </div>
        </nav>

        {/* Account Bottom */}
        <div className="p-3 border-t border-[#E5E7EB] mt-auto">
           <button onClick={() => alert("Settings coming soon!")} className="flex items-center gap-2.5 hover:bg-[#E2E8F0]/50 rounded-lg transition-colors w-full text-left p-2">
             <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#4F46E5] to-[#9333EA] flex items-center justify-center text-white font-semibold text-[12px] shrink-0">SJ</div>
             <span className="text-[14px] font-medium text-[#0F172A] truncate flex-1">Sarah Johnson</span>
             <span className="material-symbols-outlined text-[#64748B] text-[18px]">settings</span>
           </button>
        </div>
      </aside>

      {/* ── MAIN WORKSPACE ─────────────────────────────────────── */}
      <div className="flex-1 flex justify-center bg-[#F8FAFC]">
        <main className="w-full max-w-[1100px] flex flex-col relative h-full">
           
           {/* Top Header */}
           <header className="h-[60px] shrink-0 flex items-center justify-between px-8">
             <div className="flex items-center gap-2 text-[14px] font-semibold text-[#0F172A]">
               {activeSession ? activeSession.label : 'New Conversation'}
             </div>
             <div className="flex items-center gap-4">
               <div className="flex items-center gap-1.5 bg-white border border-[#E2E8F0] px-3 py-1.5 rounded-full shadow-sm">
                 <div className={`w-2 h-2 rounded-full ${backendOnline ? 'bg-[#10B981]' : 'bg-[#EF4444]'}`}></div>
                 <span className="text-[12px] font-medium text-[#475569]">{backendOnline ? 'Connected' : 'Offline'}</span>
               </div>
             </div>
           </header>

           {/* Content area */}
           <div className="flex-1 overflow-y-auto px-8 custom-scrollbar flex flex-col">
             {(!activeSession || activeSession.messages.length === 0) && !isLoading ? (
               <div className="flex-1 flex flex-col pt-[60px] pb-[24px]">
                 <div className="flex-1 flex flex-col justify-center animate-slide-in">
                   
                   {/* Hero Section */}
                   <div className="mb-12">
                     <h1 className="text-[56px] font-[800] leading-[1.1] text-[#0F172A] mb-6 tracking-tight">
                       What can I help you <br/>
                       <span className="bg-clip-text text-transparent bg-gradient-to-r from-[#4F46E5] to-[#9333EA]">build today?</span>
                     </h1>
                     <p className="text-[18px] text-[#64748B] leading-[1.7] max-w-[700px] whitespace-normal break-normal break-words">
                       I can help you call tools, run code, fetch data, analyze results, and automate complex tasks.
                     </p>
                   </div>
                   
                   {/* Spacing to push composer down naturally or just margin-top: auto on composer */}
                 </div>
               </div>
             ) : (
               <div className="flex-1 flex flex-col gap-6 py-6 max-w-[800px] mx-auto w-full">
                 {activeSession?.messages.map((msg, i) => (
                   <div key={i} className="flex flex-col gap-2">
                     {msg.role === "user" ? (
                       <div className="self-end max-w-[80%] bg-[#4F46E5] px-5 py-3.5 rounded-2xl rounded-tr-sm text-[15px] text-white shadow-sm">
                         {msg.content}
                       </div>
                     ) : (
                       <div className="self-start w-full text-[15px] text-[#0F172A] leading-relaxed flex gap-4">
                         <div className="w-8 h-8 rounded-full bg-[#10B981] flex items-center justify-center shrink-0 text-white shadow-sm mt-1">
                           <span className="material-symbols-outlined text-[16px]">temp_preferences_custom</span>
                         </div>
                          <div className="flex-1 bg-white border border-[#E2E8F0] p-5 rounded-2xl shadow-sm overflow-hidden prose prose-sm max-w-none text-[#0F172A] prose-p:leading-relaxed prose-headings:font-bold prose-h1:text-[22px] prose-h2:text-[18px] prose-h3:text-[16px] prose-a:text-[#4F46E5] prose-pre:bg-[#1E293B] prose-pre:text-[#F8FAFC] prose-pre:rounded-xl prose-pre:p-4 prose-code:text-[#4F46E5] prose-code:bg-[#F1F5F9] prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:border prose-code:border-[#E2E8F0] prose-code:before:content-none prose-code:after:content-none prose-li:my-1">
                           <ReactMarkdown remarkPlugins={[remarkGfm]}>
                             {msg.content}
                           </ReactMarkdown>
                         </div>
                       </div>
                     )}
                   </div>
                 ))}
                 {isLoading && (
                   <div className="self-start flex gap-4 items-center mt-2">
                     <div className="w-8 h-8 rounded-full bg-[#10B981] flex items-center justify-center shrink-0 text-white shadow-sm">
                       <span className="material-symbols-outlined text-[16px]">temp_preferences_custom</span>
                     </div>
                     <div className="flex gap-1.5 items-center bg-white border border-[#E2E8F0] px-4 py-3 rounded-2xl shadow-sm">
                       <div className="w-2 h-2 bg-[#94A3B8] rounded-full animate-pulse-slow"></div>
                       <div className="w-2 h-2 bg-[#94A3B8] rounded-full animate-pulse-slow" style={{animationDelay: '0.2s'}}></div>
                       <div className="w-2 h-2 bg-[#94A3B8] rounded-full animate-pulse-slow" style={{animationDelay: '0.4s'}}></div>
                     </div>
                   </div>
                 )}
                 <div ref={messagesEndRef} className="h-4" />
               </div>
             )}

             {/* Bottom anchored elements */}
             <div className="mt-auto flex flex-col gap-6 pb-6 pt-4 bg-[#F8FAFC]">
               {(!activeSession || activeSession.messages.length === 0) && !isLoading && (
                 <div className="grid grid-cols-4 gap-[20px] w-full animate-slide-in" style={{animationDelay: '0.1s'}}>
                   {[
                     { icon: "public", title: "Search Web", desc: "Find recent information" },
                     { icon: "code", title: "Run Code", desc: "Execute Python scripts" },
                     { icon: "description", title: "Analyze File", desc: "Extract insights" },
                     { icon: "auto_awesome", title: "Automation", desc: "Multi-step workflows" }
                   ].map((item, idx) => (
                     <button 
                       key={idx}
                       onClick={() => handleSend(item.title)}
                       className="bg-white border border-[#E2E8F0] rounded-[20px] h-[140px] p-5 text-left group transition-all duration-300 hover:-translate-y-[6px] hover:shadow-[0_20px_40px_rgba(0,0,0,0.08)] flex flex-col"
                     >
                       <span className="material-symbols-outlined text-[#4F46E5] text-[24px] mb-auto">{item.icon}</span>
                       <div>
                         <h4 className="text-[15px] font-semibold text-[#0F172A]">{item.title}</h4>
                         <p className="text-[13px] text-[#64748B] mt-1">{item.desc}</p>
                       </div>
                     </button>
                   ))}
                 </div>
               )}

               {/* Composer */}
               <div className="w-full relative">
                 {uploadStatus && (
                   <div className={`absolute -top-10 left-0 text-[12px] px-3 py-1.5 rounded-lg shadow-sm ${uploadStatus.type === 'success' ? 'bg-[#10B981]/10 text-[#059669] border border-[#10B981]/20' : 'bg-[#EF4444]/10 text-[#DC2626] border border-[#EF4444]/20'}`}>
                     {uploadStatus.msg}
                   </div>
                 )}
                 <div className="w-full bg-white border border-[#E2E8F0] shadow-[0_4px_24px_rgba(15,23,42,0.06)] rounded-[20px] p-2 flex flex-col">
                 <textarea
                   ref={textareaRef}
                   className="w-full bg-transparent border-none outline-none resize-none px-4 pt-4 pb-2 text-[15px] text-[#0F172A] placeholder:text-[#94A3B8] custom-scrollbar min-h-[56px] max-h-[200px]"
                   placeholder="Message ITCA... (Shift+Enter for new line)"
                   value={inputText}
                   onChange={(e) => setInputText(e.target.value)}
                   onKeyDown={handleKeyDown}
                   disabled={isLoading}
                   rows={1}
                 />
                 <div className="flex items-center justify-between px-2 pb-1 pt-2">
                   <div className="flex items-center gap-1">
                     <input
                       ref={fileInputRef}
                       type="file"
                       className="hidden"
                       onChange={(e) => {
                         const file = e.target.files?.[0];
                         if (file) handleFileUpload(file);
                         e.target.value = "";
                       }}
                     />
                     <button onClick={() => fileInputRef.current?.click()} className="p-2 text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] rounded-lg transition-colors flex items-center justify-center">
                       <span className="material-symbols-outlined text-[20px]">attach_file</span>
                     </button>
                     <button onClick={() => setInputText((prev) => prev + (prev.endsWith(" ") || prev === "" ? "" : " ") + "@tool ")} className="p-2 text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] rounded-lg transition-colors flex items-center justify-center" title="Insert Tool Tag">
                       <span className="material-symbols-outlined text-[20px]">function</span>
                     </button>
                     <button onClick={() => setInputText((prev) => prev + (prev.endsWith(" ") || prev === "" ? "" : " ") + "@search ")} className="p-2 text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] rounded-lg transition-colors flex items-center justify-center" title="Insert Search Tag">
                       <span className="material-symbols-outlined text-[20px]">public</span>
                     </button>
                   </div>
                   <button 
                     onClick={() => handleSend()}
                     disabled={!inputText.trim() || isLoading}
                     className="w-10 h-10 bg-black text-white rounded-full flex items-center justify-center hover:bg-[#333] disabled:opacity-30 disabled:hover:bg-black transition-colors"
                   >
                     <span className="material-symbols-outlined text-[18px]">arrow_upward</span>
                   </button>
                 </div>
               </div>
               </div>
               <div className="text-center pb-2">
                 <span className="text-[12px] text-[#94A3B8]">AI can make mistakes. Check important info.</span>
               </div>
             </div>
           </div>
        </main>
      </div>

      {/* ── RIGHT PANEL (Workspace Context) ────────────────────────────────────────── */}
      <aside className="w-[320px] shrink-0 border-l border-[#E5E7EB] bg-[#FAFAFC] flex flex-col h-full z-20">
         <div className="p-6 border-b border-[#E5E7EB]">
           <h2 className="text-[14px] font-bold text-[#0F172A] uppercase tracking-wider">Workspace Context</h2>
         </div>

         <div className="p-6 flex-1 overflow-y-auto custom-scrollbar flex flex-col gap-8">
           
           {/* Available Tools - Compact Pills */}
           <div>
             <h3 className="text-[12px] font-semibold text-[#64748B] mb-3 uppercase tracking-wider">Available Tools</h3>
             <div className="flex flex-wrap gap-2">
               {ALL_TOOLS.map((tool) => (
                 <div key={tool} className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#E2E8F0] rounded-full shadow-sm text-[13px] font-medium text-[#0F172A]">
                   <span className="material-symbols-outlined text-[#10B981] text-[14px]">check</span>
                   {tool}
                 </div>
               ))}
             </div>
           </div>

           {/* Memory Display */}
           <div>
             <h3 className="text-[12px] font-semibold text-[#64748B] mb-3 uppercase tracking-wider">Memory</h3>
             <div className="flex flex-col gap-2">
               <div className="flex items-center gap-3 p-3 bg-white border border-[#E2E8F0] rounded-xl shadow-sm">
                 <div className="w-8 h-8 rounded-lg bg-[#F0FDFA] text-[#0D9488] flex items-center justify-center">
                   <span className="material-symbols-outlined text-[18px]">database</span>
                 </div>
                 <div className="flex flex-col">
                   <span className="text-[13px] font-semibold text-[#0F172A]">Vector Store Connected</span>
                   <span className="text-[11px] text-[#64748B]">ChromaDB active</span>
                 </div>
               </div>
               <div className="flex items-center gap-3 p-3 bg-white border border-[#E2E8F0] rounded-xl shadow-sm">
                 <div className="w-8 h-8 rounded-lg bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center">
                   <span className="material-symbols-outlined text-[18px]">history</span>
                 </div>
                 <div className="flex flex-col">
                   <span className="text-[13px] font-semibold text-[#0F172A]">Session Memory Active</span>
                   <span className="text-[11px] text-[#64748B]">Context available</span>
                 </div>
               </div>
             </div>
           </div>

           {/* Agent Activity - Timeline UI */}
           <div>
             <h3 className="text-[12px] font-semibold text-[#64748B] mb-4 uppercase tracking-wider">Agent Activity</h3>
             {activeSession ? (
               <div className="relative pl-3 ml-2 border-l-2 border-[#E2E8F0] space-y-6">
                 <div className="relative">
                   <div className="absolute -left-[17px] top-0.5 w-3 h-3 bg-[#E2E8F0] rounded-full border-2 border-[#FAFAFC]"></div>
                   <div className="flex flex-col gap-0.5">
                     <span className="text-[13px] font-medium text-[#64748B]">Tool Selected</span>
                   </div>
                 </div>
                 <div className="relative">
                   <div className="absolute -left-[17px] top-0.5 w-3 h-3 bg-[#E2E8F0] rounded-full border-2 border-[#FAFAFC]"></div>
                   <div className="flex flex-col gap-0.5">
                     <span className="text-[13px] font-medium text-[#64748B]">Reasoning</span>
                   </div>
                 </div>
                 <div className="relative">
                   <div className="absolute -left-[17px] top-0.5 w-3 h-3 bg-[#4F46E5] rounded-full border-2 border-[#FAFAFC] shadow-[0_0_0_2px_rgba(79,70,229,0.2)] animate-pulse-slow"></div>
                   <div className="flex flex-col gap-0.5">
                     <span className="text-[13px] font-semibold text-[#4F46E5]">Execution</span>
                     <span className="text-[12px] text-[#64748B]">Waiting for agent...</span>
                   </div>
                 </div>
                 <div className="relative opacity-40">
                   <div className="absolute -left-[17px] top-0.5 w-3 h-3 bg-[#E2E8F0] rounded-full border-2 border-[#FAFAFC]"></div>
                   <div className="flex flex-col gap-0.5">
                     <span className="text-[13px] font-medium text-[#64748B]">Completed</span>
                   </div>
                 </div>
               </div>
             ) : (
                <div className="text-[#64748B] text-[13px] italic bg-white border border-[#E2E8F0] p-4 rounded-xl text-center shadow-sm">
                   Start a conversation to see execution steps.
                </div>
             )}
           </div>

         </div>
      </aside>

    </div>
  );
}
