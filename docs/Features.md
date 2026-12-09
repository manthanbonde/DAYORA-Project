# DAYORA — Features & Capabilities

> Comprehensive inventory of implemented DAYORA modules, verified against [public/app.html](../public/app.html), [src/](../src), and [worker/index.js](../worker/index.js).

---

## Module Summary

| Area | Highlight | In-App User Guide |
| :--- | :--- | :--- |
| **Landing & Auth** | Cosmic starfield, Supabase email/password auth, protected `/app` route | [authentication-guide.md](dayora/authentication-guide.md) |
| **Dashboard** | Customizable 10-widget grid, workload counters, global search | [dashboard-guide.md](dayora/dashboard-guide.md) |
| **Subjects** | Bubble UI, empty-state start, icon/color pickers, safe reassignment | [subjects-guide.md](dayora/subjects-guide.md) |
| **Assignments** | Bubble UI, `+` create modal, edit/complete/delete bubbles, filters | [assignments-guide.md](dayora/assignments-guide.md) |
| **Focus Studio** | Independent custom timers, auto Break→Focus return, 6 ambient tracks | [focus-studio-guide.md](dayora/focus-studio-guide.md) |
| **Tasky AI** | Streaming tutor, KaTeX + code highlighting, PDF/OCR, web search | [tasky-ai-guide.md](dayora/tasky-ai-guide.md) |
| **Settings & PWA** | Light/Dark theme, JSON backup, Desktop & Mobile PWA install cards | [settings-guide.md](dayora/settings-guide.md) |

---

## 1. Public Landing & Legal Experience
- **Hero & Starfield:** Interactive `GravityStarsBackground` canvas with electric-blue highlights and clear **Get Started** (`/signup`) and **Sign In** (`/signin`) CTAs ([src/pages/LandingPage.tsx](../src/pages/LandingPage.tsx)).
- **Smooth Page Transitions:** `AnimatePresence` opacity/scale fade transitions (`280ms`, respecting `prefers-reduced-motion`) between `/`, `/signin`, `/signup`, `/reset-password`, `/privacy`, and `/terms` ([src/App.tsx](../src/App.tsx)).
- **Legal Pages:** Dedicated `/privacy` and `/terms` views ([src/pages/LegalPages.tsx](../src/pages/LegalPages.tsx)).

## 2. Authentication & Session Protection
- **Supabase Auth:** Email/password sign-up, sign-in, password reset, and automatic token refresh ([src/lib/supabase.ts](../src/lib/supabase.ts), [src/pages/AuthPages.tsx](../src/pages/AuthPages.tsx)).
- **Protected Workspace Guard:** Unauthenticated visits to `/app` automatically redirect to `/` ([src/app-bridge.tsx](../src/app-bridge.tsx)).
- **Cosmic Starfield Backdrop:** Three-layer animated starfield (`CosmicStarfieldBackdrop`) on auth pages.

## 3. Workspace Dashboard
- **Customizable Widget Grid:** Supports toggling, sizing (`small`, `medium`, `large`), and reordering widgets:
  - `clock` (Live Clock), `deadline` (Deadline Countdown), `pomodoro` (Mini Focus Timer), `motivation` (Daily Motivation & Favorites), `habits` (Weekly Habit Tracker), `streak` (Productivity Streak), `sticky` (Sticky Notes), `exams` (Exam Countdown), `progress` (Study Progress), and `quicknotes` (Quick Notes & Reminders).
- **Quick Search & Shortcuts:** Global search bar (`#globalSearch`) and keyboard shortcuts (`⌘/Ctrl + K` for Tasky, `⌘/Ctrl + N` for new assignment, `⌘/Ctrl + ⇧ + F` for Focus Mode).

## 4. Subjects (Bubble UI)
- **Clean Empty State:** Displays `"No subjects yet"` with no forced default subjects for new users.
- **Add / Edit / Remove Modals:** Name validation (empty & duplicate checks), optional description, icon picker, and DAYORA-compatible color picker.
- **Safe Deletion:** Prevents orphaned assignments by offering reassignment or explaining linked items before removal.
- **Organization:** Search, sort alphabetically or by assignment count, and filter subjects with pending/completed work.

