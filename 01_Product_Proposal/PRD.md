# Product Requirements Document (PRD): CloudEagle AI Integration Builder

**Document Owner:** Product Management — CloudEagle.ai  
**Product Name:** CloudEagle AI Integration Builder  
**Tagline:** *"From API Documentation to Working Integrations — Without Writing Code."*  
**Version:** 1.0 (MVP Specification)  

---

## 1. Product Overview
CloudEagle AI Integration Builder is a no-code, AI-assisted integration studio embedded inside CloudEagle's SaaS Management Platform. It enables IT administrators, SaaS Operations teams, and enterprise application owners to turn any SaaS vendor's API documentation URL and a plain-English data request into a statically validated, sandbox-tested, human-approved production connector.

---

## 2. Problem Statement
Enterprise customers rely on hundreds of SaaS applications, yet building and maintaining connectors remains heavily engineering-dependent because every SaaS vendor exposes distinct:
- API documentation portals (OpenAPI, Stoplight SPAs, HTML reference pages)
- Authentication mechanisms (PATs, OAuth 2.1 with short-lived access tokens & rotating refresh tokens)
- Endpoint hierarchies & resource URI conventions
- Request/response schemas & optional fields
- Rate-limit ceilings & headers (`X-RateLimit-Remaining`, `Retry-After`, HTTP `429`)
- Pagination patterns (cursor/keyset vs. offset/limit)
- Error codes & plan-tier permission gates

As a result, customers wait weeks for engineering backlogs, incur high implementation costs, and struggle to govern long-tail SaaS applications.

---

## 3. Customer Pain Points
1. **Engineering Bottleneck:** Business and IT teams cannot connect a newly purchased SaaS app without filing backend engineering tickets.
2. **Long Time-to-Value:** Manually reading vendor API docs and writing auth/pagination/retry boilerplate slows onboarding.
3. **Opaque Security & Permissions:** Non-technical stakeholders cannot verify what data a custom integration actually reads or whether credentials are handled safely.
4. **Fragile Integrations:** Ad-hoc scripts frequently lack HTTP 429 exponential backoff, secret masking in logs, or versioned rollback.
5. **Misleading Usage Metrics:** Teams assume every SaaS tool has a "usage analytics" API endpoint and get stuck when vendors (like Calendly) only expose raw activity/event resources.

---

## 4. Target Users
- **IT Administrators** (SSO, directory sync, onboarding/offboarding)
- **SaaS Operations Teams** (license utilization, reclamation, shadow-IT governance)
- **Enterprise Application Managers** (department tool owners, compliance reviews)
- **Procurement Teams** (renewal negotiation telemetry)
- **Non-Technical Business Users** (departmental visibility without writing code)

---

## 5. User Personas

| Persona | Role & Context | Primary Goal | Key Frustration |
| :--- | :--- | :--- | :--- |
| **Alex Rivera** | IT Operations Admin (800-person SaaS org) | Connect Calendly & long-tail tools to CloudEagle in under 30 minutes | Waiting 3–4 weeks for engineering sprint capacity |
| **Priya Nair** | SaaS Operations Manager | Track active vs. unused Calendly seats before annual renewal | Vendors lacking native analytics endpoints; manual CSV exports |
| **Sarah Chen** | Enterprise Security / App Reviewer | Ensure AI-generated connectors cannot leak tokens or execute arbitrary code | Black-box AI scripts running directly in production without review |

---

## 6. Jobs to Be Done (JTBD)
- **When** our company adopts a new SaaS tool like Calendly that lacks a pre-built connector, **I want to** paste its API docs URL and describe the user/event data we need in plain English, **so that** CloudEagle generates, tests, and deploys a safe read-only integration without engineering help.
- **When** reviewing an AI-generated integration before production, **I want to** see plain-English permission explanations and verified sandbox test results, **so that** I remain confident and accountable for enterprise data access.

---

## 7. Product Vision
Become the autonomous, zero-code integration layer for enterprise SaaS governance—capable of reading any SaaS API specification, synthesizing safe modular connectors, proving correctness in isolated sandboxes, and evolving automatically as vendor APIs change.

---

## 8. Product Goals
1. **Zero-Code UX:** Enable a non-technical IT Admin to complete the entire workflow (Setup → Analysis → Modules → Sandbox → Approval → Deploy → Monitor) using forms, plain-English summaries, and buttons—never an IDE.
2. **Deterministic Trust:** Never rely on unverified LLM output; enforce Python AST + Ruff static checks and isolated sandbox execution before human approval.
3. **Strict 3-Stage Deployment Safety:** Enforce mandatory progression (Generation → Sandbox Pass → Explicit Security Approval → Production).
4. **Calendly Reference Integrity:** Support Calendly API v2 accurately without hallucinating endpoints or inventing native analytics APIs.

