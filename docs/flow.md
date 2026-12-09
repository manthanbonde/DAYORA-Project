# DAYORA — Application & Data Flows

> End-to-end request, authentication, streaming, and document-processing flows verified from source.

---

## 1. Routing & Authentication Flow

```text
Visitor requests /app
   │
   ▼
worker/index.js serves public/app.html
   │
   ▼
src/app-bridge.tsx -> bootAuthGuard()
   ├── Reads Supabase config from /api/auth/config (cached 1h in localStorage)
   ├── Calls supabase.auth.getSession()
   ├── Session missing ──► window.location.replace('/')
   └── Session valid ────► Adds html.dayora-auth-verified, unlocks workspace shell
```

- Visiting `/signin` or `/signup` while already authenticated redirects directly to `/app` ([src/App.tsx](../src/App.tsx)).
- Password recovery links (`PASSWORD_RECOVERY` auth event) navigate to `/reset-password`.

## 2. Tasky AI Chat & Streaming Flow

```text
User submits message in Tasky (auraInput / auraMiniInput)
   │
   ▼
sendAuraChat() clears draft, appends user message, opens fetch('/api/tasky', { stream: true })
   │
   ├──► Production: worker/index.js -> handleTasky()
   │       ├── Fetch attachment text from env.TASKY_ATTACHMENTS (KV)
   │       ├── Detect DAYORA product query -> inject docs from worker/dayora-knowledge.js
   │       ├── Detect external info need -> run worker/web-search.js (Brave / DuckDuckGo)
   │       └── Stream env.AI.run('@cf/google/gemma-4-26b-a4b-it', { stream: true })
   │              (fallback to non-streaming env.AI.run if stream fails)
   │
   └──► Local Dev: server.mjs -> /api/tasky
           └── Check http://127.0.0.1:11434/api/tags -> stream Ollama qwen2.5:7b NDJSON
   │
   ▼
Unified SSE Events -> Frontend Parser
   data: {"type":"status","phase":"generating","label":"..."}
   data: {"type":"sources","sources":[...]}
   data: {"type":"delta","text":"..."}
   data: {"type":"action","action":{...}}   (optional parsed tasky_action)
   data: {"type":"done","finishReason":"stop"}
```

## 3. PDF Extraction & OCR Flow

```text
User attaches PDF in Tasky
   │
   ▼
src/tasky/tasky-pdf-client.ts -> extractTaskyPdfClient(file)
   ├── Loads pdfjs-dist + /bundles/pdf.worker.min.js
   ├── Extracts text layer per page
   └── If page has insufficient text -> renders page to canvas -> runs tesseract.js OCR
   │
   ▼
POST /api/tasky/upload (multipart/form-data with file + clientExtractedText + pageCount)
   ├── Validates file size & MIME/extension
   ├── Uses clientExtractedText (or server/Worker parser for PDF/DOCX/XLSX/PPTX/TXT)
   ├── Stores extracted record (KV 30m TTL in production, Map in local server.mjs)
   └── Returns { ok: true, files: [{ id, name, ext, size, pageCount, charCount }] }
   │
   ▼
Subsequent POST /api/tasky passes attachmentIds -> injects extracted pages into model context
```

## 4. Focus Studio Timer Flow

- Custom durations (`focusDurationSec`, `breakDurationSec`) are saved in `localStorage` via [src/focus/focus-store.ts](../src/focus/focus-store.ts).
- Starting, pausing, resuming, or resetting never overwrites the other mode's configured duration.
- When a **Break** countdown reaches `0`, the store records completion, automatically switches to **Focus** mode, resets `remainingSec` to `focusDurationSec`, and triggers the `"Break completed — back to focus"` notification.

## 5. PWA Installation Flow

- `<head>` in [public/app.html](../public/app.html) and [public/index.html](../public/index.html) registers `/sw.js` and captures `beforeinstallprompt` (`window.__dayoraInstallPrompt`) without consuming it automatically.
- **Settings → App Experience** renders two always-visible cards (**Install DAYORA on Desktop** and **Install DAYORA on Mobile**) with `Install DAYORA` (native prompt), `Open Installation Instructions` (macOS Safari `File → Add to Dock…` / desktop fallbacks), or `How to Install` (iOS Safari `Share → Add to Home Screen` / Android guidance).
