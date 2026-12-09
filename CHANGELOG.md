# Changelog

All notable milestones in **DAYORA** are documented in this file. The format is inspired by [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

> **Note:** Exact historical dates for early local prototype commits prior to GitHub repository initialization are marked as unknown where not recorded in Git history.

---

## [Unreleased]

### Added
- Repository contribution, security, roadmap, and changelog documentation (`CONTRIBUTING.md`, `SECURITY.md`, `ROADMAP.md`, `CHANGELOG.md`).
- GitHub Issue and Pull Request templates (`.github/ISSUE_TEMPLATE/`, `.github/PULL_REQUEST_TEMPLATE.md`).
- GitHub Actions CI workflow (`.github/workflows/ci.yml`) running `npm ci`, TypeScript type checks (`tsc --noEmit`), and production bundling (`npm run build`).

---

## GitHub Repository & Visual Documentation (`2026-12-09`)

### Added
- Restored complete DAYORA application source code, `worker/`, `src/`, `public/`, `scripts/`, and assets to `main` (commit `a70a0ef`).
- Upgraded `README.md`, `docs/`, and `documentation/` with Mermaid architecture/flow diagrams and 14 verified UI screenshots in `documentation/screenshots/` (commit `6cdc0b2`).

---

## Core DAYORA Platform (Historical Local Milestones — Dates Unknown Prior to Git Init)

### Added
- **Initial Foundation & Workspace Shell:** Public landing page (`GravityStarsBackground`), legal pages (`/privacy`, `/terms`), and `/app` workspace (`Dashboard`, `Study Planner`, `Calendar`, `Progress & Analytics`, `Student Toolbox`, `Settings`).
- **Supabase Authentication & Route Protection:** Email/password sign-in, sign-up, password reset, `CosmicStarfieldBackdrop` auth UI, smooth `280ms` fade transitions, and `/app` session guard (`bootAuthGuard()`).
- **Assignments & Subjects Bubble UI:** Glassmorphism creation/edit/delete modals, floating `+` action bubbles, circular completion toggles, empty-state Subjects without forced defaults, and safe assignment reassignment.
- **Focus Studio:** Independent custom `focusDurationSec` and `breakDurationSec` persistence, Start/Pause/Resume/Reset controls, automatic Break-to-Focus return, 6 bundled ambient `.m4a` tracks, and live canvas audio visualizer.
- **Cloudflare Workers & Tasky AI:** Dual-runtime backend (`worker/index.js` with Workers AI `@cf/google/gemma-4-26b-a4b-it` and local `server.mjs` with Ollama `qwen2.5:7b`), SSE streaming, KaTeX math + `highlight.js` rendering, web search grounding (`worker/web-search.js`), and 10 in-app product guides (`docs/dayora/`).
- **PDF Extraction & OCR:** Client-side `pdfjs-dist` text extraction and `tesseract.js` OCR for scanned pages (`src/tasky/tasky-pdf-client.ts`), plus Worker/server parsing for DOCX, XLSX, CSV, PPTX, TXT/code, and images backed by `TASKY_ATTACHMENTS` KV (`30m` TTL).
- **PWA & Official Branding:** Web App Manifest (`public/manifest.webmanifest`), service worker (`public/sw.js`), two-card **Settings → App Experience** Desktop/Mobile install UI, redesigned Tasky **Delete Chat** confirmation modal, and official DAYORA emblem assets (`public/assets/brand/`).
