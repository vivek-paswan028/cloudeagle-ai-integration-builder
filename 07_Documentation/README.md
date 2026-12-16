# CloudEagle AI Integration Builder

> **"From API Documentation to Working Integrations — Without Writing Code."**

- **Live Editable Figma Design:** https://www.figma.com/design/kOkj6OM0RExZH4sHvE7eKK
- **GitHub Repository (Working Prototype):** https://github.com/vivek-paswan028/cloudeagle-ai-integration-builder

A production-minded MVP of an AI-powered SaaS Integration Builder designed for CloudEagle.ai. Non-technical IT administrators and SaaS Operations teams can enter a SaaS API documentation URL, describe what data they need in plain English, and let a LangGraph AI pipeline analyze the documentation, generate modular Python connectors, run deterministic AST/Ruff checks, test inside an isolated sandbox, and deploy to production behind a mandatory human security-approval gate.

---

## Key Deliverables & Folder Map

| Folder | Contents |
| :--- | :--- |
| [01_Product_Proposal/](file:///Users/vivekpaswan/cloudeagle-assignment/CloudEagle-AI-Integration-Builder/01_Product_Proposal) | [Product_Overview.md](file:///Users/vivekpaswan/cloudeagle-assignment/CloudEagle-AI-Integration-Builder/01_Product_Proposal/Product_Overview.md), [PRD.md](file:///Users/vivekpaswan/cloudeagle-assignment/CloudEagle-AI-Integration-Builder/01_Product_Proposal/PRD.md), [Product_Strategy.md](file:///Users/vivekpaswan/cloudeagle-assignment/CloudEagle-AI-Integration-Builder/01_Product_Proposal/Product_Strategy.md) (Strategy, 3-Phase Roadmap, North Star & KPIs) |
| [02_UI_UX_Design/](file:///Users/vivekpaswan/cloudeagle-assignment/CloudEagle-AI-Integration-Builder/02_UI_UX_Design) | [Live Figma File](https://www.figma.com/design/kOkj6OM0RExZH4sHvE7eKK), [Design_Specification.md](file:///Users/vivekpaswan/cloudeagle-assignment/CloudEagle-AI-Integration-Builder/02_UI_UX_Design/Design_Specification.md), `Stitch_and_Figma_Export/`, & 8 live 1440×900 `Screenshots/` |
| [03_AI_Architecture/](file:///Users/vivekpaswan/cloudeagle-assignment/CloudEagle-AI-Integration-Builder/03_AI_Architecture) | [Architecture.md](file:///Users/vivekpaswan/cloudeagle-assignment/CloudEagle-AI-Integration-Builder/03_AI_Architecture/Architecture.md), [Agent_Workflow.md](file:///Users/vivekpaswan/cloudeagle-assignment/CloudEagle-AI-Integration-Builder/03_AI_Architecture/Agent_Workflow.md), [Model_Comparison.md](file:///Users/vivekpaswan/cloudeagle-assignment/CloudEagle-AI-Integration-Builder/03_AI_Architecture/Model_Comparison.md) |
| [04_Security/](file:///Users/vivekpaswan/cloudeagle-assignment/CloudEagle-AI-Integration-Builder/04_Security) | [Security_Framework.md](file:///Users/vivekpaswan/cloudeagle-assignment/CloudEagle-AI-Integration-Builder/04_Security/Security_Framework.md), [Sandbox_Architecture.md](file:///Users/vivekpaswan/cloudeagle-assignment/CloudEagle-AI-Integration-Builder/04_Security/Sandbox_Architecture.md) |
| [05_Prototype/](file:///Users/vivekpaswan/cloudeagle-assignment/CloudEagle-AI-Integration-Builder/05_Prototype) | Full-stack Next.js + FastAPI + LangGraph MVP, `generated_integrations/calendly-integration/`, `tests/`, `Dockerfile`, `docker-compose.yml` |
| [06_Presentation/](file:///Users/vivekpaswan/cloudeagle-assignment/CloudEagle-AI-Integration-Builder/06_Presentation) | `CloudEagle_Assignment.pptx` (15-slide executive & technical presentation) |
| [07_Documentation/](file:///Users/vivekpaswan/cloudeagle-assignment/CloudEagle-AI-Integration-Builder/07_Documentation) | [README.md](file:///Users/vivekpaswan/cloudeagle-assignment/CloudEagle-AI-Integration-Builder/07_Documentation/README.md), [Setup_Guide.md](file:///Users/vivekpaswan/cloudeagle-assignment/CloudEagle-AI-Integration-Builder/07_Documentation/Setup_Guide.md), [API_Documentation.md](file:///Users/vivekpaswan/cloudeagle-assignment/CloudEagle-AI-Integration-Builder/07_Documentation/API_Documentation.md) |

---

## Architecture & Tech Stack

- **Frontend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Lucide Icons — clean Linear/Stripe-inspired enterprise light UI with 8 end-to-end interactive screens.
- **Backend:** Python 3.13, FastAPI, SQLAlchemy 2.0, Pydantic v2, Cryptography (`Fernet` secret vault).
- **AI Orchestration:** LangGraph `StateGraph` (`documentation_analyzer` → `authentication_analyzer` → `endpoint_discovery` → `schema_extractor` → `integration_planner` → `code_generator` → `code_validator` ↔ `repair_code`).
- **AI Model Selection:** **Anthropic Claude Sonnet 5.5** selected as primary proposed LLM (via model-agnostic `BaseLLMClient` supporting OpenAI GPT, Google Gemini, and transparent `deterministic-fallback-mode` when API keys are omitted).
- **Static & Sandbox Verification:** Python `ast.parse` + Banned-Call Scan + `ruff check` + Isolated Sandbox execution (`pytest` against Mock Calendly API v2 or Live PAT).
- **Database:** SQLite zero-config default locally; PostgreSQL + Docker Compose ready for production.

---

## Calendly API v2 Reference Integration

Generated under `05_Prototype/generated_integrations/calendly-integration/`:
- `client.py`, `authentication.py`, `users.py`, `events.py`, `usage_metrics.py`, `pagination.py`, `error_handler.py`, `logger.py`, `config.py`, `tests/test_calendly_integration.py`.
- **Anti-Hallucination Accuracy:** Uses verified Calendly v2 endpoints (`/users/me`, `/users/{uuid}`, `/organization_memberships`, `/organizations/{uuid}`, `/scheduled_events`, `/scheduled_events/{uuid}/invitees`, `/event_types`, Enterprise `/activity_log_entries`), cursor-based pagination (`page_token` / `next_page_token`), and `Retry-After` / `X-RateLimit-Reset` 429 handling.
- **Usage Metrics Transparency:** Explicitly discloses that Calendly API v2 has **no dedicated usage analytics endpoint** and computes derived seat utilization from memberships, scheduled events, and event types.

---

## Quick Start (Local Development)

See [Setup_Guide.md](file:///Users/vivekpaswan/cloudeagle-assignment/CloudEagle-AI-Integration-Builder/07_Documentation/Setup_Guide.md) for full instructions, environment variables, and Docker usage.

```bash
# 1. Start FastAPI Backend (from 05_Prototype/backend)
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# 2. Start Next.js Frontend (from 05_Prototype/frontend)
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## Mock Mode & Known Limitations

- **Mock Mode:** When `ANTHROPIC_API_KEY` (or OpenAI/Gemini key) is unset, the AI planner transparently runs in `deterministic-fallback-mode` using the verified Calendly v2 OpenAPI snapshot. Similarly, Sandbox Testing defaults to `Mock Calendly API v2 (Isolated)` using realistic multi-page responses, HTTP `429` burst simulation, and Enterprise `403` simulation unless a live Calendly PAT is supplied.
- **Known Limitations:**
  1. **Docker Daemon Fallback:** If Docker daemon is inactive on the host machine, the sandbox falls back to an isolated OS subprocess with scrubbed env vars, temp workspace, and 15s timeout (explicitly displayed in the UI).
  2. **SPA-Rendered Docs:** Portals using client-side JS (like Stoplight at `developer.calendly.com`) trigger the verified OpenAPI snapshot supplement when static HTML yields minimal text.
  3. **Live Figma & Offline Modes:** The live editable Figma design is hosted at [`figma.com/design/kOkj6OM0RExZH4sHvE7eKK`](https://www.figma.com/design/kOkj6OM0RExZH4sHvE7eKK); local offline SVG/Stitch/Tokens exports are also included in `02_UI_UX_Design/Stitch_and_Figma_Export/`.

---

## Future Enhancements

- **Phase 2:** Multi-app OAuth 2.1 consent broker, natural-language module refinements, OpenAPI/Swagger file uploads, 15+ SaaS connectors.
- **Phase 3:** Automated API changelog monitoring, proactive token-expiry/rate-limit alerts, and AI-assisted self-healing PRs routed through Sandbox + Human Approval.
