# UI/UX Design Specification — CloudEagle AI Integration Builder

> **Live Editable Figma File:** [`CloudEagle AI Integration Builder` (Figma Design)](https://www.figma.com/design/kOkj6OM0RExZH4sHvE7eKK)
> - **Page 1 (`UI Screens (1-8)`):** All 8 editable `1440×900` Auto-Layout screens composed with reusable component instances and variable bindings.
> - **Page 2 (`Design Tokens & Components`):** `CloudEagle Tokens` variable collection (21 color, spacing, and radius variables) + reusable `StatusBadge` variant set, `PrimaryButton`, `SecondaryButton`, `KPICard`, `AppSidebar`, and `TopHeader` components.
> - **Export & Stitch Assets:** Editable SVG artboards, Google Stitch prompts, Tokens Studio JSON, and a stitched flow board are also saved in [`Stitch_and_Figma_Export/`](file:///Users/vivekpaswan/cloudeagle-assignment/CloudEagle-AI-Integration-Builder/02_UI_UX_Design/Stitch_and_Figma_Export), alongside live-captured prototype screenshots in `02_UI_UX_Design/Screenshots/`.

---

## 1. Visual Direction & Design Principles

- **Design References:** Linear (clean hierarchy & subtle 1px borders), Stripe Dashboard (scannable KPI cards & developer-optional drawers), Vercel (crisp light surfaces & calm typography).
- **Non-Technical First:** Business users interact with natural language, guided cards, plain-English scope explanations, and status pills—never a raw code editor. Source code lives behind a secondary *"Inspect Source (Advanced)"* drawer.
- **Progressive Disclosure & Trust:** Every step surfaces provenance (`Mock` vs. `Live`, `Untrusted Docs Sanitized`, `AST/Ruff Validated`) so enterprise admins always feel in control.

---

## 2. Design Tokens (Figma Variables Ready)

### 2.1 Color Palette

| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--bg-canvas` | `#F8FAFC` | Application background (`slate-50`) |
| `--bg-surface` | `#FFFFFF` | Cards, tables, sidebar, modals |
| `--bg-subtle` | `#F1F5F9` | Secondary pills, inactive stepper items |
| `--border-default` | `#E2E8F0` | 1px card, header, and table dividers |
| `--text-primary` | `#0F172A` | Headings & primary metrics (`slate-900`) |
| `--text-secondary` | `#475569` | Body copy & descriptions (`slate-600`) |
| `--text-muted` | `#64748B` | Captions & timestamps (`slate-500`) |
| `--brand-primary` | `#4F46E5` | Primary CTA buttons, active step (`indigo-600`) |
| `--brand-hover` | `#4338CA` | Primary button hover (`indigo-700`) |
| `--brand-soft` | `#EEF2FF` | Active sidebar nav & soft badges (`indigo-50`) |
| `--status-success-bg` | `#ECFDF5` | Passed / Healthy / Deployed badge surface |
| `--status-success-fg` | `#047857` | Passed / Healthy text (`emerald-700`) |
| `--status-warning-bg` | `#FFFBEB` | Plan-warning / derived-metric notice |
| `--status-warning-fg` | `#B45309` | Warning text (`amber-700`) |
| `--status-error-bg` | `#FFF1F2` | Failed / 401 / 429 error surface |
| `--status-error-fg` | `#BE123C` | Error text (`rose-700`) |

### 2.2 Typography Scale

- **Primary Font Family:** `Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
- **Monospace Font Family (Code Drawer & Endpoints Only):** `JetBrains Mono, ui-monospace, SFMono-Regular, monospace`

| Style Token | Size / Line Height | Weight | Usage |
| :--- | :--- | :--- | :--- |
| `heading-xl` | `24px / 32px` | `600 (Semibold)` | Screen page titles |
| `heading-md` | `16px / 24px` | `600 (Semibold)` | Card section headers |
| `heading-sm` | `14px / 20px` | `600 (Semibold)` | Module & panel titles |
| `kpi-value` | `24px / 32px` | `600 (Semibold)` | Dashboard & sandbox metric numbers |
| `body-sm` | `14px / 20px` | `400 (Regular)` | Page subtitles, form inputs |
| `caption-xs` | `12px / 16px` | `500 (Medium)` | Table cells, badges, helper labels |
| `micro-xxs` | `11px / 14px` | `600 (Semibold)` | Uppercase table column headers |

### 2.3 Spacing, Radii & Elevation

- **Base Spacing Grid:** `4px` unit (`p-3` = 12px, `p-4` = 16px, `p-5` = 20px, `p-6` = 24px, `gap-4` = 16px, `gap-6` = 24px).
- **Border Radius:** `8px` (`rounded-lg`) for buttons/inputs; `12px` (`rounded-xl`) for cards & tables; `16px` (`rounded-2xl`) for primary setup forms & modals; `9999px` (`rounded-full`) for status pills.
- **Shadows:**
  - `shadow-card`: `0 1px 2px rgba(15, 23, 42, 0.04), 0 1px 3px rgba(15, 23, 42, 0.06)`
  - `shadow-elevated`: `0 4px 12px -2px rgba(15, 23, 42, 0.08), 0 2px 6px -2px rgba(15, 23, 42, 0.04)`

---

## 3. Component Library & States

| Component | Variants & States |
| :--- | :--- |
| **AppShell** | Persistent 256px left sidebar on desktop (`hidden md:flex`), collapsible top search bar, interactive Notifications popover, User profile badge, primary `Create Integration` CTA. |
| **WorkflowStepper** | 6-stage horizontal pill navigation (`AI Analysis` → `Modules` → `Sandbox Test` → `Security Review` → `Production Deploy` → `Monitoring`) with `Active` (Indigo), `Completed` (Emerald + check), and `Upcoming` (Slate) states. |
| **StatusBadge** | Semantic dot + pill (`Active in Production`, `Sandbox Passed`, `Code Validated`, `Security Approved`, `Draft`, `Warning`, `Failed`, `Disabled`). |
| **Primary / Secondary Buttons** | Default, Hover, Disabled (`opacity-50`), Loading (`animate-spin` icon + verb label). |
| **Modals & Drawers** | Business-friendly *View Details* modal vs. full-height slide-over *Inspect Source (Advanced)* drawer. |

---

## 4. Responsive Layout Rules

- **Desktop (`>= 1280px`):** 256px sidebar + 1280px max-width fluid main canvas; 6-column KPI strip on Dashboard; 2-column module grid; 2:1 split on Monitoring (Logs vs. Version History).
- **Tablet (`768px–1279px`):** 2–3 column KPI grid; horizontal scroll wrapper (`overflow-x-auto`) on tables & workflow stepper.
- **Mobile (`< 768px`):** Sidebar collapses cleanly; single-column stacked cards; full-width CTAs.

---

## 5. Screen Specifications & Captured Screenshots

1. **Screen 1: Integration Dashboard** (`01_Integration_Dashboard.png`) — 6 KPI summary cards (Total, Active, Draft, Failed, Health %, Last Sync), search-filtered table of recently created integrations with health & stage badges and resume/monitor actions.
2. **Screen 2: Create New Integration** (`02_Create_Integration.png`) — Guided non-technical form with Application Name, Doc URL (SSRF-guarded), Auth Method, clickable Data Resource cards, Natural-Language prompt box, and 1-click Calendly preset.
3. **Screen 3: AI Documentation Analysis** (`03_AI_Documentation_Analysis.png`) — Untrusted doc sanitization provenance banner, 8-step AI pipeline checklist, honest Usage Metrics Transparency callout (derivable vs. unavailable Calendly metrics), and verified discovered endpoints table.
4. **Screen 4: Generated Integration** (`04_Generated_Modules.png`) — Static validation summary banner (`10/10 modules passed`) and modular cards (`API Client`, `Authentication`, `User Retrieval`, `Event Retrieval`, `Usage Data Retrieval`, `Pagination`, `Error Handling`, `Logging`, `Configuration`, `Automated Test Suite`) with *View Details*, *Regenerate*, and *Inspect Source (Advanced)*.
5. **Screen 5: Sandbox Testing** (`05_Sandbox_Testing.png`) — Isolated execution banner, Mock vs. Live PAT toggle, 5-KPI summary strip, 7 granular test rows, derived usage output preview, and sanitized execution log terminal.
6. **Screen 6: Security & Permissions Review** (`06_Security_Permissions_Review.png`) — Auth/Vault/Validation summary cards, plain-English OAuth scope breakdown, disclosed operational risks, and mandatory two-checkbox approval form.
7. **Screen 7: Production Deployment** (`07_Production_Deployment.png`) — Final config summary, `Production-US` / `Production-EU` selector, sync schedule, Demo vs. Encrypted Live Token selector, mandatory confirmation gate, and active version banner.
8. **Screen 8: Integration Monitoring** (`08_Integration_Monitoring.png`) — Live health, sync timestamps, API/Auth/429 failure counters, *Run Sync Now*, *Simulate 429 Burst*, *Disable/Enable*, Execution History feed, and Version History with one-click Rollback.
