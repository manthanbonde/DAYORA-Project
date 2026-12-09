# DAYORA Roadmap

This roadmap separates **completed** features verified in the current codebase from **in-progress** repository work and **planned** future ideas.

---

## Completed

- [x] **Public Landing, Auth & Legal Pages:** Cosmic starfield landing (`/`), Supabase email/password auth (`/signin`, `/signup`, `/reset-password`), `/privacy`, `/terms`, and protected `/app` route guard.
- [x] **Workspace Dashboard & Planning Modules:** Customizable 10-widget Dashboard, Study Planner, Calendar, Upcoming Deadlines, Progress & Analytics, and Student Toolbox.
- [x] **Bubble UI for Assignments & Subjects:** Floating `+` creation modals, edit/complete/delete bubbles, clean empty-state Subjects, and safe assignment reassignment.
- [x] **Focus Studio:** Independent custom Focus/Break duration persistence, automatic Break-to-Focus return, 6 ambient audio tracks, and live canvas visualizer.
- [x] **Tasky AI & Document Intelligence:** Streaming SSE academic tutor (Cloudflare Workers AI `@cf/google/gemma-4-26b-a4b-it` in production, Ollama `qwen2.5:7b` locally), KaTeX + `highlight.js` rendering, web search grounding, DAYORA product knowledge (`docs/dayora/`), and client/server PDF + OCR (`pdfjs-dist` + `tesseract.js`, DOCX, XLSX, PPTX, TXT).
- [x] **PWA Installability & Official Branding:** `manifest.webmanifest`, `sw.js`, **Settings → App Experience** Desktop & Mobile install cards, and official DAYORA emblem assets.
- [x] **Documentation & Repository Restoration:** Complete source restoration (`a70a0ef`), updated screenshot gallery, and Mermaid architecture/flow docs.

---

## In Progress

- [ ] **Open-Source Repository Polish:** Adding `CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md`, `ROADMAP.md`, GitHub Issue/PR templates, and GitHub Actions CI (`tsc --noEmit` + `npm run build`).
- [ ] **Repository Licensing:** Awaiting maintainer decision on the open-source `LICENSE` file.

---

## Planned

- [ ] **Committed Automated Test Suite (`tests/`):** Port the 8 local Node.js verification suites into the repository and wire a standard `npm test` script for CI execution.
- [ ] **Linting Script:** Add an ESLint/formatting check in `package.json` and `.github/workflows/ci.yml`.
- [ ] **Multi-Device Workspace Sync:** Optionally migrate `localStorage` (`taskflow.*`) workspace data to Supabase Postgres with Row-Level Security for cross-device persistence.
- [ ] **Optional OAuth Sign-In:** Re-enable Google OAuth via Supabase Dashboard configuration if desired in the future.
