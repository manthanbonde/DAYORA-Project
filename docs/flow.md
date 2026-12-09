# DAYORA — Application & Data Flows

> End-to-end routing, authentication, Tasky AI streaming, PDF/OCR extraction, Focus Studio timer, and PWA installation flows verified from source.

---

## 1. Routing & Authentication Flow

```mermaid
flowchart TD
  Req["Visitor requests /app"] --> Worker["worker/index.js serves public/app.html"]
  Worker --> Guard["src/app-bridge.tsx -> bootAuthGuard()"]
  Guard --> Config["Fetch /api/auth/config (cached 1h in localStorage)"]
  Config --> Session["supabase.auth.getSession()"]
  Session -->|Missing| Redirect["window.location.replace('/')"]
  Session -->|Valid| Unlock["Add html.dayora-auth-verified & mount workspace"]
```

- Visiting `/signin` or `/signup` while already authenticated redirects directly to `/app` ([src/App.tsx](../src/App.tsx)).
- Password recovery links (`PASSWORD_RECOVERY` auth event) route to `/reset-password`.

---

## 2. Tasky AI Chat & Streaming Flow

```mermaid
sequenceDiagram
  participant Browser as Browser (Tasky UI)
  participant Worker as Cloudflare Worker (/api/tasky)
  participant Local as Local Node (server.mjs)
  participant KV as TASKY_ATTACHMENTS KV
  participant AI as Workers AI / Ollama

  Browser->>Browser: sendAuraChat() clears draft & appends message
  alt Production (Cloudflare Workers)
    Browser->>Worker: POST /api/tasky (stream: true)
    Worker->>KV: Fetch attachment text by attachmentIds
    Worker->>Worker: Inject DAYORA docs (dayora-knowledge.js) / web search
    Worker->>AI: env.AI.run('@cf/google/gemma-4-26b-a4b-it', { stream: true })
    AI-->>Worker: Native SSE frames (or non-streaming fallback)
    Worker-->>Browser: SSE (status, sources, delta, action, done)
  else Local Dev (Node.js)
    Browser->>Local: POST /api/tasky (stream: true)
    Local->>AI: Stream Ollama qwen2.5:7b NDJSON (127.0.0.1:11434)
    AI-->>Local: Token stream
    Local-->>Browser: Unified SSE events
  end
```

---

## 3. PDF Extraction & OCR Upload Flow

```mermaid
flowchart TD
  Attach["User attaches PDF in Tasky"] --> Client["src/tasky/tasky-pdf-client.ts -> extractTaskyPdfClient()"]
  Client --> TextLayer["pdfjs-dist + /bundles/pdf.worker.min.js extracts text layer"]
  TextLayer --> Check{"Page text sufficient?"}
  Check -->|Yes| Merge["Append Page N text"]
  Check -->|No / Scanned| OCR["Render page to canvas -> tesseract.js OCR"]
  OCR --> Merge
  Merge --> Upload["POST /api/tasky/upload (file + clientExtractedText + pageCount)"]
  Upload --> Store["Store in TASKY_ATTACHMENTS KV (30m TTL) or local Map"]
  Store --> Return["Return { ok: true, files: [{ id, name, ext, size, pageCount, charCount }] }"]
```

- Non-PDF formats (`DOCX`, `XLSX`, `CSV`, `PPTX`, `TXT`/code, and `Images`) are validated and parsed in [worker/tasky-files.js](../worker/tasky-files.js) and [server.mjs](../server.mjs).

---

## 4. Focus Studio Timer State Flow

```mermaid
stateDiagram-v2
  [*] --> FocusReady: Load focusDurationSec from localStorage
  FocusReady --> FocusRunning: Start
  FocusRunning --> FocusPaused: Pause
  FocusPaused --> FocusRunning: Resume
  FocusRunning --> BreakReady: Complete / Manual Switch to Break
  BreakReady --> BreakRunning: Start Break
  BreakRunning --> BreakPaused: Pause
  BreakPaused --> BreakRunning: Resume
  BreakRunning --> FocusReady: Break reaches 0 (auto-reset + "Break completed — back to focus")
```

- Starting, pausing, resuming, or resetting never overwrites the other mode's configured duration ([src/focus/focus-store.ts](../src/focus/focus-store.ts)).

---

## 5. PWA Installation Flow

- `<head>` in [public/app.html](../public/app.html) and [public/index.html](../public/index.html) registers `/sw.js` and captures `beforeinstallprompt` (`window.__dayoraInstallPrompt`) without consuming it automatically.
- **Settings → App Experience** renders two always-visible cards (**Install DAYORA on Desktop** and **Install DAYORA on Mobile**) with `Install DAYORA` (native prompt), `Open Installation Instructions` (macOS Safari `File → Add to Dock…` / desktop fallbacks), or `How to Install` (iOS Safari `Share → Add to Home Screen` / Android guidance), plus standalone `Installed` detection.

---

**Related Docs:** [README.md](../README.md) · [design.md](design.md) · [projectAnalysis.md](projectAnalysis.md) · [testing.md](testing.md)
