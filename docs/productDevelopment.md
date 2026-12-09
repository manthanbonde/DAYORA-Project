# DAYORA — Product Development & Migration Log

> Chronicle of DAYORA's engineering phases from local prototype to production Cloudflare Workers deployment.

---

## Migration & Evolution Summary

| Phase | Milestone | Key Outcomes |
| :--- | :--- | :--- |
| **Phase 1–2** | Cloudflare Workers & Tasky Streaming | Static assets on `env.ASSETS`, SSE `/api/tasky`, web search grounding, local Ollama preserved |
| **Phase 3–4** | File Uploads & Zyra Compatibility | `/api/tasky/upload` + `TASKY_ATTACHMENTS` KV (30m TTL), `/api/zyra`, `/api/auth/config` |
| **Phase 5** | Production AI & PDF/OCR Repair | Workers AI (`@cf/google/gemma-4-26b-a4b-it`), browser `pdfjs-dist` + `tesseract.js`, EOF stream handling |
| **UX & Branding** | Bubble UI, Focus Fix, Knowledge & PWA | Assignments/Subjects Bubble UI, Focus custom timer fix, 10 `docs/dayora/` guides, PWA install, official emblem |

---

## Phase 1–2: Cloudflare Workers & Tasky Streaming
- Migrated static hosting (`public/`) and core API routing to [worker/index.js](../worker/index.js) configured via [wrangler.toml](../wrangler.toml).
- Implemented `/api/tasky` SSE streaming (`status`, `delta`, `sources`, `action`, `done`, `error`) and web search grounding ([worker/web-search.js](../worker/web-search.js)) while keeping local Ollama (`qwen2.5:7b`) active in [server.mjs](../server.mjs).

## Phase 3–4: File Uploads, Document Extraction & Zyra Compatibility
- Added `/api/tasky/upload` ([worker/tasky-files.js](../worker/tasky-files.js)) backed by Cloudflare KV (`TASKY_ATTACHMENTS`, 30m TTL) supporting PDF, DOCX, XLSX, PPTX, TXT/code, and image metadata.
- Ported `/api/zyra` ([worker/zyra.js](../worker/zyra.js)) and `/api/auth/config`.

## Phase 5: Production AI, PDF/OCR Repair & Streaming Reliability
- Connected Cloudflare Workers AI (`env.AI`) using `@cf/google/gemma-4-26b-a4b-it`, with native Workers AI SSE frame parsing and non-streaming fallback.
- Resolved browser `pdf.worker.min.js` loading in [scripts/build.mjs](../scripts/build.mjs) and integrated client-side `pdfjs-dist` + `tesseract.js` OCR in [src/tasky/tasky-pdf-client.ts](../src/tasky/tasky-pdf-client.ts).
- Fixed incomplete-answer stream truncation with adaptive token budgets and EOF buffer flushing, and refined web-search intent detection so physics/electrical questions ("electric current") do not trigger unnecessary searches.

## Workspace & UX Upgrades
- **Routing & Auth:** Root `/` serves the public landing page; unauthenticated `/app` redirects to `/`; smooth `280ms` fade transitions across public/auth routes ([src/App.tsx](../src/App.tsx)).
- **Assignments & Subjects Bubble UI:** Replaced text-heavy controls with floating `+` add bubbles, edit/complete/delete bubbles, glassmorphism modals, empty-state Subjects (no default subjects), and safe subject reassignment.
- **Focus Studio Fix:** Fixed break-completion auto-return to Focus mode and preserved independent custom `focusDurationSec` / `breakDurationSec` across mode switches, resets, and reloads ([src/focus/focus-store.ts](../src/focus/focus-store.ts)).
- **Tasky Product Knowledge & Creator Identity:** Added 10 structured guides in [docs/dayora/](dayora/) and targeted retrieval in [worker/dayora-knowledge.js](../worker/dayora-knowledge.js); updated Tasky creator identity (`Manthan`).
- **PWA, Delete Chat & Official Branding:**
  - Added [public/manifest.webmanifest](../public/manifest.webmanifest), [public/sw.js](../public/sw.js), and two-card **Settings → App Experience** (Desktop & Mobile install buttons + Safari/Android instructions).
  - Redesigned Tasky **Delete Chat** with a trash icon button and confirmation modal.
  - Replaced brand logo, favicon, Apple touch icon, and PWA icons across the app with the official DAYORA emblem (`public/assets/brand/dayora-*.png`).
  - Improved Tasky typing smoothness (removed height transition jitter, added draft persistence, IME composition guard, and mobile `16px` font sizing).

## Product Development Evidence
- Latest verified visual captures are organized in [documentation/screenshots/](../documentation/screenshots/) and indexed in [documentation/README.md](../documentation/README.md).
- Original project wireframe is preserved in [DAYORA Wireframe.pdf](../DAYORA%20Wireframe.pdf).

---

**Related Docs:** [README.md](../README.md) · [Features.md](Features.md) · [testing.md](testing.md)
