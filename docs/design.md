# DAYORA — Design System & UI Architecture

> Visual identity, color palette, typography, Bubble UI, official branding, responsive layout, and animation system verified from [src/styles/](../src/styles), [src/tasky/tasky-studio.css](../src/tasky/tasky-studio.css), [src/focus/focus-studio.css](../src/focus/focus-studio.css), [public/dayora-app.css](../public/dayora-app.css), and [public/assets/brand/](../public/assets/brand).

---

## 1. Color Palette

DAYORA pairs a **cosmic deep-space dark theme** with a **crisp high-contrast light workspace theme**:

| Token / Surface | Dark / Cosmic Value | Light Mode Value | Usage |
| :--- | :--- | :--- | :--- |
| **Cosmic Backdrop** | `#050505` | — | Landing, Sign-In, Sign-Up, and Password Reset starfield canvas |
| **Workspace Canvas** | `#090F1A` | `#F8FAFC` | Primary `/app` background and scroll viewport |
| **Elevated Card / Modal** | `#0b1424` / `rgba(11, 20, 36, 0.94)` | `#FFFFFF` | Glassmorphism cards, Tasky message cards, and `#overlay` dialogs |
| **Primary Electric Accent** | `#38bdf8` / `#35C5D5` | `#0284c7` | Primary CTAs, active navigation indicators, caret, and focus rings |
| **Border / Hairline** | `rgba(56, 189, 248, 0.18)` | `rgba(15, 23, 42, 0.12)` | Card outlines, dividers, and subtle glassmorphism borders |
| **Primary Ink** | `#F8FAFC` | `#172B3A` | Headings, body copy, and form labels |
| **Destructive Accent** | Subtle red (`rgba(239, 68, 68, ...)`) | Red accent | Delete-chat and delete-record confirmation states |

---

## 2. Typography

- **Primary UI & Body Font:** `Inter` (loaded in [public/index.html](../public/index.html) and [public/app.html](../public/app.html)) for crisp dashboard tables, form inputs, and Tasky responses.
- **Editorial Display Font:** `DM Serif Display` for hero headlines (`"Make every day count."`), auth headings (`"Welcome back."`), and section titles.
- **Technical / Code Font:** Monospace stack inside `highlight.js` code blocks and Tasky math/formula views (`katex`).
- **Mobile Input Sizing:** Tasky's composer uses `14px` on desktop and `16px` on mobile viewports to prevent automatic iOS Safari viewport zoom.

---

## 3. Official Brand Logo & PWA Icons

All brand assets live in [public/assets/brand/](../public/assets/brand/) and preserve the original DAYORA emblem artwork (`object-fit: contain`, `border-radius: 9px`, dark navy background, no stretching or cropping):

| Asset | Dimensions | Purpose |
| :--- | :---: | :--- |
| [dayora-logo.png](../public/assets/brand/dayora-logo.png) | `512×512` | Sidebar, landing navbar, auth pages, and Focus Studio header via [DayoraLogo.tsx](../src/components/DayoraLogo.tsx) |
| [dayora-favicon.png](../public/assets/brand/dayora-favicon.png) | `64×64` | Browser tab favicon |
| [dayora-apple-touch-icon.png](../public/assets/brand/dayora-apple-touch-icon.png) | `180×180` | iOS Home Screen shortcut icon |
| [dayora-icon-192.png](../public/assets/brand/dayora-icon-192.png) | `192×192` | Web App Manifest standard icon |
| [dayora-icon-512.png](../public/assets/brand/dayora-icon-512.png) | `512×512` | Web App Manifest high-res / splash icon |

---

## 4. Bubble UI & Glassmorphism Modals

DAYORA replaces text-heavy CRUD buttons with rounded, icon-driven **Bubble UI** controls ([src/styles/assignments-bubble.css](../src/styles/assignments-bubble.css), [src/styles/subjects-bubble.css](../src/styles/subjects-bubble.css)):
- **Floating `+` Creation Bubble:** Prominent electric-blue floating action bubble in Assignments and Subjects opening a glassmorphism creation modal (`backdrop-filter: blur(...)`).
- **Card Action Bubbles:**
  - **Circular Check Bubble:** One-click assignment completion/reopening with visual feedback.
  - **Pencil Edit Bubble:** Opens prefilled edit modals for assignments and subjects.
  - **Trash Delete Bubble:** Triggers a confirmation modal before deletion (and offers safe assignment reassignment when deleting a subject with linked assignments).
- **Tasky Composer & Delete Chat:**
  - Auto-growing single-line-start textarea (`44px`–`180px`, zero height-transition jitter) with animated gradient border (`tasky-border-flow`) and `#38bdf8` caret.
  - Trash-icon `.tasky-sb-delete-btn` with `"Delete chat"` tooltip and `"Delete this conversation?"` confirmation modal.

---

## 5. Responsive Layout & Navigation Shell

- **Public SPA (`public/index.html` + `src/App.tsx`):** Single-column responsive layout with sticky translucent `Navbar`, full-bleed hero starfield, feature sections, and legal footer.
- **Workspace Shell (`public/app.html`):**
  - **Desktop:** Persistent left sidebar (navigation + profile menu), sticky topbar (page title, date, global search, theme toggle, Tasky quick bubble, notifications, avatar), and scrollable `#content` mounting React islands (`#dayoraFocusStudioMount`, `#taskySidebarMount`, `#auraAttachBubbleMount`, `#auraSendBubbleMount`).
  - **Mobile / Tablet:** Collapsible drawer sidebar, stacked card grids, and touch-friendly bubble targets.

---

## 6. Motion & Reduced-Motion Accessibility

- **Starfields:** Interactive `GravityStarsBackground` on `/` and three-layer `CosmicStarfieldBackdrop` on `/signin`, `/signup`, and `/reset-password` with `pointer-events: none` on decorative layers.
- **Page Transitions:** `AnimatePresence` opacity/scale (`0.99 → 1.0`, `280ms`) fade transitions across public and auth routes ([src/App.tsx](../src/App.tsx)).
- **Accessibility:** `@media (prefers-reduced-motion: reduce)` guards across [src/App.tsx](../src/App.tsx), [src/tasky/tasky-studio.css](../src/tasky/tasky-studio.css), [public/dayora-app.css](../public/dayora-app.css), and [public/duezy-motion.css](../public/duezy-motion.css).

---

**Related Docs:** [README.md](../README.md) · [Features.md](Features.md) · [flow.md](flow.md) · [projectAnalysis.md](projectAnalysis.md)