## 5. Assignments (Bubble UI)
- **Floating `+` Add Bubble:** Opens a glassmorphism modal with title (required), subject selector, description, due date, due time, priority (`Low`, `Medium`, `High`), and status (`Pending`, `In Progress`).
- **Card Action Bubbles:** Pencil bubble to edit, circular check bubble for one-click completion/reopening with feedback, and trash bubble with confirmation before delete.
- **Filtering & Views:** Dedicated **All Assignments** and **Upcoming Deadlines** views, search, status/subject/priority filters, and due-date/priority sorting.

## 6. Focus Studio
- **Independent Custom Durations:** `focusDurationSec` and `breakDurationSec` persist independently in `localStorage` and survive mode switches, resets, and reloads ([src/focus/focus-store.ts](../src/focus/focus-store.ts)).
- **Automatic & Manual Mode Switching:** Completing a break automatically returns to Focus mode with `"Break completed — back to focus"` notification and timer reset; manual Focus ↔ Break switching works at any time.
- **Built-in Focus Audio:** 6 bundled `.m4a` ambient tracks (`deep-focus`, `forest-morning`, `gentle-rain`, `lofi-study`, `ocean-calm`, `piano-flow`) with a live canvas visualizer ([src/focus/MusicVisualizerCanvas.tsx](../src/focus/MusicVisualizerCanvas.tsx)).

## 7. Study Planner, Calendar, Progress & Student Toolbox
- **Study Planner:** Daily study blocks with time, subject, duration, completion toggles, and a weekly activity indicator strip.
- **Calendar:** Month and Day views highlighting assignment due dates.
- **Progress & Analytics:** Completion percentage, completed assignments counter, weekly focus time, and per-subject progress bars.
- **Student Toolbox:** Multi-tab workspace for academic notes, saved study resources, grade rows, and a calculator.

## 8. Tasky AI & Document Intelligence
- **Dual Modes:** Dedicated full-page **Tasky** workspace and floating **Tasky Dock** accessible from any page.
- **Streaming Academic Tutor:** Token-by-token SSE streaming (`status`, `delta`, `sources`, `action`, `done`, `error`) with KaTeX math (`katex`) and syntax-highlighted code blocks (`highlight.js`) + copy button.
- **Conversation Management:** Searchable active/archived chat sidebar ([src/tasky/TaskySidebar.tsx](../src/tasky/TaskySidebar.tsx)), rename, archive, and redesigned trash-icon **Delete Chat** button with confirmation modal (`"Delete this conversation?"`).
- **Document Uploads & OCR:** Client-side `pdfjs-dist` + `tesseract.js` extraction with page markers (`Page 1`, `Page 2`, ...), plus Worker-side parsing for DOCX, XLSX, PPTX, TXT/code, and images.
- **Web Search & Product Knowledge:** Grounded web answers via Brave Search / DuckDuckGo fallback ([worker/web-search.js](../worker/web-search.js)) and built-in DAYORA support knowledge ([worker/dayora-knowledge.js](../worker/dayora-knowledge.js)).

## 9. Settings & PWA Installation (`App Experience`)
- **Theme & Audio:** Light/Dark mode toggle, deadline reminders, browser notifications, timer chime, and optional UI sound cues.
- **Data Portability:** One-click JSON export (`exportBackup()`).
- **Universal PWA Installation:** Always-visible **Install DAYORA on Desktop** and **Install DAYORA on Mobile** cards with OS/browser detection (`beforeinstallprompt` button on Chrome/Edge/Android, `Open Installation Instructions` for macOS Safari `File → Add to Dock…`, `How to Install` for iOS Safari `Share → Add to Home Screen`, and standalone `Installed` detection).

---

**Related Docs:** [README.md](../README.md) · [design.md](design.md) · [flow.md](flow.md) · [testing.md](testing.md)
