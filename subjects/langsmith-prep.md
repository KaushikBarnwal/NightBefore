---
markmap:
  colorFreezeLevel: 2
  initialExpandLevel: 2
  maxWidth: 360
---

# 📈 LangSmith & LLMOps Observability

## 1. Why LLMOps Differs from Classical APM
### Classical APM vs LLM Observability Matrix
- **Exact Comparison Table**:
  | Dimension | Classical APM (Datadog / Sentry) | LLMOps (LangSmith) |
  | :--- | :--- | :--- |
  | **Failure Mode** | HTTP 500s, exceptions, crashes | **Silent semantic failures** (hallucination, wrong tool, stale RAG) |
  | **Determinism** | Deterministic input $\rightarrow$ output | **Stochastic** (sampling, model updates, prompt drift) |
  | **Primary Cost** | CPU / RAM / DB IOPS | **Prompt + completion tokens** (input vs cached vs output!) |
  | **Key Latency** | Server response p95 / p99 | **TTFT** (Time to First Token) + **TPOT** (Time Per Output Token) |
### The LLMOps Data Flywheel
- **Continuous Improvement Loop**: Trace Prod Traffic $\rightarrow$ Filter Failures / Negative Feedback $\rightarrow$ **Promote to Golden Dataset** $\rightarrow$ Run Offline Evals $\rightarrow$ Ship Prompt / Model / RAG Change $\rightarrow$ Online Monitor!
- **Core Cost & Latency Metrics**: Track **TTFT**, **TPOT**, end-to-end p50/p95/p99, tokens/request, **prompt cache hit rate**, **cost per 1k requests**, and tool error rate per `model_version`

## 2. LangSmith Data Model & Trace Tree Internals
### Exact Hierarchy & Run Types
- **Hierarchy**: **Workspace** $\rightarrow$ **Project** $\rightarrow$ **Trace (root request)** $\rightarrow$ **Run (child span)** + **Thread** (group multi-turn chat via `metadata={"thread_id": sid}` / `session_id`!)
- **`run_type` Matrix**:
  | `run_type` | Captures | Example Node |
  | :--- | :--- | :--- |
  | **`chain`** | Orchestration inputs/outputs | LCEL pipe / LangGraph node |
  | **`llm`** | Prompt, completion, tokens, TTFT, cost | ChatOpenAI / Claude call |
  | **`retriever`** | Query $\rightarrow$ ranked docs & scores | Hybrid BM25 + vector search |
  | **`tool`** | Tool name, JSON args, result/error | SQL lookup / web search |
  | **`embedding`** | Input text, vector dim, batch size | Embedding API call |
### Correlation, Ordering & Filtering Fields
- **Tree Correlation**: `trace_id` (whole request), `parent_run_id` (caller span), **`dotted_order`** (deterministic execution & start-time ordering across distributed spans!)
- **High-Value Metadata**: Always attach `tags` & `metadata` (`env`, `model_version`, `git_sha`, `prompt_commit`, `tenant_id`, `experiment`) for instant slice-and-dice debugging!

## 3. Instrumentation, `@traceable` & Zero-Lag Ingestion
### Env Config & Framework-Free Tracing
- **Required Env Vars**: `LANGSMITH_TRACING=true`, `LANGSMITH_API_KEY`, `LANGSMITH_PROJECT` *(legacy alias: `LANGCHAIN_TRACING_V2=true`)*
- **3 Instrumentation Paths**: (1) **Auto-tracing** for LangChain / LangGraph; (2) **`wrap_openai()` / `wrap_anthropic()`** from `langsmith.wrappers` (zero LangChain dependency!); (3) **`@traceable`** decorator for any custom Python/JS function
### Custom Tracing & Serverless Flush Trap *(Top Prod Bug!)*
- **Canonical `@traceable` Pattern**:
  ```python
  from langsmith import get_client, traceable
  from langsmith.run_helpers import get_current_run_tree

  @traceable(run_type="retriever", name="hybrid_search")
  def retrieve_docs(query: str, top_k: int = 5):
      rt = get_current_run_tree()
      if rt:
          rt.metadata.update({"top_k": top_k, "index_v": "v3"})
      return vector_search(query, top_k)

  # [KEY IDEA] Traces batch asynchronously in a background thread — serverless exits DROP traces unless flushed!
  [hl]get_client().flush()[/hl]  # (Flushes shared global queue; or wait_for_all_tracers() for LangChain callbacks!)
  ```
- **Thread / Executor Context Trap**: Spawning raw Python threads loses the active parent run context — pass `langsmith_extra={"parent": rt}` or copy `contextvars.copy_context()` so child spans stay attached to the same trace tree!
- **Streaming TTFT Trap**: With `stream()` / generators, hook trace logging on chunk emission (not after `"".join(chunks)`!) — buffering breaks **TTFT** and hides mid-stream errors! *(Same concepts apply in JS/TS SDK: `traceable()` / `wrapOpenAI()`.)*

