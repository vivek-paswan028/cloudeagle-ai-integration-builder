# System & AI Architecture — CloudEagle AI Integration Builder

## 1. Architectural Overview

CloudEagle AI Integration Builder separates **control-plane orchestration** (Next.js UI + FastAPI API + LangGraph agents + PostgreSQL/SQLite persistence) from **untrusted code execution** (Isolated Sandbox Runner). This guarantees that AI-synthesized connectors are never executed directly inside the production API server process.

```mermaid
flowchart TB
    subgraph UI["Frontend (Next.js 14 + React + Tailwind CSS)"]
        S1["Dashboard & Setup Forms"]
        S2["AI Analysis & Module Cards"]
        S3["Sandbox, Security Review & Deploy Gates"]
        S4["Monitoring & Rollback Console"]
    end

    subgraph API["Control Plane (FastAPI + SQLAlchemy)"]
        R["REST API (/api/integrations/*)"]
        V["Fernet Encrypted Credential Vault"]
        G["3-Stage Deployment Gate Enforcer"]
        DB[("PostgreSQL / SQLite")]
    end

    subgraph AI["AI & Deterministic Verification Layer"]
        SEC["SSRF & Prompt Injection Sanitizer"]
        LG["LangGraph StateGraph Pipeline"]
        LLM["Model-Agnostic LLM Adapter\n(Claude Sonnet Primary | GPT | Gemini | Fallback)"]
        AST["Deterministic Validator\n(Python AST + Ruff + Banned-Call Scan)"]
    end

    subgraph SBX["Isolated Sandbox Runtime"]
        DCK["Docker Container (--network=none / --memory=256m)\nor Scrubbed Subprocess Sandbox"]
        MOCK["Mock Calendly API v2 Transport / Live PAT"]
    end

    UI -->|HTTPS JSON| R
    R --> SEC --> LG
    LG --> LLM
    LG --> AST
    R --> V
    R --> G
    R --> DB
    R -->|Stage 2 Only| DCK --> MOCK
```

---

## 2. Technology Stack & Rationale

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Frontend** | Next.js 14, React 18, TypeScript, Tailwind CSS, Lucide Icons | Fast App Router SSR/CSR, enterprise SaaS styling, strict type safety. |
| **Backend API** | Python 3.13, FastAPI, Pydantic v2, SQLAlchemy 2.0 | High-performance async REST endpoints, strict schema validation, seamless Python AI/AST ecosystem. |
| **Agent Orchestration** | LangGraph (`StateGraph`) | Explicit typed state transitions, deterministic conditional routing, bounded repair retries. |
| **LLM Abstraction** | Provider-agnostic `BaseLLMClient` (Claude Sonnet primary, OpenAI GPT, Google Gemini, Deterministic Fallback) | Avoids vendor lock-in; lets teams swap models via `LLM_PROVIDER` env var without rewriting app logic. |
| **Doc Ingestion** | `httpx` + `BeautifulSoup4` + URL/HTML Sanitizer | Strips scripts, hidden text, and injection patterns; falls back safely to verified OpenAPI snapshots on SPA portals. |
| **Static Validation** | Python `ast.parse` + Banned API Scanner + `ruff` | Guarantees syntax correctness and blocks unsafe imports/calls (`eval`, `exec`, `subprocess`, `os.system`) before execution. |
| **Sandbox Execution** | Docker container isolation (with scrubbed subprocess fallback) | Enforces CPU, memory, filesystem, and timeout limits outside the FastAPI runtime. |
| **Persistence** | PostgreSQL (Docker/Production) / SQLite (Local MVP) | Zero-friction local execution via SQLite; drop-in `DATABASE_URL` switch to PostgreSQL in Docker/AWS. |

---

## 3. AWS-Ready Deployment Topology

- **Frontend:** AWS Amplify / ECS Fargate behind CloudFront CDN.
- **Backend Control Plane:** ECS Fargate service running FastAPI (`uvicorn`/`gunicorn`), connected to Amazon RDS (PostgreSQL) and AWS Secrets Manager / KMS (backing `VAULT_ENCRYPTION_KEY`).
- **Sandbox Workers:** Ephemeral AWS Fargate tasks or isolated Firecracker/gVisor-backed Docker containers with strict egress allowlists and zero IAM role privileges.
