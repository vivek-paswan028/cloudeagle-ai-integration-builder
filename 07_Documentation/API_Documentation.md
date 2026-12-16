# Backend REST API Documentation

**Base URL:** `http://localhost:8000`  
Interactive Swagger UI available at `/docs` when running the FastAPI server.

---

## Endpoints Overview

| Method | Path | Purpose |
| :--- | :--- | :--- |
| `GET` | `/health` | Service health check |
| `GET` | `/api/dashboard?search=` | KPI summary (total, active, draft, failed, health %, last sync) + filtered integrations |
| `POST` | `/api/integrations` | Create new draft integration (`201 Created`) |
| `GET` | `/api/integrations/{id}` | Fetch integration details, analysis, validation, sandbox, security, and modules |
| `POST` | `/api/integrations/{id}/analyze-and-generate` | Execute LangGraph workflow (SSRF guard, sanitization, endpoint discovery, code gen, AST/Ruff validation) |
| `POST` | `/api/integrations/{id}/modules/{module_id}/regenerate` | Regenerate & re-validate a single module |
| `POST` | `/api/integrations/{id}/sandbox-test` | Execute generated integration in isolated sandbox (`mock` or `live` PAT) |
| `POST` | `/api/integrations/{id}/security-approve` | Record explicit administrator security & scope approval (requires Sandbox pass -> `409` otherwise) |
| `POST` | `/api/integrations/{id}/deploy` | Deploy to production (`409` if Sandbox or Security Approval incomplete; creates `IntegrationVersion`) |
| `GET` | `/api/integrations/{id}/monitoring` | Fetch health, failure/401/429 counts, execution logs, version history, and audit trails |
| `POST` | `/api/integrations/{id}/sync` | Trigger manual sync (supports `simulate_failure: true` for 429 resilience demo) |
| `POST` | `/api/integrations/{id}/toggle-status` | Enable or disable a deployed integration |
| `POST` | `/api/integrations/{id}/rollback` | Roll back active production runtime to a prior `target_version` |

---

## Example Requests

### 1. Create Integration
```http
POST /api/integrations
Content-Type: application/json

{
  "name": "Calendly SaaS Ops Integration",
  "app_name": "Calendly",
  "doc_url": "https://developer.calendly.com/api-docs/4b402d5ab3edd-calendly-developer",
  "auth_method": "Personal Access Token / OAuth 2.1",
  "requested_data": ["Users", "Events", "Activities", "Usage Metrics", "Organizations"],
  "natural_language_prompt": "Retrieve all users, their email addresses, scheduled events, and activity data."
}
```

### 2. Run Isolated Sandbox Tests
```http
POST /api/integrations/{id}/sandbox-test
Content-Type: application/json

{
  "execution_mode": "mock"
}
```

### 3. Deploy to Production (Stage 3 Gate)
```http
POST /api/integrations/{id}/deploy
Content-Type: application/json

{
  "environment": "Production-US",
  "credential_mode": "sandbox_demo",
  "sync_schedule": "Every 6 hours",
  "explicit_confirmation": true,
  "deployed_by": "Alex Rivera"
}
```
Returns `409 Conflict` if Stage 2 (`sandbox_report.overall_status == "passed"`) or Stage 3 (`security_review.approved == true`) has not been completed.
