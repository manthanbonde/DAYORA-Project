<div align="center">
  <img src="public/assets/brand/dayora-logo.png" alt="DAYORA Logo" width="84" height="84" />
  <h1>DAYORA</h1>
  <p><strong>Your Personal Academic Workspace, Focus Studio &amp; Tasky AI Tutor</strong></p>
  <p><em>Learn · Plan · Grow</em></p>
  <p>
    <a href="https://dayora.manthanbonde6.workers.dev">Live Production App</a> ·
    <a href="#table-of-contents">Table of Contents</a> ·
    <a href="docs/Features.md">Features</a> ·
    <a href="docs/testing.md">Testing</a>
  </p>
</div>

---

## Project Metadata

| Field | Details |
| :--- | :--- |
| **Project Name** | DAYORA |
| **Creator** | Manthan |
| **Programme** | B.Tech First Year |
| **Institution** | Mirai School of Technology |
| **Live Production URL** | [https://dayora.manthanbonde6.workers.dev](https://dayora.manthanbonde6.workers.dev) |
| **GitHub Repository URL** | [https://github.com/manthanbonde/DAYORA-Project](https://github.com/manthanbonde/DAYORA-Project) |
| **Deployment Target** | Cloudflare Workers (`dayora`) + Static Assets |
| **License** | **NEEDS INFO** *(no `LICENSE` file in repository)* |

---

## Table of Contents

- [1. Product Purpose & Problem Statement](#1-product-purpose--problem-statement)
- [2. Features & Module Overview](#2-features--module-overview)
- [3. Technology Stack](#3-technology-stack)
- [4. Application Routes & Navigation](#4-application-routes--navigation)
- [5. Screenshots](#5-screenshots)
- [6. Architecture Overview](#6-architecture-overview)
- [7. Authentication & Data Storage](#7-authentication--data-storage)
- [8. Tasky AI Architecture & Capabilities](#8-tasky-ai-architecture--capabilities)
- [9. PDF Extraction & OCR Support](#9-pdf-extraction--ocr-support)
- [10. Local Installation & Development](#10-local-installation--development)
- [11. Production Build & Cloudflare Deployment](#11-production-build--cloudflare-deployment)
- [12. Testing & Verification](#12-testing--verification)
- [13. Known Limitations](#13-known-limitations)
- [14. Documentation Directory Index](#14-documentation-directory-index)

---

## 1. Product Purpose & Problem Statement

Students often split their daily academic workflow across disconnected tools: one app for assignments, another for Pomodoro timers, another for calendar deadlines, and separate AI chat tabs for studying or reading PDFs.

**DAYORA** unifies those workflows into a single fast, installable (PWA) academic workspace:
- Track **Subjects**, **Assignments**, **Upcoming Deadlines**, **Calendar**, and **Study Planner** blocks in one place.
- Run distraction-free **Focus Studio** sessions with customizable Focus/Break timers, ambient study audio, and automatic Break-to-Focus transitions.
- Ask **Tasky AI**, an academic tutor and DAYORA product expert with streaming SSE responses, web search grounding, and client/server **PDF + OCR** document understanding.

---

## 2. Features & Module Overview

| Module | Key Capabilities | Primary Source |
| :--- | :--- | :--- |
| **Landing & Legal Pages** | Cosmic starfield hero (`GravityStarsBackground`), CTA routing (`/signup`, `/signin`), Privacy & Terms | [src/pages/LandingPage.tsx](src/pages/LandingPage.tsx), [src/pages/LegalPages.tsx](src/pages/LegalPages.tsx) |
| **Authentication** | Supabase email/password sign-in, sign-up, password reset, session restoration, route guard | [src/pages/AuthPages.tsx](src/pages/AuthPages.tsx), [src/lib/supabase.ts](src/lib/supabase.ts) |
| **Dashboard** | Customizable widget grid (`clock`, `deadline`, `pomodoro`, `motivation`, `habits`, `streak`, `sticky`, `exams`, `progress`, `quicknotes`) | [public/app.html](public/app.html) |
| **Subjects (Bubble UI)** | Empty-state support (no forced defaults), Add/Edit/Remove modals, icon & color pickers, assignment count & progress, safe reassignment | [public/app.html](public/app.html), [src/styles/subjects-bubble.css](src/styles/subjects-bubble.css) |
| **Assignments (Bubble UI)** | Floating `+` add modal, pencil edit, circular check complete/reopen, trash delete confirmation, priority/status filters & sorting | [public/app.html](public/app.html), [src/styles/assignments-bubble.css](src/styles/assignments-bubble.css) |
| **Focus Studio** | Independent custom `focusDurationSec` / `breakDurationSec` persistence, Start/Pause/Resume/Reset, manual & automatic Break→Focus switching, 6 ambient tracks + canvas visualizer | [src/focus/FocusStudio.tsx](src/focus/FocusStudio.tsx), [src/focus/focus-store.ts](src/focus/focus-store.ts) |
| **Study Planner & Calendar** | Daily agenda blocks, weekly overview strip, month/day calendar views | [public/app.html](public/app.html) |
| **Student Toolbox** | Multi-tab study utilities, academic notes, resources, grade rows, calculator | [public/app.html](public/app.html) |
| **Tasky AI Studio & Dock** | Full-page Tasky workspace & floating dock, streaming SSE answers, KaTeX math & `highlight.js` code rendering, conversation sidebar with attractive delete confirmation, attachment uploads, DAYORA product knowledge | [src/tasky/TaskySidebar.tsx](src/tasky/TaskySidebar.tsx), [src/tasky/tasky-markdown.ts](src/tasky/tasky-markdown.ts), [worker/index.js](worker/index.js) |
| **Settings & PWA Install** | Light/Dark theme toggle, notification & sound preferences, JSON backup export, **App Experience** Desktop & Mobile install cards (`beforeinstallprompt`, macOS Safari, iOS Safari, Android/Samsung Internet) | [public/app.html](public/app.html), [public/manifest.webmanifest](public/manifest.webmanifest), [public/sw.js](public/sw.js) |

For a deeper feature breakdown, see [docs/Features.md](docs/Features.md).

---

## 3. Technology Stack

Verified directly from [package.json](package.json), [scripts/build.mjs](scripts/build.mjs), [wrangler.toml](wrangler.toml), [worker/index.js](worker/index.js), and [server.mjs](server.mjs):

- **Frontend UI & Motion:** React 19 (`react`, `react-dom`), TypeScript 6, Motion (`motion`), `@animate-ui/react`, custom CSS + glassmorphism (`public/dayora-app.css`, `src/tasky/tasky-studio.css`, `src/focus/focus-studio.css`)
- **Bundling & Tooling:** `esbuild` via [scripts/build.mjs](scripts/build.mjs) (ESM code-splitting into `public/bundles/`)
- **Markdown, Math & Sanitization:** `marked`, `dompurify`, `highlight.js`, `katex`
- **Document Processing & OCR:** `pdfjs-dist` (`pdf.worker.min.js` / `pdf.worker.min.mjs`), `tesseract.js`, `pdf-parse`, `mammoth` (DOCX), `xlsx` (XLSX/CSV), `jszip` (DOCX/PPTX XML extraction in Worker)
- **Authentication:** `@supabase/supabase-js` (Supabase Auth)
- **Production Runtime:** Cloudflare Workers (`worker/index.js`), Cloudflare Workers AI (`@cf/google/gemma-4-26b-a4b-it`), Cloudflare KV (`TASKY_ATTACHMENTS`), Cloudflare Static Assets (`env.ASSETS`)
- **Local Development Runtime:** Node.js HTTP server ([server.mjs](server.mjs)) + local Ollama (`qwen2.5:7b` at `http://127.0.0.1:11434`)

---

## 4. Application Routes & Navigation

### Public & Auth Routes ([src/App.tsx](src/App.tsx), [worker/index.js](worker/index.js))

| Route | Behavior |
| :--- | :--- |
| `/` | Public landing page |
| `/signin` | Email/password sign-in page (redirects to `/app` when already authenticated) |
| `/signup` | Account registration page |
| `/reset-password` | Supabase password recovery flow |
| `/privacy` | Privacy policy page |
| `/terms` | Terms of service page |
| `/app` | Main DAYORA workspace ([public/app.html](public/app.html)); redirects unauthenticated visitors to `/` |

### Backend API Endpoints ([worker/index.js](worker/index.js), [server.mjs](server.mjs))

| Endpoint | Method(s) | Purpose |
| :--- | :--- | :--- |
| `/healthz` | `GET`, `HEAD` | Liveness check (`ok`) |
| `/api/auth/config` | `GET` | Serves public `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` runtime config |
| `/api/tasky/status` | `GET` | Reports active AI provider (`cloud` Workers AI, `local` Ollama, or `offline`) |
| `/api/tasky/upload` | `POST` | Validates, extracts text (or accepts client PDF.js/OCR text), and stores attachments in KV (`TASKY_ATTACHMENTS`, 30m TTL) or local memory |
| `/api/tasky` | `POST` | Streams Tasky AI tutor / product-expert responses via SSE (`status`, `delta`, `sources`, `action`, `done`, `error`) |
| `/api/zyra` | `POST` | Legacy Zyra AI assistant endpoint preserved for compatibility |

---

## 5. Screenshots

| Landing Page | Sign-In (Cosmic Starfield) |
| :---: | :---: |
| ![DAYORA Landing Page](documentation/screenshots/landing-desktop.png) | ![DAYORA Sign-In](documentation/screenshots/signin-dark.png) |

| Workspace Dashboard | Focus Studio |
| :---: | :---: |
| ![DAYORA Dashboard](documentation/screenshots/dashboard-dark.png) | ![DAYORA Focus Studio](documentation/screenshots/focus-studio-dark.png) |

| Tasky AI Studio (Desktop) | Tasky AI (Mobile) |
| :---: | :---: |
| ![Tasky AI Chat](documentation/screenshots/tasky-chat-dark.png) | ![Tasky Mobile](documentation/screenshots/tasky-mobile.png) |

---

## 6. Architecture Overview

DAYORA uses a **dual-runtime hybrid architecture** sharing the same frontend assets (`public/`):

```text
Browser (SPA + Workspace /app + PWA Service Worker)
   ├── Static Assets & React Islands ──► public/index.html, public/app.html, public/bundles/*
   ├── Auth Session ───────────────────► Supabase Auth (@supabase/supabase-js)
   ├── Client PDF/OCR Extraction ──────► pdfjs-dist + tesseract.js (src/tasky/tasky-pdf-client.ts)
   └── API Requests (/api/*)
          ├── Production (Cloudflare Workers) ──► worker/index.js
          │      ├── AI Inference ──────────────► env.AI (@cf/google/gemma-4-26b-a4b-it)
          │      ├── Attachments (30m TTL) ─────► env.TASKY_ATTACHMENTS (KV)
          │      ├── Product Knowledge ─────────► worker/dayora-knowledge.js
          │      └── Web Search Grounding ──────► worker/web-search.js
          └── Local Dev (Node.js) ──────────────► server.mjs (0.0.0.0:3000)
                 └── Local Inference ───────────► Ollama (http://127.0.0.1:11434, qwen2.5:7b)
```

For full data-flow diagrams and lifecycle details, see [docs/design.md](docs/design.md) and [docs/flow.md](docs/flow.md).

---

## 7. Authentication & Data Storage

- **Authentication:** Powered by Supabase Auth (`@supabase/supabase-js`). Public runtime keys (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`) are fetched from `/api/auth/config` and cached briefly in `localStorage` (`dayora.authConfig.v1`). Unauthenticated visits to `/app` redirect to `/` via `bootAuthGuard()` in [src/app-bridge.tsx](src/app-bridge.tsx).
- **Workspace Persistence:** Assignments, subjects, study planner blocks, Focus Studio durations/sessions, habits, notes, and Tasky conversation history are stored in browser `localStorage` (`taskflow.*` keys), with JSON export available in **Settings → Backup your data**.
- **Attachment Persistence:** On Cloudflare Workers, uploaded attachment extracted text is stored ephemerally in `TASKY_ATTACHMENTS` KV (`30-minute` TTL). On local `server.mjs`, attachments are stored in an in-memory `Map` with TTL cleanup.

---

## 8. Tasky AI Architecture & Capabilities

- **Production Model:** `@cf/google/gemma-4-26b-a4b-it` via Cloudflare Workers AI (`env.AI`), with optional `GEMINI_API_KEY`, `OPENAI_API_KEY`, `OPENROUTER_API_KEY`, or `TASKY_API_KEY` fallbacks.
- **Local Model:** Ollama `qwen2.5:7b` (`http://127.0.0.1:11434`) via [server.mjs](server.mjs).
- **Adaptive Academic Tutor:** Tailors structure for conceptual explanations (What/Why/How + recap), numerical problems (Givens/Formula/Substitution/Calculation/Answer), and coding/DSA (approach, code, dry run, complexity), with adaptive token budgets and SSE stream completion tracking.
- **DAYORA Product Knowledge:** [worker/dayora-knowledge.js](worker/dayora-knowledge.js) detects DAYORA-related questions and injects targeted excerpts from `docs/dayora/*.md` plus compact workspace context.
- **Web Search Grounding:** [worker/web-search.js](worker/web-search.js) triggers search only when external/current info is genuinely needed (avoiding false triggers on academic terms like "electric current").

---

## 9. PDF Extraction & OCR Support

- **Client-Side Pipeline ([src/tasky/tasky-pdf-client.ts](src/tasky/tasky-pdf-client.ts)):**
  1. Uses `pdfjs-dist` (with `/bundles/pdf.worker.min.js`) to extract selectable text page-by-page.
  2. Automatically detects scanned or low-text pages and runs `tesseract.js` OCR on rendered page canvases.
  3. Sends `clientExtractedText`, `pageCount`, and extraction metadata with the upload to `/api/tasky/upload`.
- **Server / Worker Fallback ([worker/tasky-files.js](worker/tasky-files.js)):**
  - Supports `PDF` (text-layer parser + client OCR handoff), `DOCX`, `XLSX`, `CSV`, `PPTX`, `TXT`/code files, and `Images`.
  - Enforces file size limits, MIME checks, and `422` errors when a document is corrupted or has no readable text.

---

## 10. Local Installation & Development

### Prerequisites
- Node.js (v20+ recommended; tested on v24.21.0) and npm
- Optional for local AI: [Ollama](https://ollama.com/) with `qwen2.5:7b` pulled (`ollama pull qwen2.5:7b`)
- A Supabase project (`SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`)

### Setup
```bash
# 1. Install dependencies
npm install

# 2. Configure local environment variables
cp .dev.vars.example .dev.vars
# Populate .env (for server.mjs) and .dev.vars (for Wrangler) with your Supabase keys
```

### Run Locally
```bash
# Typecheck + build frontend bundles + start server.mjs on http://localhost:3000
./node_modules/.bin/tsc --noEmit
npm run dev
```

If using local Ollama:
```bash
ollama serve
ollama pull qwen2.5:7b
```

---

## 11. Production Build & Cloudflare Deployment

```bash
# 1. Verify TypeScript & bundle production assets -> public/bundles/
./node_modules/.bin/tsc --noEmit
npm run build

# 2. Configure required Cloudflare Worker secrets (one-time)
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_PUBLISHABLE_KEY
# Optional cloud/search keys:
# npx wrangler secret put GEMINI_API_KEY
# npx wrangler secret put BRAVE_SEARCH_API_KEY

# 3. Validate bundle & bindings without deploying
npx wrangler deploy --dry-run

# 4. Deploy to Cloudflare Workers
npx wrangler deploy
```

---

## 12. Testing & Verification

Latest verified checks in this workspace:
- `./node_modules/.bin/tsc --noEmit` — **PASS**
- `npm run build` — **PASS** (`Built DAYORA bundles -> public/bundles/`)
- `npx wrangler deploy --dry-run` — **PASS**
- 8 automated Node test suites (`test_provider_fallback.mjs`, `test_dayora_knowledge.mjs`, `test_focus_studio.mjs`, `test_workers_ai.mjs`, `test_worker_phase2.mjs`, `test_worker_phase3.mjs`, `test_worker_phase4.mjs`, `test_pdf_pipeline.mjs`) — **8/8 PASS**

See [docs/testing.md](docs/testing.md) for full details and command references.

---

## 13. Known Limitations

- **Browser-Local Workspace Data:** Assignments, subjects, Focus Studio stats, and Tasky chat history live in `localStorage` rather than a multi-device Supabase Postgres table (users can export JSON backups in Settings).
- **Attachment Retention:** Uploaded documents expire after `30 minutes` in Cloudflare KV (`TASKY_ATTACHMENTS`).
- **Scanned PDFs Without Client OCR:** Raw image-only PDFs uploaded directly to the Worker without `clientExtractedText` cannot run Tesseract inside a Worker isolate and return `422`.
- **iOS/Desktop PWA Install Prompts:** Safari does not expose `beforeinstallprompt`, so macOS Safari (`File → Add to Dock…`) and iOS Safari (`Share → Add to Home Screen`) provide interactive step-by-step instructions instead of a native prompt button.
- **Repository Hosting:** No Git remote or `LICENSE` file is currently configured locally (**NEEDS INFO**).

---

## 14. Documentation Directory Index

### Core Project Documentation (`docs/`)
- [docs/Features.md](docs/Features.md) — Complete feature inventory & capabilities
- [docs/design.md](docs/design.md) — Visual design system, UI architecture & component layout
- [docs/flow.md](docs/flow.md) — Authentication, routing, Tasky streaming & PDF/OCR flows
- [docs/projectAnalysis.md](docs/projectAnalysis.md) — Technical analysis, runtime tradeoffs & security posture
- [docs/productDevelopment.md](docs/productDevelopment.md) — Phased migration & product evolution history
- [docs/testing.md](docs/testing.md) — Automated suites, build verification & live checks

### In-App Product Knowledge Base (`docs/dayora/`)
- [docs/dayora/dayora-overview.md](docs/dayora/dayora-overview.md)
- [docs/dayora/dashboard-guide.md](docs/dayora/dashboard-guide.md)
- [docs/dayora/subjects-guide.md](docs/dayora/subjects-guide.md)
- [docs/dayora/assignments-guide.md](docs/dayora/assignments-guide.md)
- [docs/dayora/focus-studio-guide.md](docs/dayora/focus-studio-guide.md)
- [docs/dayora/tasky-ai-guide.md](docs/dayora/tasky-ai-guide.md)
- [docs/dayora/settings-guide.md](docs/dayora/settings-guide.md)
- [docs/dayora/authentication-guide.md](docs/dayora/authentication-guide.md)
- [docs/dayora/feature-reference.md](docs/dayora/feature-reference.md)
- [docs/dayora/troubleshooting-guide.md](docs/dayora/troubleshooting-guide.md)

### Screenshots & Evidence (`documentation/`)
- [documentation/README.md](documentation/README.md) — Index of organized visual assets in [documentation/screenshots/](documentation/screenshots/)
