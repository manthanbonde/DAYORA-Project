# Troubleshooting Guide

## PDF Upload & Reading Issues
- **PDF fails with an error on the chip (`Failed` / `Could not extract readable text`):**
  - The PDF may be corrupted, empty, password-protected, or contain illegible scans. Remove the chip (`×`), verify the PDF opens normally on your device, and re-upload.
- **PDF stays in `Extracting text…` or `Running OCR…`:**
  - Large or scanned PDFs (up to 30 pages) run PDF.js and Tesseract OCR in your browser before uploading. Wait until the chip shows **`<N> pages · Ready`** before clicking Send.
- **Tasky cannot answer about a specific page:**
  - Ask with the page number (e.g., *"What is on Page 2?"*). If a page was unreadable during OCR, Tasky will tell you rather than guessing.

## Focus Studio Timer Issues
- **Break ended and I want to get back to Focus:**
  - When a Break timer reaches `00:00`, DAYORA automatically switches back to **Focus** mode, resets the clock to your configured Focus duration, and shows **"Break completed — back to focus"**. You can also click **Focus** at the top or **Back to Focus** at any time.
- **Custom duration didn't apply:**
  - Click **Custom**, type your minutes (1–180), and click **Apply** (or press **Enter**). Durations cannot be edited while the timer is actively running—click **Pause** or **Reset** first.

## Assignments & Subjects Issues
- **Cannot remove a subject:**
  - If assignments are linked to that subject, select a replacement subject in **Reassign assignments to** and click **Reassign & Remove**. If no other subject exists, create another subject first so assignments are never orphaned.
- **Missing assignments after switching devices:**
  - Workspace data is stored in your browser's `localStorage` on each device (not cloud-synced across separate devices). Use **Settings** backup/export if moving devices.

## Tasky Response Issues
- **Tasky shows `Offline` or stream interrupted:**
  - On local dev, ensure `ollama serve` is running. In production, check your network connection and click **Retry** or **Regenerate**.
