# Settings, Profile & Backup Guide

## Settings (`Settings` in the sidebar)
1. **Appearance (Light / Dark Mode):**
   - Toggle the **Appearance** switch in **Settings**, or click the **Dark mode / Light mode** button in the top header bar.
   - Your choice is saved in `localStorage` (`taskflow.dark`) and applies across the entire workspace.
2. **Notifications (Deadline reminders):**
   - Toggle the **Notifications** switch in **Settings** to enable or mute in-app deadline reminders and the top-bar bell badge (`taskflow.notificationsEnabled`).
3. **Browser alerts:**
   - Click **Enable** next to **Browser alerts** to grant browser notification permission for timer completions while DAYORA is open.
4. **Timer sound:**
   - Toggle **Timer sound** to enable or mute the gentle chime when a Focus or Break timer completes (`taskflow.timerSound`).
5. **Interface cues:**
   - Toggle **Interface cues** to enable or mute optional soft UI sounds for saves and closing Toolbox tabs (`taskflow.interfaceSound`).
6. **Backup & Data:**
   - Export or back up your local workspace data, or clear local data from Settings when needed.

## Student Profile & Account Menu (`⌄` at bottom-left)
- Click your avatar/profile trigger at the bottom-left of the sidebar to open the menu:
  - **Student profile:** Edit **Student name**, **College name**, **Course / Major**, and **Year** (saved to `taskflow.profile`).
  - **Settings:** Opens the Settings page.
  - **Sign out:** Signs out of your Supabase session and returns to `/signin`.

## Privacy
- Your assignments, subjects, planner blocks, focus sessions, and preferences are stored locally in your browser (`localStorage`), not shared with other users.
- View `/privacy` and `/terms` from the landing/auth footer links.
