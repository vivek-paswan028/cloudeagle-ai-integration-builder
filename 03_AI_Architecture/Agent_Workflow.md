# LangGraph AI Agent Workflow Specification

## 1. Design Philosophy: Purposeful Agents + Deterministic Guardrails

We do **not** spawn arbitrary autonomous agents for simple linear steps. Each LangGraph node owns a distinct, verifiable transformation over a shared typed state (`IntegrationBuilderState`), followed by deterministic validation (`Python AST` + `Ruff`) and conditional repair routing.

Implemented in [graph.py](file:///Users/vivekpaswan/cloudeagle-assignment/CloudEagle-AI-Integration-Builder/05_Prototype/backend/app/agents/graph.py).

---

## 2. Workflow State Machine

```mermaid
flowchart TD
    IN(["USER INPUT\n(Doc URL, App, Data Scope, NL Prompt)"]) --> DA["1. documentation_analyzer\nSSRF Guard + HTML Sanitizer"]
    DA --> AA["2. authentication_analyzer\nPAT vs OAuth 2.1 + TTL & Limits"]
    AA --> ED["3. endpoint_discovery\nMap Verified Endpoints to User Goals"]
    ED --> SE["4. schema_extractor\nSchemas, Cursor Pagination, Rate Limits, Permissions"]
    SE --> IP["5. integration_planner\nModule Plan & Derived Metrics Mapping"]
    IP --> CG["6. code_generator\nModular Python Package Generation"]
    CG --> CV["7. code_validator\nPython AST + Banned-Call Scan + Ruff"]
    CV -->|Validation Failed & retry_count < 2| RC["8. repair_code\nTargeted Module Repair"]
    RC --> CV
    CV -->|Passed or Retry Cap Reached| SBX["Stage 2: Isolated Sandbox Testing\n(User Triggered)"]
    SBX --> HA["Stage 3: Human Security Approval\n(Explicit Admin Sign-Off)"]
    HA --> PROD["Production Deployment & Monitoring"]
```

---

## 3. Node Responsibilities & Shared State

| Node | Input State Consumed | Output State Produced | Deterministic / AI Mechanism |
| :--- | :--- | :--- | :--- |
| **`documentation_analyzer`** | `doc_url`, `app_name` | `doc_fetch_result`, `analysis_steps`, `error` | SSRF IP/host blocklist + `BeautifulSoup` script/hidden-DOM stripping + prompt-injection quarantine. |
| **`authentication_analyzer`** | `doc_fetch_result` | `auth_analysis`, `analysis_steps` | Extracts PAT (`Authorization: Bearer`) and OAuth 2.1 (`7200s` TTL, `8 req/min` token ceiling). |
| **`endpoint_discovery`** | `requested_data`, `natural_language_prompt` | `discovered_endpoints` | Maps verified endpoints (`/users/me`, `/organization_memberships`, `/scheduled_events`, `/event_types`, `/activity_log_entries`). |
| **`schema_extractor`** | `discovered_endpoints` | `schemas`, `usage_metrics_assessment`, `permission_explanations` | Extracts cursor pagination (`count`, `page_token`, `next_page_token`), `500 req/min` rate limits, and explicit Calendly derived-metrics disclosure. |
| **`integration_planner`** | `discovered_endpoints`, `natural_language_prompt` | `integration_plan`, `ai_provider_used` | Uses configured LLM (`Claude Sonnet` primary / fallback) to produce architectural plan. |
| **`code_generator`** | `requested_data`, `auth_method`, `app_name` | `generated_modules` (10 files) | Synthesizes modular package under `generated_integrations/calendly-integration/`. |
| **`code_validator`** | `generated_modules` | `validation_report`, per-module status | Runs `ast.parse`, banned import/call check, hardcoded secret check, and `ruff check`. |
| **`repair_code`** | `validation_report`, `retry_count` | Updated `generated_modules`, `retry_count + 1` | Bounded self-healing loop (max 2 retries) before surfacing failures safely. |

---

## 4. Calendly API v2 Grounding Rules (Anti-Hallucination)

- **Mandatory Anchor Call:** Always discovers `GET /users/me` first because Calendly requires full `user` and `current_organization` resource URIs (e.g., `https://api.calendly.com/organizations/...`) rather than bare UUIDs.
- **No Fabricated Analytics Endpoint:** Explicitly sets `has_dedicated_analytics_endpoint = False` and documents how `usage_metrics.py` derives seat utilization from `/organization_memberships`, `/scheduled_events`, and `/event_types`.
- **Enterprise Plan Graceful Degradation:** `/activity_log_entries` catches `HTTP 403 InsufficientScopeError` cleanly on non-Enterprise plans instead of failing user/event syncs.
