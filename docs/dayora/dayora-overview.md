# DAYORA Overview

DAYORA is a student productivity and academic intelligence web application built around a dark/light glassmorphism workspace and Bubble UI. DAYORA and Tasky were created by **Manthan** (when asked who created Tasky or DAYORA, Tasky answers: *"I was created by Manthan, the creator of DAYORA."*).

## Public & Protected Routes
- `/` — Public landing page with the animated `GravityStarsBackground`, **Get Started** (`/signup`), and **Sign In** (`/signin`) buttons (or **Open DAYORA** when already signed in).
- `/signin` — Email and password sign-in page with a cosmic black (`#050505`) three-layer animated starfield (`CosmicStarfieldBackdrop`) and **Forgot password?** recovery.
- `/signup` — Account registration page (`Full name`, `Email address`, `Password`, `Confirm password`).
- `/reset-password` — Password recovery page opened from a Supabase reset email link.
- `/privacy` and `/terms` — Privacy Policy and Terms of Service pages.
- `/app` — Protected DAYORA workspace (requires an active Supabase session; unauthenticated visitors are redirected to `/`).

## Main Workspace Navigation (Sidebar)
Inside `/app`, the left sidebar lists these sections:
1. **Dashboard** — Overview, workload cards, today's focus, mini Pomodoro timer, and quick widgets.
2. **All Assignments** — Full Bubble UI assignment manager with floating `+` bubble, search, status/subject/priority filters, and sort.
3. **Upcoming Deadlines** — Chronological view highlighting **Overdue** and **Coming up** open assignments.
4. **Study Planner** — Daily and weekly study session scheduling with ready-to-use **Study ideas**.
5. **Focus Studio** (sidebar label: `Focus Studio`, internal key: `Focus Mode`) — Full Pomodoro Focus/Break timer with custom durations and 6 built-in music tracks.
6. **Calendar** — Month, week, and day views of assignment due dates.
7. **Subjects** — Bubble UI course cards with custom icons, colours, progress bars, and safe assignment reassignment.
8. **Student Toolbox** — Scientific Calculator, Grade Calculator, Study Session Planner link, Exam Preparation, Resource Vault, Academic Notes, Assignment Checklists link, and keyboard shortcuts.
9. **Progress & Analytics** — Completion rate, weekly focus time, session counts, and activity charts.
10. **Settings** — Dark/Light appearance toggle, Deadline reminders toggle, Browser alerts, Timer sound, Interface cues, and backup/data controls.
- **Tasky AI** is accessible via the floating **Tasky** launcher button at the bottom-right (or `⌘/Ctrl + K`) and can be expanded to the full **Tasky** workspace.
- **Student profile** and **Sign out** are in the bottom-left profile menu (`⌄`).

## Data Storage
- Authentication sessions are managed by Supabase Auth.
- Workspace data (assignments, subjects, study planner blocks, Pomodoro sessions, notes, resources, exams, and preferences) is stored locally in the browser's `localStorage` on your device.
- Uploaded Tasky attachments are processed and stored temporarily (30-minute TTL) for your active chat.
