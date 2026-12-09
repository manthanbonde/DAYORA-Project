<div align="center">
  <img src="public/assets/brand/dayora-logo.png" alt="DAYORA Logo" width="88" height="88" />
  <h1>DAYORA</h1>
  <p><strong>Personal Academic Workspace, Focus Studio &amp; Tasky AI Tutor</strong></p>
  <p><em>Learn · Plan · Grow</em></p>
  <p>
    <a href="https://github.com/manthanbonde/DAYORA-Project/actions/workflows/ci.yml">
      <img src="https://github.com/manthanbonde/DAYORA-Project/actions/workflows/ci.yml/badge.svg" alt="CI Status" />
    </a>
  </p>
  <p>
    <a href="https://dayora.manthanbonde6.workers.dev">Live Production App</a> •
    <a href="https://github.com/manthanbonde/DAYORA-Project">GitHub Repository</a> •
    <a href="#table-of-contents">Table of Contents</a> •
    <a href="#screenshot-gallery">Screenshots</a> •
    <a href="CONTRIBUTING.md">Contributing</a>
  </p>
</div>

---

## Project Identity

| Attribute | Details |
| :--- | :--- |
| **Product** | DAYORA |
| **Tagline** | *Learn · Plan · Grow* |
| **Creator** | Manthan |
| **Programme** | B.Tech First Year |
| **Institution** | Mirai School of Technology |
| **Live Production URL** | [https://dayora.manthanbonde6.workers.dev](https://dayora.manthanbonde6.workers.dev) |
| **GitHub Repository** | [https://github.com/manthanbonde/DAYORA-Project](https://github.com/manthanbonde/DAYORA-Project) |
| **Production Runtime** | Cloudflare Workers (`dayora`) + Workers AI + KV + Static Assets |
| **Local Dev Runtime** | Node.js ([server.mjs](server.mjs)) + Ollama (`qwen2.5:7b`) |
| **License** | **NEEDS INFO** *(no `LICENSE` file in repository yet)* |

---

## Table of Contents

1. [Problem Statement & Vision](#1-problem-statement--vision)
2. [Major Features](#2-major-features)
3. [Screenshot Gallery](#3-screenshot-gallery)
4. [Technology Stack](#4-technology-stack)
5. [Architecture & Data Flow](#5-architecture--data-flow)
6. [Design System](#6-design-system)
7. [Application Routes & API Endpoints](#7-application-routes--api-endpoints)
8. [Local Setup & Cloudflare Deployment](#8-local-setup--cloudflare-deployment)
9. [Testing & Known Limitations](#9-testing--known-limitations)
10. [Contributing, Security & Roadmap](#10-contributing-security--roadmap)
11. [Documentation Index](#11-documentation-index)

---

## 1. Problem Statement & Vision

Students frequently fragment their academic workflow across separate tools—a to-do list for assignments, a standalone Pomodoro app for focus sessions, a calendar for deadlines, and external AI tabs for studying or reading course PDFs.

**DAYORA** brings these workflows together in one fast, installable (PWA) academic workspace:
- **Organize coursework** across **Subjects**, **All Assignments**, **Upcoming Deadlines**, **Study Planner**, **Calendar**, and **Progress & Analytics**.
- **Stay in deep work** inside **Focus Studio** with independent custom Focus/Break timers, automatic Break-to-Focus transitions, ambient study audio, and a live audio visualizer.
- **Learn with Tasky AI**, a streaming academic tutor and built-in DAYORA product expert featuring KaTeX math rendering, syntax-highlighted code, optional web search grounding, and client/server **PDF + OCR** document understanding.

---

## 2. Major Features

| Module | Key Capabilities | Primary Source |
| :--- | :--- | :--- |
| **Landing & Legal** | Cosmic starfield hero (`GravityStarsBackground`), CTA routing (`/signup`, `/signin`), Privacy & Terms | [src/pages/LandingPage.tsx](src/pages/LandingPage.tsx), [src/pages/LegalPages.tsx](src/pages/LegalPages.tsx) |
| **Authentication** | Supabase email/password sign-in, sign-up, password reset, session restoration, protected `/app` route guard | [src/pages/AuthPages.tsx](src/pages/AuthPages.tsx), [src/lib/supabase.ts](src/lib/supabase.ts) |
| **Dashboard** | Greeting banner, workload & status summaries, customizable widget grid, global search, quick actions | [public/app.html](public/app.html) |
| **Subjects (Bubble UI)** | Clean empty state (no forced defaults), floating `+` add modal, icon & color pickers, edit/delete modals, safe assignment reassignment | [public/app.html](public/app.html), [src/styles/subjects-bubble.css](src/styles/subjects-bubble.css) |
| **Assignments (Bubble UI)** | Floating `+` add modal, pencil edit bubble, circular check complete/reopen bubble, trash delete confirmation, priority/status filters & sorting | [public/app.html](public/app.html), [src/styles/assignments-bubble.css](src/styles/assignments-bubble.css) |
| **Study Planner & Calendar** | Daily study blocks, weekly overview strip, study ideas, Month/Day calendar views with deadline indicators | [public/app.html](public/app.html) |
| **Focus Studio** | Independent custom `focusDurationSec` / `breakDurationSec` persistence, Start/Pause/Resume/Reset, manual & auto Break→Focus return, 6 ambient tracks + canvas visualizer | [src/focus/FocusStudio.tsx](src/focus/FocusStudio.tsx), [src/focus/focus-store.ts](src/focus/focus-store.ts) |
| **Progress & Analytics** | Completion rate, completed count, focus time, weekly activity chart, subject progress breakdown | [public/app.html](public/app.html) |
| **Student Toolbox** | Multi-tab workspace utilities for academic notes, saved resources, grade tracking, and calculator | [public/app.html](public/app.html) |
| **Tasky AI Studio & Dock** | Full-page Tasky workspace & floating dock, streaming SSE answers, KaTeX math & `highlight.js` code blocks, searchable sidebar, delete-chat confirmation, PDF/OCR & office doc uploads | [src/tasky/TaskySidebar.tsx](src/tasky/TaskySidebar.tsx), [src/tasky/tasky-pdf-client.ts](src/tasky/tasky-pdf-client.ts), [worker/index.js](worker/index.js) |
| **Settings & PWA Install** | Light/Dark theme toggle, notifications & sound cues, JSON backup export, **App Experience** Desktop & Mobile install cards (`beforeinstallprompt`, macOS Safari, iOS Safari, Android) | [public/app.html](public/app.html), [public/manifest.webmanifest](public/manifest.webmanifest), [public/sw.js](public/sw.js) |

Detailed feature specifications and user workflows live in [docs/Features.md](docs/Features.md).

---

## 3. Screenshot Gallery

> All 14 screenshots below are stored in [`documentation/screenshots/`](documentation/screenshots/).

### Brand & Authentication
| Public Landing Page | Cosmic Sign-In Page |
| :---: | :---: |
| ![DAYORA Landing Page](documentation/screenshots/landing-desktop.png) | ![DAYORA Sign-In Page](documentation/screenshots/signin-dark.png) |

### Core Workspace Modules
| Dashboard | All Assignments (Bubble UI) | Subjects (Bubble UI) |
| :---: | :---: | :---: |
| ![Dashboard](documentation/screenshots/01-dashboard.png) | ![All Assignments](documentation/screenshots/02-all-assignments.png) | ![Subjects](documentation/screenshots/03-subjects.png) |

| Study Planner | Focus Studio | Upcoming Deadlines |
| :---: | :---: | :---: |
| ![Study Planner](documentation/screenshots/04-study-planner.png) | ![Focus Studio](documentation/screenshots/05-focus-studio.png) | ![Upcoming Deadlines](documentation/screenshots/06-upcoming-deadlines.png) |

| Calendar | Progress & Analytics | Settings & App Experience |
| :---: | :---: | :---: |
| ![Calendar](documentation/screenshots/07-calendar.png) | ![Progress and Analytics](documentation/screenshots/08-progress-analytics.png) | ![Settings](documentation/screenshots/09-settings.png) |

### Tasky AI Tutor & Document Intelligence
| Daily Planning Response | Mathematics (KaTeX) Explanation | PDF Document Understanding |
| :---: | :---: | :---: |
| ![Tasky Daily Planning](documentation/screenshots/10-tasky-daily-planning.png) | ![Tasky Mathematics](documentation/screenshots/11-tasky-mathematics.png) | ![Tasky PDF Understanding](documentation/screenshots/12-tasky-pdf-understanding.png) |

---

## 4. Technology Stack

Verified directly from [package.json](package.json), [scripts/build.mjs](scripts/build.mjs), [wrangler.toml](wrangler.toml), [worker/index.js](worker/index.js), and [server.mjs](server.mjs):

- **Frontend & Motion:** React 19 (`react`, `react-dom`), TypeScript 6, Motion (`motion`), `@animate-ui/react`, custom CSS + glassmorphism
- **Bundling:** `esbuild` via [scripts/build.mjs](scripts/build.mjs) (ESM code-splitting into `public/bundles/`)
- **Markdown, Math & Security:** `marked`, `dompurify`, `highlight.js`, `katex`
- **Document Processing & OCR:** `pdfjs-dist` (`/bundles/pdf.worker.min.js`), `tesseract.js`, `pdf-parse`, `mammoth` (DOCX), `xlsx` (XLSX/CSV), `jszip` (DOCX/PPTX XML extraction)
- **Authentication:** `@supabase/supabase-js` (Supabase Auth)
- **Production Edge Stack:** Cloudflare Workers (`worker/index.js`), Cloudflare Workers AI (`@cf/google/gemma-4-26b-a4b-it`), Cloudflare KV (`TASKY_ATTACHMENTS`, 30m TTL), Cloudflare Static Assets (`env.ASSETS`)
- **Local Dev Stack:** Node.js HTTP server ([server.mjs](server.mjs)) + Ollama (`qwen2.5:7b` at `http://127.0.0.1:11434`)

---

## 5. Architecture & Data Flow

DAYORA uses a **dual-runtime hybrid architecture** sharing identical frontend assets (`public/`) and API contracts (`/api/*`) across Cloudflare Workers in production and Node.js + Ollama locally:

```mermaid
flowchart LR
  Browser["Browser SPA + Workspace (/app) + PWA"]
  Supa["Supabase Auth"]
  Edge["Cloudflare Worker (worker/index.js)"]
  WAI["Workers AI (@cf/google/gemma-4-26b-a4b-it)"]
  KV["KV: TASKY_ATTACHMENTS (30m TTL)"]
  Local["Local Node Server (server.mjs)"]
  Ollama["Ollama (qwen2.5:7b)"]

  Browser -->|"Auth & Session"| Supa
  Browser -->|"Production /api/*"| Edge
  Edge -->|"env.AI"| WAI
  Edge -->|"Uploads"| KV
  Browser -->|"Local Dev /api/*"| Local
  Local -->|"127.0.0.1:11434"| Ollama
```

### Tasky AI Request & PDF/OCR Flow

```mermaid
sequenceDiagram
  participant U as User Browser
  participant PDF as tasky-pdf-client.ts
  participant API as Worker / server.mjs
  participant KV as TASKY_ATTACHMENTS KV
  participant AI as Workers AI / Ollama

  U->>PDF: Attach PDF
  PDF->>PDF: pdfjs-dist text extraction + tesseract.js OCR
  PDF->>API: POST /api/tasky/upload (file + clientExtractedText)
  API->>KV: Store extracted text (30m TTL)
  API-->>U: attachmentIds + pageCount
  U->>API: POST /api/tasky (prompt + attachmentIds)
  API->>KV: Load attachment context
  API->>AI: Stream inference (with product knowledge / web search)
  AI-->>U: SSE (status, sources, delta, action, done)
```

For full route guards, Focus Studio state transitions, and PWA install flows, see [docs/flow.md](docs/flow.md) and [docs/projectAnalysis.md](docs/projectAnalysis.md).

---

## 6. Design System

DAYORA pairs a **cosmic deep-space dark theme** with a **crisp high-contrast light mode**:

- **Color Palette:** Deep black auth/landing backdrop (`#050505`), navy workspace surfaces (`#090F1A`, `#0b1424`), electric-blue/cyan accents (`#38bdf8`, `#35C5D5`), and light mode slate (`#F8FAFC` / `#172B3A`).
- **Typography:** `Inter` for clean UI readability, `DM Serif Display` for editorial headlines, and monospace fonts for code blocks and technical output.
- **Bubble UI:** Rounded floating `+` creation buttons, pencil edit bubbles, circular check completion bubbles, and trash delete confirmation bubbles paired with translucent glassmorphism modals.
- **Official Logo & Icons:** Centered around the official DAYORA emblem (`public/assets/brand/dayora-logo.png`, `object-fit: contain`, `9px` radius) with matching favicon, Apple touch icon, and `192×192` / `512×512` PWA icons.
- **Responsive Layout & Motion:** Mobile-friendly sidebar drawers, responsive grids, `280ms` route fade transitions, and `@media (prefers-reduced-motion: reduce)` guards across animations.

For exact CSS variables, component specs, and layout details, see [docs/design.md](docs/design.md).

---

## 7. Application Routes & API Endpoints

| Route / Endpoint | Method(s) | Purpose |
| :--- | :--- | :--- |
| `/` | `GET` | Public landing page |
| `/signin`, `/signup`, `/reset-password` | `GET` | Supabase authentication & password recovery views |
| `/privacy`, `/terms` | `GET` | Legal & privacy pages |
| `/app` | `GET` | Protected DAYORA workspace (redirects unauthenticated visitors to `/`) |
| `/healthz` | `GET`, `HEAD` | Worker/server liveness check (`ok`) |
| `/api/auth/config` | `GET` | Serves public `SUPABASE_URL` & `SUPABASE_PUBLISHABLE_KEY` runtime config |
| `/api/tasky/status` | `GET` | Reports active AI provider (`cloud` Workers AI, `local` Ollama, or `offline`) |
| `/api/tasky/upload` | `POST` | Validates, extracts/stores uploaded documents (`PDF`, `DOCX`, `XLSX`, `CSV`, `PPTX`, `TXT`, `Images`) |
| `/api/tasky` | `POST` | Streams Tasky AI academic tutor & DAYORA product-expert responses via SSE |
| `/api/zyra` | `POST` | Preserved Zyra AI compatibility endpoint |

---

## 8. Local Setup & Cloudflare Deployment

### Local Development
1. **Prerequisites:** Node.js `v20+` (tested on `v24.21.0`), a Supabase project (`SUPABASE_URL` & `SUPABASE_PUBLISHABLE_KEY`), and optional [Ollama](https://ollama.com/) (`qwen2.5:7b`).
2. **Install & Configure:**
   ```bash
   npm install
   cp .dev.vars.example .dev.vars
   # Add your Supabase credentials to .env (for server.mjs) and .dev.vars (for Wrangler)
   ```
3. **Run Locally:**
   ```bash
   ./node_modules/.bin/tsc --noEmit
   npm run dev
   ```
   Opens DAYORA at `http://localhost:3000`. If using local Ollama, run `ollama serve` and `ollama pull qwen2.5:7b`.

### Production Deployment (Cloudflare Workers)
```bash
# 1. Typecheck and build frontend bundles -> public/bundles/
./node_modules/.bin/tsc --noEmit
npm run build

# 2. Configure Worker secrets (one-time)
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_PUBLISHABLE_KEY
# Optional: GEMINI_API_KEY, OPENAI_API_KEY, BRAVE_SEARCH_API_KEY

# 3. Validate bundle & bindings without deploying
npx wrangler deploy --dry-run

# 4. Deploy to Cloudflare Workers
npx wrangler deploy
```

---

## 9. Testing & Known Limitations

### Verified Checks
- `./node_modules/.bin/tsc --noEmit` — **PASS**
- `npm run build` — **PASS** (`Built DAYORA bundles -> public/bundles/`)
- `npx wrangler deploy --dry-run` — **PASS** (`AI`, `ASSETS`, and `TASKY_ATTACHMENTS` KV bindings verified)
- **8 Automated Node Test Suites** (`test_provider_fallback.mjs`, `test_dayora_knowledge.mjs`, `test_focus_studio.mjs`, `test_workers_ai.mjs`, `test_worker_phase2.mjs`, `test_worker_phase3.mjs`, `test_worker_phase4.mjs`, `test_pdf_pipeline.mjs`) — **8/8 PASS** (details in [docs/testing.md](docs/testing.md))

### Known Limitations
- **Browser-Local Workspace Data:** Assignments, subjects, Focus Studio stats, and Tasky chat history are stored in browser `localStorage` (`taskflow.*`), with manual JSON export in **Settings → Backup your data**.
- **Attachment TTL:** Uploaded document extractions expire after `30 minutes` in Cloudflare KV (`TASKY_ATTACHMENTS`).
- **Worker-Only Scanned PDFs:** Scanned image-only PDFs require client-side `tesseract.js` OCR in the browser; raw scanned uploads without `clientExtractedText` return `422` in Worker isolates.
- **Safari PWA Install:** Safari does not expose `beforeinstallprompt`, so macOS Safari (`File → Add to Dock…`) and iOS Safari (`Share → Add to Home Screen`) provide guided step-by-step instructions instead of a native prompt button.

---

## 10. Contributing, Security & Roadmap

- **Contributing:** See [CONTRIBUTING.md](CONTRIBUTING.md) for local environment setup, verified commands (`npm ci`, `./node_modules/.bin/tsc --noEmit`, `npm run build`, `npm run dev`), branch/commit conventions, and pull request guidelines.
- **Security:** Please report vulnerabilities responsibly by following [SECURITY.md](SECURITY.md). Never post `.env`, `.dev.vars`, tokens, or private data in public issues.
- **Changelog & Roadmap:** Track project milestones in [CHANGELOG.md](CHANGELOG.md) and upcoming work in [ROADMAP.md](ROADMAP.md).
- **License:** Pending maintainer approval (no `LICENSE` file is currently present).

---

## 11. Documentation Index

### Architecture & Engineering Docs (`docs/`)
- [docs/Features.md](docs/Features.md) — Complete feature inventory & module capabilities
- [docs/design.md](docs/design.md) — Color palette, typography, Bubble UI, logo & responsive design system
- [docs/flow.md](docs/flow.md) — Mermaid diagrams for routing, Tasky streaming, PDF/OCR & Focus Studio
- [docs/projectAnalysis.md](docs/projectAnalysis.md) — Dual-runtime tradeoffs, security posture & scalability analysis
- [docs/productDevelopment.md](docs/productDevelopment.md) — Phased migration & product evolution log
- [docs/testing.md](docs/testing.md) — Build checks, automated test suites & live production verification

### In-App Tasky Knowledge Base (`docs/dayora/`)
- [dayora-overview.md](docs/dayora/dayora-overview.md) · [dashboard-guide.md](docs/dayora/dashboard-guide.md) · [subjects-guide.md](docs/dayora/subjects-guide.md) · [assignments-guide.md](docs/dayora/assignments-guide.md) · [focus-studio-guide.md](docs/dayora/focus-studio-guide.md) · [tasky-ai-guide.md](docs/dayora/tasky-ai-guide.md) · [settings-guide.md](docs/dayora/settings-guide.md) · [authentication-guide.md](docs/dayora/authentication-guide.md) · [feature-reference.md](docs/dayora/feature-reference.md) · [troubleshooting-guide.md](docs/dayora/troubleshooting-guide.md)

### Visual Assets & Wireframes
- [documentation/README.md](documentation/README.md) — Visual evidence & screenshot gallery index ([`documentation/screenshots/`](documentation/screenshots/))
- [DAYORA Wireframe.pdf](DAYORA%20Wireframe.pdf) — Original project wireframe specification

### Repository Governance
- [CONTRIBUTING.md](CONTRIBUTING.md) · [SECURITY.md](SECURITY.md) · [CHANGELOG.md](CHANGELOG.md) · [ROADMAP.md](ROADMAP.md)
