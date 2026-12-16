# Setup, Environment & Testing Guide

## 1. Prerequisites
- Python **3.11+** (tested on Python `3.13.4`)
- Node.js **18+** & npm (tested on Node `20.18.1`)
- *(Optional)* Docker & Docker Compose for PostgreSQL + containerized runtime

---

## 2. Environment Variables (`05_Prototype/.env.example`)

Copy `.env.example` to `05_Prototype/backend/.env` (optional—defaults work out-of-the-box with zero config):

| Variable | Default | Description |
| :--- | :--- | :--- |
| `DATABASE_URL` | `sqlite:///./cloudeagle.db` | SQLite locally, or `postgresql+psycopg://...` in Docker/Prod |
| `VAULT_ENCRYPTION_KEY` | *(dev fallback)* | 32-byte URL-safe base64 Fernet key for encrypting stored SaaS tokens |
| `CORS_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | Allowed frontend origins |
| `LLM_PROVIDER` | `anthropic` | `anthropic`, `openai`, `gemini`, or `mock` |
| `ANTHROPIC_API_KEY` | `""` | Optional; if blank, uses transparent `deterministic-fallback-mode` |
| `ANTHROPIC_MODEL` | `claude-sonnet-5-5` | Primary Claude Sonnet model identifier |
| `OPENAI_API_KEY` / `GEMINI_API_KEY` | `""` | Optional alternative model provider credentials |
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:8000` | Backend API base URL for Next.js frontend |

---

## 3. Running Locally (Recommended for Evaluation)

### Terminal 1 — FastAPI Backend
```bash
cd CloudEagle-AI-Integration-Builder/05_Prototype/backend
python3 -m pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000
```
API docs available at `http://127.0.0.1:8000/docs`.

### Terminal 2 — Next.js Frontend
```bash
cd CloudEagle-AI-Integration-Builder/05_Prototype/frontend
npm install
npm run dev
```
Open `http://localhost:3000` in your browser.

---

## 4. Running Automated Tests

### Backend + End-to-End Integration + Security Tests
```bash
cd CloudEagle-AI-Integration-Builder/05_Prototype
python3 -m pytest -v tests/test_api_workflow.py
```
Covers: SSRF URL blocking, prompt-injection HTML sanitization, AST banned-call detection, Fernet encryption & secret log masking, full LangGraph generation, mandatory `409` deployment gate enforcement, sandbox execution, and monitoring/sync.

### Generated Calendly Package Unit Tests
```bash
cd CloudEagle-AI-Integration-Builder/05_Prototype/generated_integrations/calendly-integration
PYTHONPATH=. python3 -m pytest -v tests/test_calendly_integration.py
```
Covers: `/users/me` auth, `401` handling, cursor pagination across pages, `HTTP 429` `Retry-After` recovery, derived seat utilization math, Enterprise `403` graceful handling, and Bearer token redaction in JSON logs.

### Frontend Production Build Check
```bash
cd CloudEagle-AI-Integration-Builder/05_Prototype/frontend
npm run build
```

---

## 5. Running via Docker Compose (PostgreSQL + Backend + Frontend)
```bash
cd CloudEagle-AI-Integration-Builder/05_Prototype
docker compose up --build
```
