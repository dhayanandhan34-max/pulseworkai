# Dependency Security Audit Report (Task 17)

## Audit Execution Summary
- **Backend (`pulseworks-backend`):** Ran `npm audit` and `npm audit fix` (updated 2 non-breaking packages across 517 audited packages).
- **Frontend (`PulseWorks-AI`):** Ran `npm audit` and `npm audit fix` across 260 audited packages.

---

## Unresolved Vulnerabilities & Mitigation

Remaining findings require **major breaking version upgrades** (`npm audit fix --force`), which would introduce breaking API changes to Mongoose, Zod, React Router, Vite/Vitest, or Jest. They are documented below with mitigations:

### 1. Backend (`pulseworks-backend`) — 21 remaining (`18` moderate, `1` high, `2` critical)
| Package | Severity | Advisory | Why Unresolved | Mitigation |
|---|---|---|---|---|
| `mongodb` (via `mongoose@^8.8.0`) | Critical | `GHSA-qmhq-mh7j-xr7c`, `GHSA-77w5-j825-v4qm` | Fix requires breaking major upgrade to `mongoose@9.13.3` | Connection string `MONGO_URI` is controlled strictly via server `.env`, never user input. |
| `zod` (`^3.23.8`) | High | `GHSA-mrhx-c7xc-m3w5` | Fix requires breaking major upgrade to `zod@4.6.7` | Express JSON payload is capped at `100kb` (`app.js`), AI endpoints cap at `8 KB`, and array fields enforce `.max(...)` bounds. |
| `glob`, `minimatch` (via `jest@30`) | Moderate | `GHSA-3g3m-2fjr-6pw4`, `GHSA-qxr8-q827-836c`, `GHSA-c6wh-w8c3-cv3g`, `GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4` | Dev-only test runner dependency (`jest`); fix flags `--force` downgrade/breaking `jest@30.4.2` | DevDependency only; not packaged or executed in the production runtime on Render. |

### 2. Frontend (`PulseWorks-AI`) — 12 remaining (`4` moderate, `6` high, `2` critical)
| Package | Severity | Advisory | Why Unresolved | Mitigation |
|---|---|---|---|---|
| `react-router` / `react-router-dom` (`^6.27.0`) | High | `GHSA-wrjc-x8rr-h8h6`, `GHSA-337j-9hxr-rhxg`, `GHSA-7m2v-44vx-v55w`, `GHSA-x8j4-g9rr-8j87` | Fix requires breaking major upgrade to `react-router-dom@7.18.7` | Client-side SPA only (no SSR hydration); routes are static and internal. |
| `ws` (via `socket.io-client@^4.8.1`) | High | `GHSA-37g9-w4hg-h9qr` | Fix requires downgrading `socket.io-client` to `4.2.0` | Browser uses native WebSocket; `ws` is only used in Node/test environments. |
| `zod` (`^3.23.8`) | High | `GHSA-mrhx-c7xc-m3w5` | Fix requires breaking major upgrade to `zod@4.6.7` | Input lengths are bounded with `.max(...)` and HTML input `maxLength`. |
| `@vitest/mocker`, `esbuild`, `tinypool` (via `vite@5` / `vitest@2`) | Moderate / Critical | `GHSA-82fw-gwwq-j7x9`, `GHSA-qxg6-89mg-rqv8`, `GHSA-67mh-4wv8-2f99`, `GHSA-5gmw-xhrv-c9v3`, `GHSA-85c8-ppgw-ccpr` | Dev/build tooling (`vite@5` + `vitest@2`); fix requires breaking upgrade to `vite@8` / `vitest@5` | DevDependencies only; production Vercel/Nginx deploys only static built files (`dist/`). |
