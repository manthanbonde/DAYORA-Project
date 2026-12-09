# DAYORA — Design & UI Architecture

> Visual identity, layout structure, and styling conventions verified from [src/styles/](../src/styles), [src/tasky/tasky-studio.css](../src/tasky/tasky-studio.css), [src/focus/focus-studio.css](../src/focus/focus-studio.css), and [public/dayora-app.css](../public/dayora-app.css).

---

## 1. Visual Identity & Color System

DAYORA blends a **cosmic deep-space dark theme** with a **crisp light workspace theme**:
- **Landing & Auth Backdrop:** Pure/near-black `#050505` with animated starfield layers (`GravityStarsBackground` and `CosmicStarfieldBackdrop`), white typography, and electric-blue / cyan accents (`#38bdf8`, `#35C5D5`).
- **Workspace Surfaces:**
  - **Dark Mode:** Deep navy surfaces (`#090F1A`, `#0b1424`, `rgba(11, 20, 36, 0.94)`), subtle translucent borders (`rgba(56, 189, 248, 0.18)`), and `backdrop-filter: blur(...)` glassmorphism modals/cards.
  - **Light Mode:** Clean slate background (`#F8FAFC`), crisp card borders, and high-contrast ink (`#172B3A`).
- **Typography:** `Inter` for UI/body text and `DM Serif Display` for editorial accents, loaded in [public/app.html](../public/app.html) and [public/index.html](../public/index.html).

## 2. Official Brand Logo & Icons

All brand assets live in [public/assets/brand/](../public/assets/brand/) and are derived from the official DAYORA emblem (`object-fit: contain`, `border-radius: 9px`, preserving original proportions and navy background):
- `dayora-logo.png` (`512×512`) — Sidebar, navbar, auth pages, and Focus Studio header (`DayoraLogo` component in [src/components/DayoraLogo.tsx](../src/components/DayoraLogo.tsx))
- `dayora-favicon.png` (`64×64`) — Browser tab icon
- `dayora-apple-touch-icon.png` (`180×180`) — iOS Home Screen icon
- `dayora-icon-192.png` (`192×192`) & `dayora-icon-512.png` (`512×512`) — PWA manifest icons

## 3. Shell & Navigation Layout

- **Public SPA (`public/index.html` + `src/App.tsx`):** Single-column responsive layout with sticky translucent `Navbar`, full-bleed hero starfield, feature sections, and legal footer.
- **Workspace Shell (`public/app.html`):**
  - **Left Sidebar:** Brand header, workspace navigation links, and bottom profile trigger/menu.
  - **Topbar:** Dynamic page title + current date, global search input, Light/Dark theme toggle, Tasky quick bubble mount, notification bell, and profile avatar.
  - **Main Content Area (`#content`):** Renders active workspace views and mounts React islands (`#dayoraFocusStudioMount`, `#taskySidebarMount`, `#auraAttachBubbleMount`, `#auraSendBubbleMount`).

## 4. Bubble UI & Interactive Micro-Interactions

- **Assignments & Subjects:** Action-oriented rounded icon bubbles (floating `+` create button, pencil edit bubble, circular check complete bubble, trash delete bubble) backed by glassmorphism modals in `#overlay`.
- **Tasky Composer:**
  - Single-line-start auto-growing textarea (`44px`–`180px`, `14px` desktop / `16px` mobile to prevent iOS zoom, no `height` transition jitter).
  - Animated gradient focus ring (`tasky-border-flow`) and ` #38bdf8` caret.
  - Polished trash-icon `.tasky-sb-delete-btn` with subtle red hover/focus/press states and glassmorphism confirmation dialog.
- **Accessibility & Reduced Motion:** `@media (prefers-reduced-motion: reduce)` guards across [src/App.tsx](../src/App.tsx), [src/tasky/tasky-studio.css](../src/tasky/tasky-studio.css), [public/dayora-app.css](../public/dayora-app.css), and [public/duezy-motion.css](../public/duezy-motion.css).
