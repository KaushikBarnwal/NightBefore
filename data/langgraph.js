// Auto-generated from subjects/langgraph-prep.md - 100% Offline Zero-CORS safe
window.SYNAPSE_DATA = window.SYNAPSE_DATA || {};
window.SYNAPSE_DATA['langgraph'] = `---
markmap:
  colorFreezeLevel: 2
  initialExpandLevel: 2
  maxWidth: 360
---

# 🕸️ LangGraph & Stateful Agent Systems

## 1. Execution Model & Why LangGraph Exists
### DAGs (LCEL) vs Cyclic State Machines
- **Why LCEL Hits a Ceiling for Agents**: Real-world agents require **cycles** (retry after tool errors, reflect & revise), **durable pauses** (Human-in-the-Loop approvals), and **crash-safe state persistence**
- **Pregel / BSP (Bulk Synchronous Parallel) Engine**
  - **Super-Steps**: Active nodes execute in parallel within a super-step $\\rightarrow$ emit updates to **State Channels** $\\rightarrow$ barrier sync merges all updates via **Reducers** before activating the next super-step
  - Eliminates race conditions when parallel branches write to shared state simultaneously
### Agent Framework Selection Matrix
- **Comparison Matrix** *(Interview Trade-off Table)*:
  | Framework | Best Use Case | Strengths | When to Avoid |
  | :--- | :--- | :--- | :--- |
  | **LangGraph** | Stateful cyclic agents, HITL, multi-agent | Deterministic control, checkpoints, time travel | Simple single-pass \`prompt \\| llm\` chains |
  | **LangChain (LCEL)** | Linear/parallel DAGs & basic RAG | Fast composition, native streaming/fallbacks | Multi-step loops needing state persistence |
  | **CrewAI / AutoGen** | Rapid role-based agent prototyping | High-level role/task abstractions out of the box | Fine-grained production routing & state control |
  | **Raw Python \`while\` Loop** | Tiny single-purpose tool scripts | Zero dependencies, full manual clarity | Long-running pauses, resuming, audit trails |

## 2. State Schema, Channels & Reducers
### Defining State & Visibility Boundaries
- **Schema Types**:
  - \`TypedDict\`: Fastest, zero runtime validation overhead (recommended default)
  - Pydantic \`BaseModel\`: Validates types at node boundaries (helpful for strict input/output contracts)
- **Input / Output / Private Schemas**:
  - \`StateGraph(OverallState, input=InputState, output=OutputState)\`
  - Keeps internal scratchpads, intermediate grader scores, and retry counters hidden from external API callers
### Reducers (\`Annotated[Type, reducer_fn]\`)
- **Default Channel (No Reducer)**: Overwrites key with latest node's return value
  - **Concurrency Trap**: Throws \`InvalidUpdateError\` if two parallel nodes write to a non-reducer key in the same super-step!
- **Append Reducer (\`operator.add\`)**: Concatenates lists/values across sequential or parallel fan-out branches
- **\`add_messages\` Reducer** (and \`MessagesState\` shorthand):
  - Appends new messages **and** updates an existing message **in-place** if its \`.id\` matches
  - Supports deleting specific messages cleanly via \`RemoveMessage(id=...)\`
- **Partial Updates & Immutability Rule**: Nodes must return *only* changed keys (e.g., \`{"retries": state["retries"] + 1}\`), **never** mutate \`state["items"].append(...)\` in place!
- **StateGraph + \`add_messages\` + \`RemainingSteps\` Pattern**:
  \`\`\`python
  from typing import Annotated, TypedDict
  from langgraph.graph import StateGraph, START, END
  from langgraph.graph.message import add_messages
  from langgraph.managed import RemainingSteps

  class AgentState(TypedDict):
      # [KEY IDEA] add_messages enables ID-based message upserts & RemoveMessage deletions instead of blind append:
      messages: [hl]Annotated[list, add_messages][/hl]
      remaining_steps: [hl]RemainingSteps[/hl]  # Auto-injected countdown to prevent GraphRecursionError

  def agent_node(state: AgentState):
      if state["remaining_steps"] <= 2:
          return {"messages": [{"role": "assistant", "content": "Wrapping up with best available answer."}]}
      return {"messages": [call_model(state["messages"])]}
  \`\`\`

## 3. Nodes, Edges & Routing (\`Command\` & \`Send\`)
### Nodes & Resilience Policies
- **Nodes**: Sync/Async Python functions \`(state, config)\` returning a partial state update dict
- **Deferred Join Nodes (\`defer=True\`)**: Delays a fan-in aggregator node until *all* upstream parallel branches of uneven depth finish executing
- **Per-Node \`RetryPolicy\`**: \`builder.add_node("api_call", fn, retry=RetryPolicy(max_attempts=3))\` retries transient network/API errors inside a single node without re-running upstream nodes
### Edge Types & Control Flow
- **\`START\` & \`END\`**: Virtual entry and terminal graph sentinels
- **Normal Edges (\`add_edge\`)**: Deterministic \`A\` $\\rightarrow$ \`B\` transitions
- **Conditional Edges (\`add_conditional_edges\`)**: Router function inspects \`state\` and returns target node key(s) — returning a \`list[str]\` fans out in parallel!
### Modern Routing (\`Command\`) & Dynamic Fan-Out (\`Send\`)
- **\`Command(goto=..., update=...)\`**: Combines **state update + next node routing** inside a node's return value (eliminates separate conditional edge functions!)
  - **Visualization Trap**: Annotate return type as \`-> Command[Literal["node_a", "__end__"]]\` so \`draw_mermaid()\` can still statically render outgoing edges!
  - Supports jumping out of a subgraph up to a parent/sibling node via \`graph=Command.PARENT\`
- **Dynamic Map-Reduce (\`Send\` API)**:
  \`\`\`python
  from langgraph.types import Send

  def map_sections(state: dict):
      # [KEY IDEA] Send() dynamically spawns N parallel worker nodes at runtime, each with isolated input:
      return [
          [hl]Send("summarize_section", {"section": sec})[/hl]
          for sec in state["sections"]
      ]

  # Reducer Annotated[list[str], operator.add] in state merges all worker summaries automatically!
  builder.add_conditional_edges("split_doc", map_sections, ["summarize_section"])
  \`\`\`

## 4. Checkpointing, Persistence & Memory
### Checkpointers (\`BaseCheckpointSaver\`)
- **How Checkpointing Works**: Saves an immutable snapshot of full graph state + pending edges after **every super-step**
- **4 Capabilities Unlocked**: Fault-tolerant crash recovery, multi-turn thread memory, Human-in-the-Loop (HITL) pauses, and Time Travel debugging
- **Backend Selection**:
  - \`MemorySaver\`: In-process RAM dict — **dev/testing only** (loses data on restart & breaks across multi-worker FastAPI!)
  - \`SqliteSaver\`: Single-node local disk persistence
  - \`PostgresSaver\` / \`AsyncPostgresSaver\`: Production distributed persistence (must use \`AsyncPostgresSaver\` with \`ainvoke\`/\`astream\` in FastAPI!)
- **Serialization Trap (\`serde\`)**: Everything in \`State\` must be serializable (\`JsonPlusSerializer\`) — never store live DB connections/clients in \`State\`; inject them via \`config["configurable"]\`!
- **Addressing Snapshots**: \`config = {"configurable": {"thread_id": "conv_42", "checkpoint_id": "..."}}\`
### Short-Term vs Long-Term Memory (\`BaseStore\`)
- **Checkpointer (Short-Term)**: Scoped to a single \`thread_id\` (tracks one conversation/workflow)
- **\`BaseStore\` (Long-Term Cross-Thread)**: \`InMemoryStore\` / \`PostgresStore\` keyed by hierarchical namespaces \`("users", user_id, "prefs")\` — shares user facts across all threads and supports **semantic vector search**!

## 5. Human-in-the-Loop (HITL) & Time Travel
### Static Breakpoints vs Dynamic \`interrupt()\`
- **Static Breakpoints**: \`compile(checkpointer=cp, interrupt_before=["execute_sql"])\` — always pauses before named nodes
- **Dynamic \`interrupt(payload)\` + \`Command(resume=...)\`** *(Modern Pattern)*:
  \`\`\`python
  from langgraph.types import interrupt, Command

  def payment_approval_node(state: dict):
      # [KEY IDEA] Place interrupt() BEFORE side effects; resuming re-executes this node from the top!
      decision = [hl]interrupt({"action": "charge_card", "amount": state["amount"]})[/hl]
      if decision != "approve":
          return {"status": "cancelled"}
      charge_stripe(state["amount"])  # Side effect runs ONLY after approval resumes
      return {"status": "paid"}

  # Resume later via: graph.invoke(Command(resume="approve"), config)
  \`\`\`
- **Critical Re-Execution Gotcha**: When resuming \`interrupt()\`, LangGraph re-runs the interrupted node **from line 1** — any DB write or email placed *before* \`interrupt()\` will execute twice! Always keep side effects *after* \`interrupt()\`, in a downstream node, or wrapped in a \`@task\` (Functional API \`@entrypoint\` / \`@task\` caches task results across resumes).
### Time Travel & State Forking
- **\`graph.get_state(config)\`**: Inspects current state values and \`.next\` pending nodes
- **\`graph.get_state_history(config)\`**: Walks backwards through every historical super-step \`checkpoint_id\`
- **\`graph.update_state(config, values, as_node=...)\`**: Edits past state (or fixes a bad tool output) and forks execution forward into a new timeline without losing history

## 6. ReAct Agents, \`ToolNode\` & Loop Safety
### Anatomy of Prebuilt ReAct (\`create_react_agent\`)
- **Core Cycle**: \`agent\` node (\`llm.bind_tools\`) $\\rightarrow$ \`tools_condition\` (\`tool_calls\` present? $\\rightarrow$ \`tools\`, else \`END\`) $\\rightarrow$ \`ToolNode\` $\\rightarrow$ back to \`agent\`
- **Resilient Tool Error Handling (\`ToolNode\`)**:
  - \`ToolNode(tools, handle_tool_errors=True)\` catches tool exceptions and feeds the error string back as a \`ToolMessage\`
  - Allows the LLM to **self-correct** malformed SQL/JSON args on the next super-step instead of crashing the graph!
### Preventing Runaway Loops
- **\`recursion_limit\` Fuse**: \`config={"recursion_limit": 20}\` (default \`25\` super-steps) raises \`GraphRecursionError\` to cap cost/runaway cycles
- **Graceful Wrap-Up (\`RemainingSteps\`)**: Inject \`RemainingSteps\` into state so the node detects \`remaining_steps <= 2\` and forces a clean final answer before hitting \`GraphRecursionError\`

## 7. Multi-Agent Architectures & Subgraphs
### Coordination Topologies
- **Supervisor Pattern**: Central supervisor LLM delegates subtasks to specialized worker nodes (Researcher, Coder, QA) and synthesizes final output
- **Hierarchical Teams**: Nested subgraphs where each sub-team has a local supervisor reporting to a top-level meta-supervisor
- **Network / Swarm Handoffs**: Peer agents transfer control directly using \`Command\` — eliminates central supervisor hop latency!
  \`\`\`python
  from typing import Literal
  from langgraph.types import Command

  def triage_agent(state: dict) -> Command[Literal["billing_agent", "__end__"]]:
      # [KEY IDEA] Peer handoffs transfer state + control directly via Command(goto=...) without a central supervisor:
      if needs_refund(state):
          return [hl]Command(goto="billing_agent", update={"active_agent": "billing_agent"})[/hl]
      return Command(goto="__end__")
  \`\`\`
### Subgraphs & State Isolation
- **Shared Schema Subgraph**: Add a compiled subgraph directly via \`parent.add_node("sub", compiled_sub)\` when keys match
- **Private Schema Subgraph**: Call \`compiled_sub.invoke(mapped_input)\` inside a wrapper node to keep internal worker scratchpads isolated from parent state

## 8. Production Agentic Design Patterns
### Reflection, Planning & Agentic RAG
- **Reflection / Self-Critique Loop**: \`Generator\` $\\rightarrow$ \`Evaluator / Unit Tests\` $\\rightarrow$ conditional edge loops back with critique until \`tests_pass\` or \`iterations >= max_iters\`
- **Plan-and-Execute**: Strong \`Planner\` generates an explicit task list $\\rightarrow$ fast/cheap \`Executor\` runs each step $\\rightarrow$ \`Replanner\` updates remaining steps (cuts cost & latency vs pure ReAct on 10+ step tasks)
- **Corrective / Self-RAG Graph**: \`Retrieve\` $\\rightarrow$ \`Grade Docs\` $\\rightarrow$ (\`Relevant\` $\\rightarrow$ \`Generate\` | \`Irrelevant\` $\\rightarrow$ \`Rewrite Query / Web Search\`) $\\rightarrow$ \`Hallucination Check\`

## 9. Streaming, Server & Observability
### Streaming Modes (\`stream_mode=...\`)
- **Streaming Modes Comparison** *(Interview Matrix)*:
  | Mode | Emits | Best Use Case |
  | :--- | :--- | :--- |
  | **\`"values"\`** | Full state snapshot per step | Debugging & full-state UI mirrors |
  | **\`"updates"\`** | Only \`{node: delta}\` per step | Step progress indicators (lowest bandwidth) |
  | **\`"messages"\`** | \`(AIMessageChunk, metadata)\` tokens | Real-time ChatGPT-style token streaming |
  | **\`"custom"\`** | Arbitrary payloads via \`get_stream_writer()\` | Custom \`"Searching 42 docs..."\` status pills |
- **Token Filtering Trap (\`"messages"\` mode)**: Internal grader/router LLM calls also emit tokens! Always filter by \`metadata["langgraph_node"] == "responder"\` (or tags) so internal JSON/grades don't leak to users.
- **\`subgraphs=True\`**: Bubbles streaming events up from nested multi-agent subgraphs
### LangGraph Server & Double-Texting
- **What is Double-Texting?**: A user sends message #2 on the same \`thread_id\` while message #1's run is still executing
- **4 Double-Texting Strategies** *(Production Trade-off Table)*:
  | Strategy | Behavior | Best For |
  | :--- | :--- | :--- |
  | **\`reject\`** | Rejects 2nd request with \`409 Conflict\` | Strict financial/transactional workflows |
  | **\`enqueue\`** | Queues 2nd message until 1st finishes | Sequential chat turns preserving order |
  | **\`interrupt\`** | Saves 1st run checkpoint & starts 2nd | Allowing users to redirect slow agents |
  | **\`rollback\`** | Cancels & deletes 1st run, restarts with 2nd | User correcting a typo immediately |
- **LangSmith Integration**: Automatically visualizes graph execution paths, super-step timings, per-node token usage, and \`thread_id\` traces

## 10. Interview Traps & Debugging Playbook
### High-Frequency Interview Questions
- **1. How does \`add_messages\` differ from \`operator.add\`?**
  - \`add_messages\` performs ID-based upsert (overwriting messages with matching IDs) and handles \`RemoveMessage(id=...)\` deletions, whereas \`operator.add\` only blindly appends
- **2. Why did parallel branches throw \`InvalidUpdateError\`?**
  - Two nodes executed in the same super-step returned updates for a state key that lacked an \`Annotated[..., reducer]\` merge function
- **3. What happens to code BEFORE \`interrupt()\` on resume?**
  - The node restarts from line 1 upon \`Command(resume=...)\` — any side effects placed before \`interrupt()\` will run twice!
- **4. How do you stop infinite agent loops gracefully?**
  - Combine \`config={"recursion_limit": N}\` (safety fuse) with \`RemainingSteps\` in state so the agent wraps up cleanly before hitting \`GraphRecursionError\`
- **5. Checkpointer vs \`BaseStore\`?**
  - Checkpointer = short-term thread-scoped state (\`thread_id\`); \`BaseStore\` = long-term cross-thread namespace memory (\`("users", user_id)\`) with semantic search
- **6. Why does \`MemorySaver\` fail in production FastAPI?**
  - State lives in single-process Python RAM; multiple Uvicorn/Gunicorn workers or container restarts lose/split threads — use \`AsyncPostgresSaver\`
- **7. How do you prevent internal grader/router tokens from streaming to the user?**
  - Filter \`stream_mode="messages"\` events using \`metadata["langgraph_node"]\` or \`tags\`
- **8. How do you handle concurrent user messages on the same thread?**
  - Choose an explicit double-texting policy (\`reject\`, \`enqueue\`, \`interrupt\`, or \`rollback\`) instead of risking corrupted interleaved checkpoints
`;
