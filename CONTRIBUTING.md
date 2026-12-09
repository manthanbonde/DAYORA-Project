# Contributing to DAYORA

Thank you for your interest in contributing to **DAYORA** — a personal academic workspace, Focus Studio, and Tasky AI tutor built for students.

---

## Project Overview

DAYORA combines:
- **Frontend Workspace & Landing Pages:** React 19, TypeScript 6, Motion, and custom CSS/Bubble UI bundled via `esbuild` (`scripts/build.mjs`) into `public/bundles/`.
- **Production Edge Backend:** Cloudflare Workers (`worker/index.js`), Workers AI (`@cf/google/gemma-4-26b-a4b-it`), Cloudflare KV (`TASKY_ATTACHMENTS`), and Static Assets (`env.ASSETS`).
- **Local Development Backend:** Node.js HTTP server (`server.mjs`) with optional local Ollama (`qwen2.5:7b` at `http://127.0.0.1:11434`).
- **Authentication:** Supabase Auth (`@supabase/supabase-js`).

---

## Development Environment Setup

### Prerequisites
- **Node.js:** v20+ recommended (verified on Node.js `v24.21.0`, npm `11.19.0`)
- **Supabase Project:** Required for authentication (`SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`)
- **Optional Local AI:** [Ollama](https://ollama.com/) with `qwen2.5:7b` pulled (`ollama pull qwen2.5:7b`)

### Installation
```bash
git clone https://github.com/manthanbonde/DAYORA-Project.git
cd DAYORA-Project
npm ci
```

### Environment Configuration
Never commit `.env`, `.dev.vars`, or any API keys.
```bash
cp .dev.vars.example .dev.vars
# Populate .dev.vars (for Wrangler) and .env (for server.mjs) locally with your own keys
```

### Local Development Commands
Verified scripts from `package.json`:
```bash
# TypeScript static type check
./node_modules/.bin/tsc --noEmit

# Build frontend bundles into public/bundles/
npm run build

# Build and start local Node.js server on http://localhost:3000
npm run dev

# Start local Node.js server without rebuilding
npm start
```

---

## Branch & Commit Conventions

### Branch Naming
Use descriptive, lowercase, hyphenated branch names:
- `feat/<short-description>` — new features or UI enhancements
- `fix/<short-description>` — bug fixes
- `docs/<short-description>` — documentation updates
- `chore/<short-description>` — tooling, CI, or maintenance tasks

### Commit Messages
Follow a clear Conventional Commits style:
- `feat: ...` — user-facing feature additions
- `fix: ...` — bug fixes
- `docs: ...` — documentation changes
- `chore: ...` — build, CI, or repository maintenance

---

## Code Quality & Testing Requirements

Before opening a pull request:
1. Run TypeScript type checks with zero errors:
   ```bash
   ./node_modules/.bin/tsc --noEmit
   ```
2. Run the production bundle build:
   ```bash
   npm run build
   ```
3. Verify your changes locally via `npm run dev` (including desktop and mobile viewports when touching UI).
4. Keep Worker code (`worker/`) free of Node.js-only APIs (`fs`, `child_process`, etc.) so Cloudflare Workers compatibility is preserved.
5. Keep changes focused, avoid duplicating logic, and never commit secrets or generated build artifacts (`public/bundles/`, `.wrangler/`, `node_modules/`).

> **Note:** `package.json` does not currently define `lint` or `test` npm scripts. Automated checks run `./node_modules/.bin/tsc --noEmit` and `npm run build` in GitHub Actions CI.

---

## Pull Request Guidelines

1. Sync your branch with `main` before opening a PR.
2. Complete all sections of the Pull Request template (`.github/PULL_REQUEST_TEMPLATE.md`).
3. Include screenshots for UI changes and note any breaking changes or security considerations.
4. Confirm CI checks pass on your pull request before requesting review.
