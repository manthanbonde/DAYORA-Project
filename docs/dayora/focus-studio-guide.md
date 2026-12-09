# Focus Studio Guide

## Purpose
**Focus Studio** (labelled **Focus Studio** in the sidebar) provides a Pomodoro timer for **Focus** and **Relax (Break)** sessions, paired with six built-in ambient/study music tracks and an audio visualizer.

## How to Open
- Click **Focus Studio** in the left sidebar, press **`⌘/Ctrl + Shift + F`**, or click **Open Focus Studio →** on the Dashboard's Mini Focus Timer card.

## Timer Controls & Modes
- **Focus vs. Relax (Break) Mode Switcher:** Click **Focus** or **Relax** at the top of the timer panel to switch modes manually at any time. Switching modes stops any active interval and loads that mode's configured duration.
- **Configuring Durations (Focus & Break are stored independently):**
  - **Focus presets:** `15 min`, `25 min`, `45 min`, `60 min`, or **Custom** (1–180 minutes).
  - **Relax (Break) presets:** `5 min`, `10 min`, `15 min`, or **Custom** (1–180 minutes).
  - To set a custom duration: click **Custom**, enter minutes, and click **Apply** (or press **Enter**; clicking **Start** while the custom input is open also applies it).
  - Changing Focus duration never overwrites Break duration, and vice versa. Both persist in `localStorage` across browser reloads.
- **Session Controls:**
  - **Start:** Starts the countdown and updates the circular progress ring and `MM:SS` clock.
  - **Pause:** Freezes the countdown and preserves remaining seconds.
  - **Resume:** Continues from the paused time.
  - **Reset:** Stops the timer and restores the configured duration for the current mode (not hard-coded defaults).
  - **End Session:** Ends early; Focus sessions with at least 1 elapsed minute are logged to your study history.
  - **Start Break / Back to Focus:** Quick-starts a Relax break from Focus mode, or returns manually to Focus mode from a break.

## Automatic Break-to-Focus Return
- When a **Focus** session reaches `00:00`, it logs the completed minutes (with subject tag) to your session history and plays a chime if **Timer sound** is enabled.
- When a **Break (Relax)** timer reaches `00:00`, DAYORA **automatically returns to Focus mode**, resets the countdown to your configured Focus duration, sets status to ready (`idle`), and displays **"Break completed — back to focus"**.

## Focus Music Studio
- Choose from 6 tracks: **Deep Focus**, **Lo-Fi Study**, **Piano Flow**, **Gentle Rain**, **Forest Morning**, and **Ocean Calm**.
- Controls: **Play / Pause**, **Previous / Next track**, **Repeat** (`Track` / `All` / `Off`), **Volume slider**, and **Mute/Unmute**.
- A live **MusicVisualizerCanvas** animates with audio frequencies when playing.
