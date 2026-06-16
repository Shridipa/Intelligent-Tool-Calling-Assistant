from typing import AsyncGenerator
from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage, AIMessage, SystemMessage
from langgraph.prebuilt import create_react_agent

from .config import OPENROUTER_API_KEY, DEFAULT_MODEL
from .langgraph_tools import get_langchain_tools

def _convert_messages(messages: list[dict]):
    lc_messages = []
    # Add a system message to guide the agent
    lc_messages.append(SystemMessage(content="You are a helpful AI assistant with tool calling capabilities. Use tools whenever needed to answer the user's queries."))
    for m in messages:
        if m["role"] == "user":
            lc_messages.append(HumanMessage(content=m["content"]))
        elif m["role"] == "assistant":
            lc_messages.append(AIMessage(content=m["content"]))
    return lc_messages

async def call_llm(messages: list[dict], model: str | None = None) -> str:
    """Synchronous-like wrapper for backwards compatibility."""
    llm = ChatOpenAI(
        model=model or DEFAULT_MODEL,
        openai_api_key=OPENROUTER_API_KEY,
        openai_api_base="https://openrouter.ai/api/v1",
        max_retries=2,
    )
    agent = create_react_agent(llm, get_langchain_tools())
    
    result = await agent.ainvoke({"messages": _convert_messages(messages)})
    
    final_ai_message = next(
        (msg for msg in reversed(result["messages"]) if msg.type == "ai"),
        None
    )
    return final_ai_message.content if final_ai_message else ""

async def stream_llm(messages: list[dict], model: str | None = None) -> AsyncGenerator[str, None]:
    """Stream LLM responses. For now, since we want to suppress intermediate planning,
    we run it fully and yield the final answer, ensuring no internal tool thoughts leak."""
    llm = ChatOpenAI(
        model=model or DEFAULT_MODEL,
        openai_api_key=OPENROUTER_API_KEY,
        openai_api_base="https://openrouter.ai/api/v1",
        streaming=False,
        max_retries=2,
    )
    agent = create_react_agent(llm, get_langchain_tools())
    
    result = await agent.ainvoke({"messages": _convert_messages(messages)})
    
    final_ai_message = next(
        (msg for msg in reversed(result["messages"]) if msg.type == "ai"),
        None
    )
    
    content = final_ai_message.content if final_ai_message else ""
    
    # We yield the final response as a chunk to maintain API compatibility
    if content:
        yield content
