# DAYORA — Technical Project Analysis

> Architectural tradeoffs, runtime constraints, security posture, and scalability observations verified from the DAYORA codebase.

---

## 1. Dual-Runtime Parity (`worker/index.js` vs `server.mjs`)

| Dimension | Production ([worker/index.js](../worker/index.js)) | Local Development ([server.mjs](../server.mjs)) |
| :--- | :--- | :--- |
| **Runtime** | Cloudflare Workers Free | Node.js HTTP Server (`0.0.0.0:3000`) |
| **Primary AI** | Workers AI (`@cf/google/gemma-4-26b-a4b-it`) | Ollama (`qwen2.5:7b` at `127.0.0.1:11434`) |
| **Attachment Store** | Cloudflare KV (`TASKY_ATTACHMENTS`, 30m TTL) | In-memory `Map` with TTL cleanup |
| **Static Delivery** | `env.ASSETS` binding | Preloaded Brotli/Gzip in-memory cache |

**Tradeoff:** Keeping the `/api/*` JSON/SSE contracts identical lets frontend code in [public/app.html](../public/app.html) and [src/tasky/](../src/tasky/) run unchanged in both environments, at the cost of maintaining two backend entrypoints without Node-only APIs (`fs`, `child_process`) inside `worker/`.

## 2. Client-First PDF & OCR Architecture

Running Tesseract OCR inside a Cloudflare Worker Free isolate exceeds memory and CPU limits. DAYORA solves this by shifting PDF text-layer extraction (`pdfjs-dist`) and scanned-page OCR (`tesseract.js`) to the browser ([src/tasky/tasky-pdf-client.ts](../src/tasky/tasky-pdf-client.ts)), then sending `clientExtractedText` to `/api/tasky/upload`. [worker/tasky-files.js](../worker/tasky-files.js) still parses searchable PDFs, DOCX, XLSX, PPTX, and TXT natively inside Workers.

## 3. Security & Secret Hygiene

- **No Secrets in Bundles:** `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` are served dynamically via `/api/auth/config` from Worker secrets / `.env`, while private AI/search keys (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `BRAVE_SEARCH_API_KEY`) stay strictly server-side.
- **Markdown Sanitization:** AI responses rendered through `marked` + `katex` pass through `DOMPurify` ([src/tasky/tasky-markdown.ts](../src/tasky/tasky-markdown.ts)).
- **Protected Workspace Route:** `/app` is gated by `bootAuthGuard()` ([src/app-bridge.tsx](../src/app-bridge.tsx)), redirecting unauthenticated sessions to `/`.

## 4. Storage & Cost Efficiency (Cloudflare Free Plan)

- **Zero Paid Storage Required:** User records (assignments, subjects, focus sessions, notes, conversations) reside in browser `localStorage` with JSON backup export.
- **Ephemeral Attachment KV:** Uploaded document text uses Cloudflare KV (`TASKY_ATTACHMENTS`) with a `30-minute` TTL, avoiding R2 egress/storage overhead.

## 5. Identified Gaps & Future Opportunities

- **Multi-Device Sync:** Migrating `taskflow.*` `localStorage` buckets to Supabase Postgres with Row-Level Security would enable cross-device sync (currently browser-local).
- **Automated CI Workflow:** Adding a GitHub Actions pipeline to [`manthanbonde/DAYORA-Project`](https://github.com/manthanbonde/DAYORA-Project) to run `tsc --noEmit`, `npm run build`, and the 8 Node test suites on every push.
- **Google OAuth:** Currently disabled by choice; `googleEnabled` is exposed cleanly in `/api/auth/config` if re-enabled later in Supabase Dashboard.

---

**Related Docs:** [README.md](../README.md) · [design.md](design.md) · [flow.md](flow.md) · [testing.md](testing.md)