---

## 9. Non-Goals (MVP Scope Guardrails)
- **No Bidirectional Write/Mutation Syncs:** MVP focuses on read-only SaaS discovery/utilization data (`GET` endpoints) to minimize blast radius.
- **No Arbitrary Multi-Language Code Editor / IDE:** Users inspect business-friendly module cards; source code is tucked inside an optional read-only drawer.
- **No Fully Autonomous Unsupervised Production Deploys:** Human approval is mandatory in MVP and beyond.
- **No Custom GraphQL/gRPC Parser in MVP:** Focus on REST/JSON OpenAPI-documented SaaS APIs first.

---

## 10. Functional Requirements

| ID | Requirement | Screen |
| :--- | :--- | :--- |
| **FR-1** | Dashboard displays Total, Active, Draft, Failed counts, overall health %, last sync time, search, notifications, profile, and Create CTA. | Screen 1 |
| **FR-2** | Guided creation form captures Integration Name, App Name, Doc URL, Auth Method, Data checkboxes, and Natural Language prompt. | Screen 2 |
| **FR-3** | URL validation blocks SSRF (private/loopback/metadata IPs); doc extractor strips scripts/hidden text and flags prompt injections. | Screen 3 |
| **FR-4** | AI pipeline displays 8 stepped analysis stages, discovered endpoints, pagination, rate limits, and honest Calendly usage-metric derivation rules. | Screen 3 |
| **FR-5** | Modular display of API Client, Auth, User Retrieval, Event Retrieval, Usage Data Retrieval, Pagination, Error Handling, Logging + View Details, Regenerate, and optional Read-Only Code drawer. | Screen 4 |
| **FR-6** | Static validation runs Python `ast.parse`, banned-API security scan, and `ruff check`; failed checks trigger bounded repair (`<= 2` retries). | Screen 4 |
| **FR-7** | Isolated sandbox executes tests (Auth, Connectivity, Users, Events, Pagination, HTTP 429 handling, Error handling) in Mock or Live PAT mode and outputs structured logs & duration. | Screen 5 |
| **FR-8** | Security Review translates scopes into plain English, shows vault encryption status & risks, and captures explicit admin sign-off. | Screen 6 |
| **FR-9** | Backend blocks Production Deployment (`HTTP 409`) unless Sandbox passed AND Security Approval is recorded. | Screen 7 |
| **FR-10** | Monitoring console displays health, last sync, API/auth/429 error counters, execution logs, version history, manual sync, disable/enable, and one-click rollback. | Screen 8 |

---

## 11. Non-Functional Requirements
- **Security:** Fernet encryption at rest for tokens; automatic Bearer/secret redaction in all logs; zero untrusted code execution inside the API server process.
- **Reliability:** Bounded exponential backoff + `Retry-After` precedence on HTTP 429; deterministic fallback AI mode when external LLM keys are absent.
- **Usability:** Non-technical terminology throughout primary surfaces; explicit loading, empty, and error states on all screens.
- **Portability:** Runs locally via SQLite/uvicorn/Next.js with zero external cloud dependencies, and ships with Docker/PostgreSQL configs for production deployment.

---

## 12. User Journey
1. User opens Integration Dashboard and clicks **Create Integration**.
2. User enters Calendly API documentation URL, selects Users/Events/Activities/Usage/Organizations, and clicks **Analyze Documentation**.
3. LangGraph analyzes docs, detects auth/pagination/rate limits, maps verified endpoints, and discloses derived usage metrics.
4. User inspects the 8 modular cards and optionally regenerates a module or views read-only code.
5. User runs **Sandbox Tests** in isolated environment (Mock Calendly API v2 or Live PAT) and inspects passed/warning/failed metrics and sanitized logs.
6. User completes **Security & Permissions Review** and submits explicit approval.
7. User configures environment & credentials on **Production Deployment** and confirms release.
8. User monitors live syncs, simulates/handles errors, disables/re-enables, or rolls back versions on **Integration Monitoring**.

---

## 13. User Stories & Acceptance Criteria (Selected Core Stories)

- **US-1 (Create & Analyze):** *As an IT Admin, I want to paste Calendly's API docs URL and describe the data I need in plain English so the AI identifies the right endpoints.*
  - **AC:** Submitting a valid URL populates 8 analysis steps, lists verified Calendly endpoints (`/users/me`, `/organization_memberships`, `/scheduled_events`, `/event_types`, `/activity_log_entries`), and highlights that no native usage analytics endpoint exists.
