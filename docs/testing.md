# DAYORA — Testing & Verification Guide

> Verified build checks, automated test suites, and live production endpoints.

---

## 1. TypeScript, Build & Wrangler Dry-Run

```bash
# TypeScript static type check
./node_modules/.bin/tsc --noEmit

# Production esbuild bundle -> public/bundles/ + PDF.js worker copy
npm run build

# Cloudflare Workers bundle & binding validation (does not deploy)
npx wrangler deploy --dry-run
```

**Latest Verified Results:**
- `./node_modules/.bin/tsc --noEmit`: **PASS**
- `npm run build`: **PASS** (`Built DAYORA bundles -> public/bundles/`)
- `npx wrangler deploy --dry-run`: **PASS** (`121` assets, `TASKY_ATTACHMENTS` KV, `AI` binding, `ASSETS` binding verified)

## 2. Automated Test Suites

During development, 8 deterministic Node.js test suites were created and executed to validate core systems without relying on external live state:

| Suite | Coverage | Latest Result |
| :--- | :--- | :--- |
| `test_provider_fallback.mjs` | Production Workers AI, isolated mock Ollama, Cloud fallback, fast `503` offline errors | **PASS** |
| `test_dayora_knowledge.mjs` | 56 DAYORA product-knowledge retrieval checks, academic non-bloat, Worker context injection | **PASS** |
| `test_focus_studio.mjs` | Custom focus/break persistence, manual & automatic Break→Focus switching, reload persistence | **PASS** |
| `test_workers_ai.mjs` | Workers AI SSE streaming, stream error logging, non-streaming fallback, upload + chat | **PASS** |
| `test_worker_phase2.mjs` | Tasky Worker API, status, SSE streaming, web search | **PASS** |
| `test_worker_phase3.mjs` | Upload & extraction across `cpp`, `docx`, `xlsx`, `pptx`, `pdf`, `png` + multi-attachment chat | **PASS** |
| `test_worker_phase4.mjs` | Zyra AI endpoint compatibility & Worker routing | **PASS** |
| `test_pdf_pipeline.mjs` | Searchable, ToUnicode hex, OCR, mixed, table, math, 32-page PDFs, `422` corrupt PDF, Worker & isolated Ollama Q&A | **PASS** |

> **Note:** These 8 `.mjs` test scripts currently reside in the local Antigravity session scratch directory rather than committed inside the repository root (**NEEDS INFO** if you want them copied into a `tests/` folder).

## 3. Live Production Verification (`https://dayora.manthanbonde6.workers.dev`)

Verified after deployment (`Version ID: 83337f5d-8a01-4fd3-bff1-bfe2e029532e`):
- `GET /`, `GET /signin`, `GET /app`: `200 text/html`
- `GET /manifest.webmanifest`: `200 application/manifest+json`
- `GET /sw.js`: `200 text/javascript`
- `GET /assets/brand/dayora-logo.png`, `dayora-favicon.png`, `dayora-apple-touch-icon.png`, `dayora-icon-192.png`, `dayora-icon-512.png`: `200 image/png`
- `GET /api/tasky/status`: `200` (`{"status":"cloud","label":"Cloud AI — Workers AI","model":"@cf/google/gemma-4-26b-a4b-it","mode":"cloud"}`)

---

**Related Docs:** [README.md](../README.md) · [flow.md](flow.md) · [projectAnalysis.md](projectAnalysis.md)
