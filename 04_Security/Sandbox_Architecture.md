# Sandbox & Three-Stage Deployment Architecture

## 1. Isolation Boundary Design

Generated integration packages (`05_Prototype/generated_integrations/calendly-integration/`) are treated as **untrusted artifacts** until validated and sandboxed.

```mermaid
flowchart TB
    CP["FastAPI Control Plane\n(Has DB & Vault Keys)"] -->|Copies only module files\nNO DB creds, NO Vault key| SBX["Isolated Sandbox Worker"]

    subgraph SBX["Stage 2: Sandbox Boundary"]
        direction TB
        ENV["Scrubbed Environment\n(Only PYTHONPATH + optional Sandbox Token)"]
        RES["Resource Limits\nTimeout: 15s | Memory: 256MB | CPU: 0.5"]
        TEST["Pytest Suite + Probe Runner\n(Mock Transport OR Read-Only Live PAT)"]
    end

    SBX -->|Structured JSON Report\n& Secret-Masked Logs| CP
```

---

## 2. Execution Modes & Transparency

| Mode | When Active | Network & Controls | Labeling in UI |
| :--- | :--- | :--- | :--- |
| **Docker Container Sandbox** *(Production Target)* | When Docker daemon is running (`docker info == 0`) | `python:3.13-slim`, `--memory=256m`, `--cpus=0.5`, `--read-only`, `--cap-drop=ALL`, `--network=none` (in Mock mode). | Displayed in Sandbox banner |
| **Isolated Subprocess Sandbox** *(Local MVP Fallback)* | When Docker daemon is not running locally | Separate OS subprocess (`subprocess.run`), `env` scrubbed to `PATH` + `PYTHONPATH`, ephemeral `TemporaryDirectory`, `15s` hard timeout. | Explicitly labeled `"Isolated Subprocess Sandbox (Docker daemon unavailable)"` |

---

## 3. Mock Mode vs. Live Execution

- **Explicit Mock Calendly API v2 (`httpx.MockTransport`):** Simulates `/users/me`, multi-page cursor pagination on `/organization_memberships`, transient `HTTP 429` with `Retry-After` on `/scheduled_events`, `/event_types`, and `HTTP 403` Enterprise gating on `/activity_log_entries`. Every mock run is explicitly badged **`Explicit Mock Environment`** in the UI and execution logs.
- **Live Read-Only Sandbox Mode:** When an administrator pastes a real Calendly Personal Access Token, the token is encrypted in `EncryptedCredential` (masked in logs) and injected strictly into the isolated sandbox subprocess to verify real `GET /users/me` connectivity and schema parsing.

---

## 4. Mandatory Three-Stage Gate Enforcement (Code-Enforced)

In `05_Prototype/backend/app/routers/integrations.py`:
- `POST /api/integrations/{id}/security-approve` **rejects (`409 Conflict`)** unless `sandbox_report.overall_status == "passed"`.
- `POST /api/integrations/{id}/deploy` **rejects (`409 Conflict`)** unless both `sandbox_report.overall_status == "passed"` AND `security_review.approved == True`, plus `explicit_confirmation == True`.
- Every production deployment creates an immutable `IntegrationVersion` snapshot (`v1`, `v2`, ...) enabling instant one-click rollback from Screen 8 (*Integration Monitoring*).