## 4. Datasets, Golden Sets & Data Hygiene
### Dataset Anatomy & Curation Sources
- **Example Schema**: `inputs` (dict), reference `outputs` (optional for reference-free evals), `metadata`, and **`splits`** (`smoke`, `regression`, `adversarial`)
- **4 Ways to Build Golden Sets**:
  - **1. Prod Failure Promotion *(Highest Signal!)***: Turn real bad traces into permanent regression tests
  - **2. Manual SME Authoring**: Curate crisp expected answers for critical flows
  - **3. Synthetic Generation**: Expand edge cases via LLM (always human-review to prevent model-collapse bias!)
  - **4. Adversarial / Safety Suite**: Prompt injections, PII probes, out-of-scope refusals, malformed inputs
### Versioning & Leakage Hygiene
- **Golden Set Discipline**: Stratified sampling across user intents, deduplication, **immutable dataset versions/snapshots** (so eval scores stay apples-to-apples over months!), and **zero leakage** of eval examples into few-shot prompts!

## 5. Evaluation Taxonomy & `evaluate()` Engine
### Offline vs Online Evals Matrix
- **Exact Comparison Table**:
  | Dimension | Offline Evaluation | Online Evaluation |
  | :--- | :--- | :--- |
  | **When It Runs** | **Pre-merge CI/CD** & experiments | **Sampled live prod traffic** |
  | **Ground Truth** | Golden dataset (reference outputs) | **Reference-free** (faithfulness, toxicity, format) |
  | **Goal** | Block regressions before deploy | Catch **drift, latency & silent failures** live |
### Evaluator Hierarchy & Agent Trajectory Evals
- **3 Evaluator Tiers**:
  - **Deterministic / Code**: JSON schema, regex, exact/fuzzy match, latency/cost budget, valid citation IDs — **fast, free, zero variance!**
  - **LLM-as-a-Judge**: Groundedness/faithfulness, answer relevance, completeness, tone, correctness vs reference
  - **Human Annotation Queues**: Ambiguous domain grading + **calibrating LLM judges**!
- **Agent & RAG Eval Levels**: Final-answer check vs **Trajectory Evaluation** (did LangGraph call the *right tools* in the *right order* without loops?) vs **Pairwise Comparison** (A vs B win rate) — for RAG, **separate Retrieval Recall@K from Generation Faithfulness** so you never tune a prompt to fix a bad retriever!
### Running Experiments with `evaluate()`
- **Canonical Eval Pattern**:
  ```python
  from langsmith import evaluate

  def json_valid(outputs: dict) -> dict:
      return {"key": "json_valid", "score": int("answer" in outputs)}

  # [KEY IDEA] evaluate() runs your target over a pinned dataset snapshot and logs comparable experiment rows:
  [hl]results = evaluate([/hl]
      my_rag_app,                         # Callable: inputs dict -> outputs dict
      data="rag-golden-v3",               # Dataset name (or versioned snapshot)
      evaluators=[json_valid, llm_judge], # Deterministic + LLM-as-a-Judge
      experiment_prefix="prompt-v12",
      num_repetitions=3,                  # Measure variance / pass@k on stochastic LLM outputs!
      max_concurrency=8,                  # Control API rate limits!
  )
  ```
  *(Use **`aevaluate()`** for async pipelines; check **variance / statistical significance** before celebrating a 2% score bump!)*

## 6. LLM-as-a-Judge Engineering & Bias Mitigation *(Top L4–L6 Interview Q!)*
### Judge Bias Matrix & Concrete Fixes
- **Exact Mitigation Table**:
  | Judge Bias | Symptom | Mitigation |
  | :--- | :--- | :--- |
  | **Position Bias** | Prefers Option A over B in pairwise | **Swap A/B order & run twice**; keep wins only if consistent! |
  | **Verbosity Bias** | Rewards longer, fluffier answers | Explicit conciseness rubric + length-aware scoring |
  | **Self-Enhancement Bias** | Model favors its own writing style | Use a **different model family** or stronger judge |
  | **Scale Drift (1–10)** | Arbitrary noisy middle scores | Use **binary (`0`/`1`) or narrow `1–3` rubric**! |
### Structured Judge Output & Human Calibration
- **Reasoning-Before-Score Trick**: Force structured output with **`{"reasoning": str, "score": int}`** in that exact field order so the judge commits to evidence *before* predicting the label!
- **Calibration Gate**: Before putting an LLM judge in CI/CD, score a human-labeled validation slice and verify agreement via **Cohen's $\kappa$ (kappa)**, precision/recall, or F1 (re-calibrate whenever you change the judge model or rubric!)

## 7. Prompt Hub, Versioning & CI/CD Regression Gates
### Immutable Prompt Pinning & Experiment Diffs
- **Versioned Prompts**: Fetch via `client.pull_prompt("rag-qa:9c4a1b2e")` — **ALWAYS pin immutable commit hashes in prod**, NEVER floating `:latest` tags (silent prod regressions!); **cache at startup with a local fallback** so Hub downtime never breaks cold starts!
- **Controlled Experimentation**: Change **one axis at a time** (prompt, chunk size, retriever `k`, model, or temperature) against the same dataset snapshot and inspect side-by-side diffs!
### CI/CD Eval Gates & Safe Rollout
- **Pre-Merge Gate**: PR runs `smoke` split in GitHub Actions $\rightarrow$ blocks merge if correctness drops below threshold or cost/p95 breaches SLA!
- **Production Rollout**: **Shadow traffic** (run new prompt async, log only) $\rightarrow$ **Canary (5%)** $\rightarrow$ **A/B Experiment** (comparing user feedback + latency + cost) $\rightarrow$ 100%!

