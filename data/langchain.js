// Auto-generated from subjects/langchain-prep.md - 100% Offline Zero-CORS safe
window.SYNAPSE_DATA = window.SYNAPSE_DATA || {};
window.SYNAPSE_DATA['langchain'] = `---
markmap:
  colorFreezeLevel: 2
  initialExpandLevel: 2
  maxWidth: 360
---

# 🔗 LangChain & LCEL Architecture

## 1. LangChain Ecosystem & Modular Design
### Modular Package Split (v0.3+ / Modern)
- **\`langchain-core\`**: Lightweight foundation containing base abstractions (\`Runnable\`, \`BaseChatModel\`, \`BaseMessage\`, \`ChatPromptTemplate\`, \`Document\`, \`@tool\`) with minimal dependencies
- **\`langchain\`**: Higher-level orchestration helpers, text splitters, legacy chains, and agent builders
- **\`langchain-community\`**: 3rd-party community integrations (document loaders, vector stores, community tools)
- **Partner Packages (\`langchain-openai\`, \`langchain-anthropic\`, \`langchain-qdrant\`)**: Independently versioned, production-supported provider integrations
### Framework Selection Matrix
- **When to Choose What** *(Interview Trade-off Table)*:
  | Framework / Approach | Best Use Case | Strengths | When to Avoid |
  | :--- | :--- | :--- | :--- |
  | **Raw Provider SDK** | Single LLM call, ultra-low overhead | Zero abstraction tax, full API control | Multi-provider swaps, complex RAG/tools |
  | **LangChain (LCEL)** | Linear/parallel pipelines & RAG | Unified \`Runnable\`, streaming, fallbacks, tracing | Cyclic agent loops needing state persistence |
  | **LangGraph** | Stateful agents, cycles, HITL | Graph state, checkpoints, interrupts, retries | Simple stateless \`prompt \\| llm\` chains |
  | **LlamaIndex** | Deep data indexing & query engines | Rich ingestion/tree/sub-question retrievers | General-purpose non-RAG agent workflows |
### Legacy Chains vs Modern LCEL
- **Deprecated Legacy (\`LLMChain\`, \`SequentialChain\`, \`RetrievalQA\`)**: Rigid OOP inheritance, opaque prompt wiring, poor streaming & async support
- **Modern LCEL (\`prompt | model | parser\`)**: Declarative DAG composition built on the unified \`Runnable\` interface

## 2. LCEL & The Runnable Protocol
### Why LCEL Replaced Legacy Chains
- **Out-of-the-Box Production Features**: Every LCEL chain automatically supports **sync/async**, **token streaming**, **parallel batching**, **fallbacks**, and **LangSmith tracing**
- **Type-Safe Composition**: \`Runnable[Input, Output]\` tracks input/output schemas across pipes (\`input_schema\`, \`output_schema\`)
### The \`Runnable\` Interface Methods
- **\`invoke\` / \`ainvoke\`**: Single input $\\rightarrow$ single output (sync / async)
- **\`batch\` / \`abatch\`**: Runs a list of inputs concurrently using \`config={"max_concurrency": N}\` to respect rate limits
- **\`stream\` / \`astream\`**: Streams final output tokens immediately as upstream chunks arrive
- **\`astream_events(..., version="v2")\`**: Emits granular lifecycle events (\`on_chat_model_stream\`, \`on_tool_start\`, \`on_retriever_end\`) across nested sub-chains
### Core Runnable Primitives
- **\`RunnableSequence\` (\`|\`)**: Pipe operator chains \`A | B | C\` where output of \`A\` feeds input of \`B\`
- **\`RunnableParallel\` (\`{...}\`)**: Dict literals inside a pipe auto-coerce to parallel execution (e.g., running retriever + passing question concurrently)
- **\`RunnablePassthrough\` & \`.assign()\`**:
  - \`RunnablePassthrough()\` forwards input unchanged
  - \`RunnablePassthrough.assign(k=fn)\` keeps all existing dict keys while computing/adding key \`k\`
- **\`RunnableLambda\`**: Wraps any Python function into a \`Runnable\` (plain functions inside \`|\` are auto-wrapped!)
  - **Async Trap**: Never run blocking sync I/O (\`requests.get\`, \`time.sleep\`) inside \`RunnableLambda\` when calling \`ainvoke\`/\`astream\` — provide an \`async def\` or wrap with \`asyncio.to_thread\`
- **\`RunnableBranch\`**: Routes inputs dynamically across \`(predicate_fn, runnable)\` pairs with a default fallback branch
### Runtime Modifiers & Resilience
- **\`.bind(...)\` / \`.bind_tools(...)\`**: Attaches static runtime kwargs (\`stop\`, \`tools\`, \`response_format\`)
- **\`.with_config(...)\`**: Binds \`tags\`, \`metadata\`, \`run_name\`, and \`callbacks\` for observability
- **\`.configurable_fields(...)\` / \`.configurable_alternatives(...)\`**: Swaps model providers, \`temperature\`, or retriever \`k\` per request via \`config={"configurable": {"llm": "anthropic"}}\` without rebuilding the chain
- **\`.with_retry(stop_after_attempt=3, wait_exponential_jitter=True)\`**: Handles transient \`429\` / \`503\` errors with exponential backoff
- **\`.with_fallbacks([backup_chain])\`**: Automatic failover to a secondary model/provider (e.g., GPT-4o $\\rightarrow$ Claude Sonnet) when primary fails

## 3. Chat Models, Prompts & Messages
### ChatModel vs Legacy LLM
- **\`BaseChatModel\`**: Takes structured \`list[BaseMessage]\` (roles + content + tool calls) and returns an \`AIMessage\` — standard for all modern models
- **Legacy \`BaseLLM\`**: Raw string-in, string-out completion interface (rarely used today)
### Message Protocol Hierarchy
- **\`SystemMessage\`**: Sets persona, grounding rules, and constraints
- **\`HumanMessage\`**: User query or multimodal content blocks (\`[{"type": "text", ...}, {"type": "image_url", ...}]\`)
- **\`AIMessage\`**: Model response containing \`.content\`, \`.tool_calls\`, and \`.usage_metadata\` (input/output/total tokens)
- **\`ToolMessage\`**: Returns tool execution output back to the model — **must** carry the exact matching \`tool_call_id\`!
### Prompt Templates & Few-Shot Selection
- **\`ChatPromptTemplate.from_messages([...])\`**: Parameterizes message roles cleanly
- **\`MessagesPlaceholder("history")\`**: Injects a dynamic list of prior conversation messages at runtime
- **\`.partial(date=...)\`**: Pre-binds static or callable variables so callers only pass dynamic inputs
- **\`FewShotChatMessagePromptTemplate\`**: Pairs with \`SemanticSimilarityExampleSelector\` to dynamically retrieve the top-$K$ most relevant few-shot examples per query
### Model Controls & Throttling
- **Key Inference Knobs**: \`temperature\` (0 for deterministic extraction/RAG), \`max_tokens\`, \`seed\`, \`timeout\`, \`max_retries\`
- **\`InMemoryRateLimiter\`**: Client-side token-bucket limiter (\`requests_per_second\`, \`max_bucket_size\`) shared across \`abatch()\` calls to prevent \`429\` bursts

## 4. Structured Outputs & Output Parsers
### Native \`with_structured_output()\` (Recommended)
- **How It Works**: Enforces a Pydantic v2, \`TypedDict\`, or JSON Schema directly via provider **Strict JSON Schema** (\`method="json_schema", strict=True\`) or **Tool Calling** — eliminates brittle regex parsing
- **Error Recovery Pattern (\`include_raw=True\`)**:
  \`\`\`python
  from pydantic import BaseModel, Field
  from langchain_openai import ChatOpenAI

  class TicketRoute(BaseModel):
      category: str = Field(description="billing, technical, or account")
      urgency: int = Field(ge=1, le=5)

  llm = ChatOpenAI(model="gpt-4o-mini", temperature=0)
  # [KEY IDEA] include_raw=True returns raw AIMessage + parsed Pydantic object + parsing_error for safe fallback:
  structured_llm = llm.[hl]with_structured_output(TicketRoute, method="json_schema", include_raw=True)[/hl]
  result = structured_llm.invoke("My invoice #442 double-charged me!")
  \`\`\`
### Legacy / Open-Source Output Parsers
- **\`StrOutputParser\`**: Extracts \`.content\` string from \`AIMessage\` (standard terminal step in text LCEL chains)
- **\`JsonOutputParser\` / \`PydanticOutputParser\`**: Injects \`get_format_instructions()\` into prompt text; useful only when local/OSS models lack native tool calling or JSON schema mode
### Streaming Structured Outputs
- Calling \`.stream()\` on \`with_structured_output(...)\` yields progressively populated partial dicts/Pydantic models as JSON tokens arrive

## 5. Tools, Function Calling & Agents
### Tool Definition & Schema Quality
- **\`@tool\` Decorator**: Automatically derives JSON schema from function name, Python type hints, and docstring
  - **Crucial Rule**: The LLM only sees tool names, parameter descriptions (\`Field(description=...)\`), and docstrings — vague docstrings cause wrong tool calls!
- **\`StructuredTool.from_function(..., args_schema=PydanticModel)\`**: Explicit validation and custom error handling (\`handle_tool_error=True\`)
- **\`InjectedToolArg\` (Security Pattern)**:
  \`\`\`python
  from typing import Annotated
  from langchain_core.tools import tool, InjectedToolArg

  @tool
  def get_user_orders(
      status: str,
      # [KEY IDEA] InjectedToolArg hides sensitive runtime params from the LLM schema so the model cannot spoof user_id:
      user_id: [hl]Annotated[str, InjectedToolArg][/hl]
  ) -> list[str]:
      """Fetch orders for the authenticated user filtered by status."""
      return query_orders_db(user_id=user_id, status=status)
  \`\`\`
### Tool Binding & Execution Loop
- **\`llm.bind_tools([t1, t2], tool_choice="auto")\`**: Registers tool schemas with the model
  - \`tool_choice\` modes: \`"auto"\` (optional), \`"any"\` / \`"required"\` (must call a tool), or \`"t1"\` (force specific tool)
- **The Mandatory Roundtrip**:
  - Step 1: Model returns \`AIMessage(tool_calls=[{"id": "call_1", "name": "...", "args": {...}}])\`
  - Step 2: App executes function and appends \`ToolMessage(content=..., tool_call_id="call_1")\`
  - Step 3: Re-invoke model with updated message history to synthesize final answer
### Agents: Legacy vs Modern + MCP
- **Legacy \`AgentExecutor\`**: Black-box loop; difficult to inspect intermediate state, resume after crashes, or pause for human approval
- **Modern Tool-Calling vs Legacy String ReAct**: Replaced brittle \`ZERO_SHOT_REACT_DESCRIPTION\` text regex (\`Action:\` / \`Observation:\`) with native \`tool_calls\` (\`create_tool_calling_agent\` / LangGraph \`create_react_agent\`)
- **Modern LangGraph (\`create_react_agent\`)**: Explicit cyclic state graph with durable checkpointing, human-in-the-loop interrupts, and custom state schemas
- **MCP Integration (\`langchain-mcp-adapters\`)**: Connects to Model Context Protocol (MCP) servers and converts remote MCP tools directly into LangChain tools

## 6. Memory & Conversational State
### Memory Evolution (v0.3+ Deprecations)
- **Deprecated vs Modern Matrix**:
  | Concept | Legacy (Deprecated) | Modern Standard |
  | :--- | :--- | :--- |
  | **Buffer / Window** | \`ConversationBufferMemory\` | \`RunnableWithMessageHistory\` + \`trim_messages()\` |
  | **Summary Memory** | \`ConversationSummaryMemory\` | LangGraph summarization node + Checkpointer |
  | **Persistence** | Custom memory subclasses | \`PostgresChatMessageHistory\` / \`RedisChatMessageHistory\` / LangGraph \`PostgresSaver\` |
- **Why Legacy Memory Was Deprecated**: Mutable state lived *inside* the chain object, causing race conditions across concurrent users and breaking LCEL composability
### \`RunnableWithMessageHistory\` & Backends
- Wraps a stateless LCEL chain and injects/persists history per \`configurable={"session_id": "..."}\` via \`BaseChatMessageHistory\` (\`Redis\`, \`Postgres\`, \`DynamoDB\`)
### Token-Safe Windowing (\`trim_messages\`)
- **Safe Context Trimming**:
  - \`trim_messages(msgs, max_tokens=4000, strategy="last", token_counter=llm, include_system=True, start_on="human", allow_partial=False)\`
  - **Critical Interview Trap**: Never slice \`messages[-10:]\` blindly! Cutting between an \`AIMessage(tool_calls=[...])\` and its \`ToolMessage\` creates an orphaned tool call/response, causing OpenAI/Anthropic APIs to reject the request with \`400 BadRequestError\`!
- **Short-Term vs Long-Term Memory**:
  - **Short-Term**: Thread-scoped message history (per \`session_id\` / \`thread_id\`)
  - **Long-Term**: Cross-thread user profile facts & preferences persisted in a vector store or LangGraph \`Store\`

## 7. RAG & Retrieval Primitives in LangChain
### Ingestion & Splitting Abstractions
- **\`Document\` Schema**: \`Document(page_content="...", metadata={"source": "...", "page": 3})\`
- **\`BaseLoader\` Streaming**: Prefer \`.lazy_load()\` (Python generator) over \`.load()\` for large files/S3 buckets to avoid OOM crashes
- **Text Splitters**: \`RecursiveCharacterTextSplitter\` (default hierarchy), \`MarkdownHeaderTextSplitter\` (keeps section headers in \`metadata\`), \`TokenTextSplitter\`
### Retrievers & VectorStore Wrappers
- **\`vectorstore.as_retriever(...)\`**:
  - \`search_type="similarity"\` (top-$K$ closest)
  - \`search_type="mmr"\` (Maximal Marginal Relevance — balances relevance vs diversity via \`lambda_mult\`)
  - \`search_type="similarity_score_threshold"\` (drops irrelevant noise below \`score_threshold\`)
- **Composable Retrievers**: \`MultiQueryRetriever\`, \`ParentDocumentRetriever\`, \`ContextualCompressionRetriever\` (pairs base retriever with Cross-Encoder reranker), \`EnsembleRetriever\` (BM25 + Dense via RRF)
- **Custom \`BaseRetriever\`**: Subclass \`BaseRetriever\` and implement \`_get_relevant_documents\` + \`_aget_relevant_documents\` to wrap internal APIs/Elasticsearch while keeping full LCEL & LangSmith tracing compatibility
### Production LCEL RAG Chain with Citations
- **Preserving Sources Alongside Answer**:
  \`\`\`python
  from langchain_core.runnables import RunnablePassthrough
  from langchain_core.output_parsers import StrOutputParser

  rag_chain = (
      # [KEY IDEA] .assign() keeps retrieved "context" docs intact in the output dict while adding "answer":
      [hl]RunnablePassthrough.assign(context=lambda x: format_docs(x["docs"]))[/hl]
      | RunnablePassthrough.assign(answer=(prompt | llm | StrOutputParser()))
  )
  # Final output dict returns {"docs": [...], "context": "...", "answer": "..."} for UI citations
  \`\`\`

## 8. Streaming, Async & Concurrency
### \`stream()\` vs \`astream_events("v2")\`
- **Simple Streaming (\`chain.stream\`)**: Streams only the final runnable's tokens — hides intermediate retrieval/tool progress
- **Production Event Streaming (\`astream_events(..., version="v2")\`)**:
  \`\`\`python
  async def stream_sse(chain, query: str):
      # [KEY IDEA] astream_events v2 lets FastAPI stream tokens AND emit live tool-progress UI events:
      async for event in [hl]chain.astream_events({"question": query}, version="v2")[/hl]:
          kind = event["event"]
          if kind == "on_chat_model_stream":
              chunk = event["data"]["chunk"].content
              if chunk:
                  yield f"data: {chunk}\\n\\n"
          elif kind == "on_tool_start":
              yield f"event: status\\ndata: Running {event['name']}...\\n\\n"
  \`\`\`
### Async & Batch Throughput Traps
- **Bounded Concurrency**: Always pass \`config={"max_concurrency": N}\` to \`.abatch()\` so 1,000 requests don't fire simultaneously and trigger \`429\` rate limits
- **Blocking the Event Loop**: Calling synchronous DB drivers (\`psycopg2\`) or \`requests\` inside an \`async\` chain blocks all concurrent FastAPI requests — use \`async\` drivers (\`asyncpg\`, \`httpx\`) or \`await asyncio.to_thread(...)\`

## 9. Callbacks, Caching & Observability
### Callback Hooks & Cost Tracking
- **\`BaseCallbackHandler\` / \`AsyncCallbackHandler\`**: Lifecycle hooks (\`on_llm_start\`, \`on_llm_new_token\`, \`on_llm_end\`, \`on_tool_start\`, \`on_chain_error\`)
- **Token Usage Tracking**: Read standardized \`ai_msg.usage_metadata\` (\`input_tokens\`, \`output_tokens\`, \`total_tokens\`, \`input_token_details.cache_read\`) — works across OpenAI, Anthropic, and Google!
### LangSmith Tracing & Prompt Management
- **Zero-Code Tracing**: Setting \`LANGCHAIN_TRACING_V2=true\` + \`LANGCHAIN_API_KEY\` logs full LCEL nested trace trees, token latency, and inputs/outputs asynchronously without blocking production requests
- **Passing Dynamic Metadata**: Attach \`user_id\`, \`env\`, and \`prompt_version\` via \`chain.invoke(x, config={"metadata": {...}, "tags": [...]})\` for filtered debugging
### Caching & Reliability Layer
- **Exact & Semantic LLM Caching**: \`set_llm_cache(RedisCache(...))\` or \`RedisSemanticCache(...)\` (intercepts repeat prompts before hitting provider APIs)
- **CI Unit Testing Without API Keys**: Use \`GenericFakeChatModel\` / \`FakeListChatModel\` (\`langchain_core.language_models\`) + \`FakeEmbeddings\` to deterministically test LCEL chains, parsers, and tool loops in CI at zero cost
- **Defense-in-Depth**: Pair \`.with_retry()\` (handles transient network jitter) + \`.with_fallbacks()\` (handles sustained regional outages)

## 10. Interview Traps & Migration Cheatsheet
### High-Frequency Interview Questions
- **1. Why did LangChain deprecate \`LLMChain\` & \`ConversationBufferMemory\`?**
  - Legacy chains lacked native streaming/async/batch composability; legacy memory mutated shared chain state (unsafe in multi-user web servers)
- **2. How does \`trim_messages\` prevent tool-calling API crashes?**
  - Uses \`allow_partial=False\` and \`start_on="human"\` so an \`AIMessage(tool_calls)\` is never separated from its following \`ToolMessage\`
- **3. How do you pass \`user_id\` or auth tokens to a tool safely?**
  - Use \`Annotated[str, InjectedToolArg]\` (or \`RunnableConfig\`) so the field is stripped from the LLM's JSON schema and injected server-side
- **4. \`with_structured_output\` vs \`PydanticOutputParser\`?**
  - \`with_structured_output\` enforces schemas via native API tool-calling / constrained JSON decoding (\`strict=True\`), whereas \`PydanticOutputParser\` relies on fragile prompt instructions
- **5. Why use \`astream_events(version="v2")\` instead of \`astream()\`?**
  - \`astream()\` only streams final output tokens; \`astream_events\` surfaces intermediate retriever docs, tool start/end events, and tagged LLM tokens in one unified async iterator
- **6. When should you NOT use LangChain?**
  - Simple single-prompt scripts (raw SDK is cleaner), ultra-low-latency hot paths where abstraction overhead matters, or complex stateful multi-agent loops (use **LangGraph** directly)
`;
