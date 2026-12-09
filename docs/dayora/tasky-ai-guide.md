# Tasky AI Guide

## Starting a Conversation & Asking Questions
- Click the floating **Tasky** button at the bottom-right of any workspace page (or press **`⌘/Ctrl + K`**) to open the Tasky dock, or expand it to the full **Tasky** workspace.
- Type your question in the message box and press **Enter** (or **Shift+Enter** for a new line) or click **Send**.
- Tasky streams responses in real time and supports follow-up questions using your conversation history.
- Use **Copy**, **Regenerate**, or **Retry** (on error) beneath assistant messages.
- Manage conversations in the sidebar: **New conversation**, search chats, **Rename**, **Archive**, **Delete**, or **Clear all history**.
- Click **Study preferences** (`⚙ Study preferences`) to set preferred study hours, session length, break length, daily hours, and goals.

## File Attachments, PDFs & OCR
- **Supported formats:** PDF, Word (`.docx`, `.doc`, `.rtf`), Excel/CSV (`.xlsx`, `.xls`, `.csv`), PowerPoint (`.pptx`, `.ppt`), images (`.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`, `.bmp`), and plain text/code files (up to **6 files** per message, **15 MB** per file, **35 MB** total).
- **How to upload a PDF:**
  1. Click the **Attach** bubble (paperclip) in the Tasky composer or drag and drop / paste a file.
  2. For PDFs, DAYORA runs browser-side **PDF.js** text extraction page by page (`Opening PDF…` → `Extracting text…`) and automatically runs **Tesseract OCR** (`Running OCR…`) on scanned or low-text pages (up to 30 pages).
  3. Wait until the attachment chip displays **`<N> pages · Ready`** (or **`OCR · Ready`**) before sending.
- **Asking page-specific questions:** Extracted PDF text preserves page markers (`--- Page 1 ---`, `--- Page 2 ---`, etc.), so you can ask *"Summarize Page 2"* or *"Explain the formula on Page 4"*.

## AI Modes & Troubleshooting
- **Production (Cloudflare Workers):** Uses Cloudflare Workers AI (`@cf/google/gemma-4-26b-a4b-it`), with optional Gemini/OpenAI fallback if configured.
- **Local development (Node.js):** Uses local Ollama (`qwen2.5:7b`) when `AI_PROVIDER=ollama` and `ollama serve` is running.
- The active provider badge appears at the top of Tasky (`Cloud AI — Workers AI` or `Local AI — Ollama`).
- **If an upload fails:** Corrupted, empty, password-protected, or unreadable PDFs show a red error state on the chip instead of `Ready`. Click **↻ (Retry)** or remove the chip with **×** and upload a readable file.
- **If Tasky does not respond:** Check the provider status pill, click **Stop** if stuck, and click **Retry** or **Regenerate**.