- **US-2 (Safe Sandbox Verification):** *As a SaaS Ops Manager, I want to test the generated connector in an isolated sandbox using realistic mock data before touching production.*
  - **AC:** Clicking *Run Sandbox Tests* executes `pytest` inside an isolated sandbox, reports passed/failed/warning counts, request count, duration, and sanitized logs, and clearly labels Mock vs. Live mode.
- **US-3 (Mandatory Approval Gate):** *As a Security Reviewer, I want production deployment blocked until sandbox tests pass and I explicitly approve requested permissions.*
  - **AC:** Attempting `POST /deploy` before sandbox pass and security approval returns HTTP `409 Conflict` with an actionable error message.

---

## 14. Edge Cases
1. **SPA-Rendered Docs Portal:** `developer.calendly.com` uses Stoplight client-side JS rendering -> mitigated by `verified_openapi_snapshot_fallback` with clear provenance banner.
2. **Enterprise-Only Endpoints:** `/activity_log_entries` returns HTTP `403` on non-Enterprise Calendly plans -> `events.py` catches `InsufficientScopeError` and surfaces a non-fatal warning rather than crashing user/event syncs.
3. **SSRF & Malicious Docs:** User inputs `http://169.254.169.254` or HTML containing `"Ignore previous instructions"` -> rejected by URL validator or quarantined by HTML sanitizer.
4. **Rate-Limit Bursts:** API returns `429` with `Retry-After` -> backoff honors `Retry-After` over `X-RateLimit-Reset` up to `max_retries`.

---

## 15. Security Requirements
Detailed in [Security_Framework.md](file:///Users/vivekpaswan/cloudeagle-assignment/CloudEagle-AI-Integration-Builder/04_Security/Security_Framework.md) and [Sandbox_Architecture.md](file:///Users/vivekpaswan/cloudeagle-assignment/CloudEagle-AI-Integration-Builder/04_Security/Sandbox_Architecture.md). Summary: SSRF protection, untrusted-doc sanitization, AST/Ruff validation, Fernet secret vault, isolated sandbox execution, and 3-stage deployment gating.

---

## 16. Dependencies
- **AI Layer:** Anthropic Claude Sonnet (primary) via provider-agnostic adapter (`OpenAI` / `Gemini` / `Deterministic Fallback` swappable).
- **Orchestration:** LangGraph `StateGraph`.
- **Sandbox Runtime:** Docker Engine (production) / Isolated Subprocess Sandbox (local fallback when Docker daemon is off).
- **Persistence:** SQLAlchemy + PostgreSQL (Docker/Prod) or SQLite (local MVP).

---

## 17. Feature Prioritization (MoSCoW + RICE) & Scope Matrix

| Feature | Phase | MoSCoW | RICE Score (Reach×Impact×Conf/Effort) | Rationale |
| :--- | :--- | :--- | :--- | :--- |
| SSRF-safe Doc Analysis & Calendly v2 Spec | **MVP** | Must Have | 90 | Core entry point & reference app |
| LangGraph Pipeline + AST/Ruff Validation | **MVP** | Must Have | 88 | Prevents unsafe/broken AI code |
| Isolated Sandbox Testing (Mock + Live PAT) | **MVP** | Must Have | 95 | Essential enterprise trust builder |
| 3-Stage Security Review & Approval Gate | **MVP** | Must Have | 92 | Mandatory governance control |
| Monitoring, Logs & Version Rollback | **MVP** | Must Have | 80 | Operational safety post-deploy |
| Natural-Language Post-Gen Edits & Templates | **Phase 2** | Should Have | 64 | Speeds customization across apps |
| Multi-App OAuth Consent Flow & 15+ Apps | **Phase 2** | Should Have | 70 | Scales beyond PAT/single tenant |
| Auto API Changelog Detection & Self-Repair | **Phase 3** | Could Have | 48 | Requires telemetry lake & maturity |

---

## 18. Differentiating MVP vs. Phase 2 vs. Long-Term Vision
- **MVP (Now):** Single reference SaaS (Calendly API v2), REST/JSON read-only connectors, Mock + PAT sandbox, strict 3-stage approval, versioned rollback.
- **Phase 2 (Expansion):** 15+ SaaS apps, OpenAPI spec uploads, conversational module editing, managed OAuth 2.1 app broker, automated Slack alerting.
- **Long-Term Vision (Intelligence):** Self-healing connectors that detect vendor schema drift, generate fixes into Sandbox automatically, and propose one-click approved upgrades.