## 8. Production Monitoring, Feedback & Cost Control
### Explicit & Implicit Feedback Signals
- **Logging Feedback**:
  ```python
  from langsmith import Client
  client = Client()

  # [KEY IDEA] Pair explicit thumbs up/down with implicit behavioral signals tied directly to run_id:
  [hl]client.create_feedback([/hl]
      run_id=trace_id,       # Root trace_id OR specific child span run_id for attribution!
      key="user_rating",     # Or "copied_answer", "regenerated", "escalated_to_human"
      score=1,               # 1 = positive, 0 = negative
      comment="Solved my SQL timeout",
  )
  ```
- **Implicit Gold**: Regenerate clicks, copy-code clicks, session abandonment, and human-agent escalation often give **10× more coverage** than rare thumbs-down clicks!
### Sampling, Alerting & Automation Rules
- **Smart Trace Sampling**: At high QPS, don't log 100% blindly — trace **100% of errors / slow runs** + **1–10% stratified sample** of happy paths (`sampling_rate` / conditional filters) to cut ingestion cost!
- **Automation Rules**: Alert Slack/PagerDuty on p95 TTFT spikes, token bloat, or feedback drops; auto-route low-scoring traces into **Annotation Queues** for SME review

## 9. Privacy, PII Redaction, Self-Hosting & Tool Comparison
### Client-Side PII Redaction & Deployment Models
- **Redact *Before* Data Leaves Your Process**:
  ```python
  from langsmith import Client
  from langsmith.anonymizer import create_anonymizer

  # [KEY IDEA] Mask emails/SSNs/API keys CLIENT-SIDE before payloads ever hit LangSmith servers:
  [hl]anonymizer = create_anonymizer([/hl]
      [{"pattern": r"[\w.+-]+@[\w-]+\.[\w.-]+", "replace": "[EMAIL]"}]
  )
  client = Client(anonymizer=anonymizer)  # Or hide_inputs=True / hide_outputs=True for strict PII!
  ```
- **Hosting & Governance**: **SaaS Cloud** vs **Hybrid / BYOC** (data stays in your VPC) vs **Self-Hosted** (Docker/Kubernetes + RBAC + SSO + **retention TTLs** for SOC2/HIPAA/GDPR); supports **OpenTelemetry (OTel)** ingest/export (`LANGSMITH_OTEL_ENABLED=true` / OTLP) with Datadog/Grafana/Jaeger!
### LLMOps Platform Comparison Matrix
- **Exact Trade-offs Table**:
  | Tool | Strengths | Best Fit |
  | :--- | :--- | :--- |
  | **LangSmith** | Deepest LangChain/LangGraph traces, Datasets, Hub, Annotation Queues | Teams on LangChain/LangGraph or turnkey evals |
  | **Langfuse** | **Open-source (MIT)**, easy self-host, prompt mgmt, OTel | Cost-sensitive / strict self-hosting teams |
  | **Arize Phoenix** | **OTel-first**, open-source, embedding/drift visualization | Infra-heavy ML teams with existing OTel stack |
  | **Braintrust** | Fast eval-first workflow, experiment diff UI, scorer DX | Rapid prompt/model iteration teams |

## 10. Top 10 Interview Traps Quick-Check
### Rapid-Fire Recall Sheet
- **1. Serverless Trace Loss**: Traces buffer asynchronously — always call **`get_client().flush()`** or **`wait_for_all_tracers()`** before Lambda/CLI exits!
- **2. Floating `:latest` Prompt Tag**: Mutable tags silently break prod without a deploy — pin **immutable commit hashes**!
- **3. Thread Context Loss**: Raw Python threads break trace trees — pass **`langsmith_extra={"parent": rt}`** or copy `contextvars`!
- **4. `LANGSMITH_TRACING` Setup**: Modern env vars use **`LANGSMITH_*`** (legacy `LANGCHAIN_TRACING_V2` still aliases)
- **5. Offline vs Online Evals**: Offline uses **golden reference outputs** in CI; online uses **reference-free judges** on sampled live traffic!
- **6. Judge Bias Trio**: **Position** (swap A/B), **Verbosity** (concise rubric), **Self-Enhancement** (different judge family)!
- **7. Reasoning-Before-Score**: Generate **`reasoning` field *before* `score`** using binary/`1–3` rubrics; validate with **Cohen's $\kappa$**!
- **8. Agent Eval Trap**: Checking only final output misses loops/wrong tool calls — add **trajectory evaluation**!
- **9. Client-Side PII Redaction**: Mask secrets **before ingestion** via **`Client(anonymizer=...)`** or `hide_inputs`/`hide_outputs`!
- **10. Smart Sampling at Scale**: Log **100% of errors/high-latency runs** + **1–10% happy-path sample** instead of blind 100% tracing!
