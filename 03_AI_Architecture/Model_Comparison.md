# AI Model Selection & Comparison

*Evaluated against current frontier and mid-tier API models as of December 2026.*

---

## 1. Candidate Model Evaluation Matrix

| Criterion | **Anthropic Claude Sonnet 5.5** *(Selected Primary)* | **OpenAI GPT-6.2 Sol / GPT-6.3 Astra** | **Google Gemini 4 Neon / Argon** |
| :--- | :--- | :--- | :--- |
| **Code-Generation Quality** | **Excellent** — Consistently produces clean, idiomatic, modular Python with strong edge-case adherence (backoff, typing, docstrings). | **Very Strong** — GPT-6.3 Astra excels on complex reasoning, though higher cost/latency; GPT-6.2 Sol is strong for everyday agents. | **Very Strong** — Gemini 4 Neon performs strongly on long-context multi-file synthesis; thinking tokens add output billing volume. |
| **API Docs Understanding** | **Excellent** — High fidelity extracting auth rules, headers (`Retry-After` vs. `X-RateLimit-Reset`), and refraining from inventing undocumented endpoints. | **Very Strong** — Accurate schema extraction; occasional over-eagerness to fill unverified fields unless constrained. | **Very Strong** — 1M+ unified context handles massive raw OpenAPI JSON specs in a single pass. |
| **Structured Output Reliability** | **High** — Reliable JSON schema & tool-use adherence when paired with strict Pydantic validation. | **High** — Native `response_format: json_object` / Structured Outputs guarantees valid JSON syntax. | **High** — Supports structured JSON outputs cleanly via `google-genai` SDK. |
| **Tool-Calling Capabilities** | **Best-in-Class** — Deterministic multi-step tool invocation and graceful handling of tool error feedback in repair loops. | **Very Strong** — Mature parallel tool calling. | **Strong** — Reliable function calling across LangChain/LangGraph adapters. |
| **Context Window** | **1,000,000 tokens** (up to 128K output) — Easily ingests full multi-hundred-page SaaS API references. | **1,050,000 tokens** (long-context tier triggers above 272K input tokens). | **1,048,576 tokens** (1M unified context with long-decode). |
| **Latency** | **Fast** — Sonnet 5.5 delivers ~30% faster throughput than prior Sonnet generations, ideal for interactive UI steps. | **Fast (Sol) / Slower (Astra)** — Flagship reasoning increases interactive wait time. | **Medium-Fast** — Reasoning/thinking steps increase time-to-first-token on Neon. |
| **Standard API Pricing** | **$2.00 / 1M input**, **$10.00 / 1M output** ($0.10/M cached reads). | **Sol:** $2.00 in / $10.00 out; **Astra:** $8.00 in / $40.00 out. | **Neon/Argon:** $3.00 in / $15.00 out ($0.15/M cached). |
| **Ease of Integration** | Native `anthropic` Python SDK + first-class LangGraph support. | Native `openai` SDK + `langchain-openai`. | Native `google-genai` SDK + `langchain-google-genai`. |

---

## 2. Final Selection & Rationale

**Primary Proposed Model: Anthropic `Claude Sonnet 5.5`**

1. **Best Balance of Code Precision, Speed & Economics:** At `$2/$10` per million tokens with a `1M` token context window, Claude Sonnet 5.5 delivers top-tier Python module generation quality at 4× lower cost than GPT-6.3 Astra and lower output rates than Gemini 4 Neon.
2. **Lower Hallucination Propensity on Negative Constraints:** Critical for B2B API integrations—e.g., respecting *"do not invent a dedicated Calendly usage analytics endpoint"* and *"honor Retry-After before X-RateLimit-Reset."*
3. **Interactive UX Latency:** Customers waiting on Screen 3 (*AI Documentation Analysis*) and Screen 4 (*Generated Modules*) experience crisp responsiveness without flagship reasoning stalls.

---

## 3. Model-Agnostic Architecture & Zero-Trust Verification

The backend **never couples business logic to a single LLM vendor**:
- `app/ai/llm_provider.py` defines `BaseLLMClient` with concrete adapters for `AnthropicSonnetClient`, `OpenAIGPTClient`, `GoogleGeminiClient`, and `DeterministicFallbackLLM`.
- Switching models requires only changing `LLM_PROVIDER` (`anthropic` | `openai` | `gemini` | `mock`) in `.env`.
- **Never Assume the LLM Is Right:** Every generated output passes through deterministic `Python AST` syntax/security checks, `Ruff` linting, and isolated `pytest` sandbox verification before a human reviewer ever sees the *Deploy* button.
