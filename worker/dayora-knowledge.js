/**
 * DAYORA Product Knowledge Retriever (Workers + Node.js compatible, zero fs/Node APIs).
 * Retrieves only the top 1-2 relevant product guides when the user asks about DAYORA,
 * keeping academic/coding/PDF prompts lightweight.
 */

export const DAYORA_KNOWLEDGE_TOPICS = [
  {
    id: 'overview',
    title: 'DAYORA & Tasky Identity',
    keywords: ['who created', 'creator', 'developer', 'made you', 'built you', 'manthan'],
    content: `## DAYORA & Tasky Identity
- DAYORA and Tasky were created by **Manthan**.
- When asked who created Tasky, who created DAYORA, or who your developer is, answer: "I was created by Manthan, the creator of DAYORA." Never credit OpenAI, Google, or any AI model provider.`,
  },
  {
    id: 'assignments',
    title: 'Assignments (Bubble UI)',
    keywords: [
      'assignment', 'assignments', 'homework', 'task', 'tasks', 'deadline', 'overdue',
      'due date', 'due time', 'priority', 'reopen', 'complete', 'completed', 'checklist',
      'floating +', 'check bubble', 'pencil', 'trash', 'filter', 'sort',
    ],
    content: `## Assignments (All Assignments in sidebar)
- **Open:** Click **All Assignments** in the left sidebar (or press **⌘/Ctrl + N**, or click **＋ New assignment** on Dashboard).
- **Add Assignment:**
  1. Click the floating **+** bubble at the bottom-right (or the **+** icon bubble in the top-right header).
  2. Enter **Assignment title *** (required).
  3. Under **Subject ***, pick an existing subject or select **+ Create new subject…** to type a new one inline.
  4. Optionally add **Description**, set **Due date** and **Due time (optional)**, choose **Priority** (**Low**, **Medium**, **High**), and choose **Status** (**Pending** or **In Progress**).
  5. Click **Save Assignment**. The card appears immediately and persists in localStorage across refreshes and sign-out/sign-in.
- **Bubble Controls on Each Card:**
  - **Circular Check Bubble (left):** Click once to mark **Completed**; click again on a completed card to **reopen** it back to **Pending**.
  - **Pencil Icon Bubble (right):** Opens **Edit assignment** (including **Assignment checklist** subtasks).
  - **Trash Icon Bubble (right):** Opens **Delete assignment?** confirmation modal; click **Delete** to remove permanently.
- **Search, Filter & Sort:** Use **Search assignments, subjects, or notes…**, status filter bubbles (**All**, **Pending**, **In Progress**, **Completed**, **Overdue** — or open **Upcoming Deadlines** in the sidebar), **Subject** / **Priority** dropdowns, and **Sort: Due date** / **Sort: Priority** (**↑ / ↓**).`,
  },
  {
    id: 'subjects',
    title: 'Subjects (Bubble UI)',
    keywords: [
      'subject', 'subjects', 'course', 'courses', 'colour', 'color', 'icon', 'reassign',
      'orphan', 'no subjects yet', 'rename subject', 'remove subject', 'delete subject',
    ],
    content: `## Subjects (Subjects in sidebar)
- **Empty State:** New users start with **0 subjects** (no default or seeded subjects) and see **"No subjects yet"** with an **＋ Add subject** button and floating **+** bubble.
- **Add Subject:**
  1. Open **Subjects** from the left sidebar and click the floating **+** bubble (or header **+** bubble).
  2. Enter **Subject name *** (required; duplicates blocked), optional **Description**, choose an **Icon** (12 options) and **Colour** (7 DAYORA swatches).
  3. Click **Save Subject**.
- **Subject Cards:** Show custom icon/colour, name, description, **total / pending / completed** counts, completion progress bar (% complete), and next due date. Click any card to open **All Assignments** filtered to that subject.
- **Edit Subject:** Click the **Pencil** icon bubble on the card, edit fields, and click **Save changes**. Renaming updates linked assignments, study planner blocks, exams, resources, and notes automatically.
- **Remove Subject:** Click the **Trash** icon bubble. If assignments are linked, DAYORA never orphans them: choose a target subject in **Reassign assignments to** and click **Reassign & Remove** (or create another subject first if none exist).
- **Search, Filter & Sort:** Search by name/description, filter by **All** / **With pending** / **All completed**, and sort **A–Z** or **Assignments** (**↑ / ↓**).`,
  },
  {
    id: 'focus_studio',
    title: 'Focus Studio (Pomodoro Timer & Music)',
    keywords: [
      'focus', 'break', 'relax', 'timer', 'pomodoro', 'duration', 'custom', 'minutes',
      'pause', 'resume', 'reset', 'start break', 'back to focus', 'music', 'track',
      'audio', 'sound', 'volume', 'mute', 'chime', 'ring', 'visualizer', 'focus studio',
    ],
    content: `## Focus Studio (Focus Studio in sidebar, or ⌘/Ctrl + Shift + F)
- **Focus & Break (Relax) Modes:** Switch manually at any time using the **Focus** / **Relax** toggle at the top (or **Start Break** / **Back to Focus**). Switching stops active intervals and loads that mode's saved duration.
- **Custom & Preset Durations (stored independently):**
  - Focus presets: **15 min**, **25 min**, **45 min**, **60 min**, or **Custom** (1–180 min).
  - Relax (Break) presets: **5 min**, **10 min**, **15 min**, or **Custom** (1–180 min).
  - Click **Custom**, type minutes, and click **Apply** (or press **Enter**; clicking **Start** while open also applies it). Pause/Reset first if the timer is running. Changing Focus never overwrites Break, and both persist across page reloads.
- **Controls:** **Start**, **Pause**, **Resume**, **Reset** (restores the configured duration for the current mode), and **End Session** (logs Focus sessions ≥ 1 min).
- **Automatic Break-to-Focus Return:** When a Break timer hits \`00:00\`, Focus Studio automatically switches back to **Focus** mode, resets the countdown to your configured Focus duration, sets status to ready, and shows **"Break completed — back to focus"**.
- **Music Studio:** 6 built-in tracks (**Deep Focus**, **Lo-Fi Study**, **Piano Flow**, **Gentle Rain**, **Forest Morning**, **Ocean Calm**) with **Play/Pause**, **Previous/Next**, **Repeat** (**Track** / **All** / **Off**), **Volume**, and **Mute**.`,
  },
  {
    id: 'tasky_ai',
    title: 'Tasky AI & PDF / OCR Uploads',
    keywords: [
      'tasky', 'ai', 'chat', 'pdf', 'ocr', 'scanned', 'upload', 'attachment', 'file',
      'page 1', 'page 2', 'extract', 'retry', 'regenerate', 'history', 'conversation',
      'ollama', 'workers ai', 'gemma', 'study preferences', 'docx', 'pptx', 'xlsx',
    ],
    content: `## Tasky AI (Floating Tasky button or ⌘/Ctrl + K)
- **Chat & History:** Type a question and press **Enter** (**Shift+Enter** for newline). Use **Copy**, **Regenerate**, or **Retry** below responses. Manage chats in the sidebar (**New conversation**, search, **Rename**, **Archive**, **Delete**, **Clear all history**) and configure **⚙ Study preferences**.
- **Attachments & PDFs:**
  - Supports **PDF**, Word (**.docx/.doc/.rtf**), Excel/CSV (**.xlsx/.xls/.csv**), PowerPoint (**.pptx/.ppt**), **Images**, and text/code files (up to **6 files**, **15 MB** each, **35 MB** total).
  - Click the **Attach** bubble (paperclip) or drag/paste a file.
  - For PDFs, DAYORA extracts text page-by-page in the browser using **PDF.js** (\`Opening PDF…\` → \`Extracting text…\`) and automatically runs **Tesseract OCR** (\`Running OCR…\`) on scanned/low-text pages (up to 30 pages).
  - Wait until the chip shows **\`<N> pages · Ready\`** (or **\`OCR · Ready\`**) before sending. Then ask page-specific questions like *"Summarize Page 2"*.
- **Troubleshooting:** Corrupted, empty, or password-protected PDFs show a red error on the chip instead of Ready—click **↻** to retry or **×** to remove. Production uses **Cloud AI — Workers AI** (\`@cf/google/gemma-4-26b-a4b-it\`); local dev uses **Local AI — Ollama** (\`qwen2.5:7b\`).`,
  },
  {
    id: 'dashboard',
    title: 'Dashboard & Upcoming Deadlines',
    keywords: [
      'dashboard', 'home', 'overview', 'widget', 'widgets', 'workload', 'today',
      'progress ring', 'upcoming deadlines', 'habit', 'streak', 'sticky note', 'exam countdown',
    ],
    content: `## Dashboard & Upcoming Deadlines
- **Dashboard:** Opens automatically after sign-in. Shows:
  - **Hero Banner** with **＋ New assignment** button.
  - **Summary Stats:** Total, Pending, In progress, Completed.
  - **Widgets:** Live Clock, Deadline Countdown, Mini Focus Timer (**Pomodoro focus** with **Open Focus Studio →**), Daily Motivation, plus optional Study Streak, Sticky Notes, Exam Countdown, Study Progress, and Quick Notes & Reminders.
  - **Workload Overview:** **Due today**, **Due tomorrow**, **Next 7 days**, **Later** (click any to open **Upcoming Deadlines**).
  - **Today's Focus:** Quick-complete checkboxes for assignments due within 7 days.
  - **By Subject:** Clickable subject summary cards.
- **Upcoming Deadlines:** Sidebar section grouping **Overdue** items at the top and **Coming up** items sorted nearest due date first.`,
  },
  {
    id: 'settings',
    title: 'Settings, Profile & Backup',
    keywords: [
      'setting', 'settings', 'theme', 'dark', 'light', 'notification', 'notifications',
      'reminder', 'reminders', 'bell', 'alert', 'alerts', 'timer sound', 'interface cues',
      'profile', 'college', 'course', 'backup', 'export', 'privacy',
    ],
    content: `## Settings & Profile
- **Settings (sidebar):**
  - **Appearance:** Toggle **Dark Mode** / **Light Mode** (also available via the **Dark mode / Light mode** button in the top header bar).
  - **Notifications:** Toggle **Deadline reminders** on/off (updates the top-right **Bell** notification popover).
  - **Browser alerts:** Click **Enable** to grant browser notification permission while DAYORA is open.
  - **Timer sound:** Toggle the Focus/Break completion chime.
  - **Interface cues:** Toggle soft UI sounds for saves and closing Toolbox tabs.
- **Student Profile (bottom-left profile menu ⌄ → Student profile):** Edit **Student name**, **College name**, **Course**, and **Year**.
- **Privacy & Storage:** Workspace data is stored locally in your browser's \`localStorage\`; there is no cross-device cloud sync for assignments/subjects.`,
  },
  {
    id: 'authentication',
    title: 'Authentication & Routing',
    keywords: [
      'login', 'sign in', 'signin', 'sign up', 'signup', 'register', 'account',
      'password', 'forgot', 'reset', 'logout', 'sign out', 'redirect', 'session',
      'google', 'oauth', 'landing',
    ],
    content: `## Authentication & Routes
- **Routes:** \`/\` is the public landing page (**Get Started** → \`/signup\`, **Sign In** → \`/signin\`). Opening \`/app\` while signed out redirects to \`/\`.
- **Sign Up (\`/signup\`):** Enter Full name, Email address, Password (6+ chars), and Confirm password, then click **Create Account**.
- **Sign In (\`/signin\`):** Enter Email and Password, optionally toggle **Remember me**, and click **Sign In** (fades smoothly into \`/app\`). Note: Google sign-in (**Continue with Google**) is currently not enabled; use email and password.
- **Forgot / Reset Password:** Click **Forgot password?** on \`/signin\` to receive a Supabase reset link for \`/reset-password\`.
- **Sign Out:** Click the bottom-left profile menu (**⌄**) → **Sign out**.`,
  },
  {
    id: 'other_features',
    title: 'Study Planner, Calendar, Toolbox & Analytics',
    keywords: [
      'planner', 'study planner', 'calendar', 'month', 'week', 'toolbox', 'calculator',
      'grade', 'exam', 'resource', 'notes', 'academic notes', 'analytics', 'progress',
      'shortcut', 'shortcuts', 'keyboard',
    ],
    content: `## Study Planner, Calendar, Student Toolbox & Analytics
- **Study Planner:** Schedule study blocks by date, start time, subject, and duration (15–120 min), or add one-click **Study ideas** (Active recall sprint, Lecture recap, Practice problem set, etc.).
- **Calendar:** View due dates in **Month**, **Week**, or **Day** view; click any date for details.
- **Student Toolbox:** Includes **Calculator** (scientific), **Grade Calculator** (weighted/unweighted), **Exam Preparation** (topic revision tracking), **Resource Vault** (course links), and **Academic Notes**.
- **Progress & Analytics:** Shows completion rate, completed count, weekly focus hours, and focus sessions.
- **Keyboard Shortcuts:** \`⌘/Ctrl + K\` (Tasky), \`⌘/Ctrl + N\` (New assignment), \`⌘/Ctrl + Shift + F\` (Focus Studio), \`⌘/Ctrl + Shift + K\` (Command Center), \`Esc\` (close modal/dock).`,
  },
  {
    id: 'troubleshooting',
    title: 'DAYORA Troubleshooting',
    keywords: [
      'not working', 'broken', 'stuck', 'error', 'fail', 'failed', 'cant', "can't",
      'cannot', 'why', 'bug', 'issue', 'problem', 'missing', 'disappeared', 'offline',
      'interrupted', 'not switching', 'resetting',
    ],
    content: `## DAYORA Troubleshooting
- **Timer not switching back / custom duration issues:** Break completion automatically returns to Focus mode with **"Break completed — back to focus"**. To change durations, pause/reset first, click **Custom**, enter 1–180 min, and click **Apply** (or press **Enter**).
- **Cannot remove a subject:** Linked assignments must be reassigned to another subject first (or create a second subject first).
- **PDF upload failed / cannot read PDF:** Corrupted, empty, or password-protected PDFs show an error chip instead of Ready. Wait for \`Extracting text…\` / \`Running OCR…\` to finish and show **Ready** before sending.
- **Missing data on another browser/device:** Assignments, subjects, and settings live in browser \`localStorage\` on each device.
- **Tasky offline / stream interrupted:** Check the provider pill at the top of Tasky; locally ensure \`ollama serve\` is running, or click **Retry** / **Regenerate**.`,
  },
];

const PRODUCT_INTENT_RE =
  /\b(dayora|tasky|who created|who made|who built|creator|developer|manthan|focus studio|focus mode|relax mode|study planner|student toolbox|grade calculator|resource vault|academic notes|upcoming deadlines|study streak|sticky notes?|exam countdown|quick notes?|pomodoro|how do i|how to|where (?:is|are|do i)|why (?:is|can't|cannot|won't|did|does)|cannot|can't|enable|disable|toggle|theme|dark mode|light mode|notification|reminder|shortcut|sign in|sign up|log ?in|log ?out|sign out|reset password|google|subject|subjects|assignment|assignments|deadline|break timer|custom duration|pdf|ocr|upload|attachment|calendar|analytics|profile|settings)\b/i;

export function retrieveDayoraKnowledge(messages) {
  const userMsgs = (messages || []).filter((m) => m.role === 'user');
  const latest = String(userMsgs.at(-1)?.content || '').trim();
  const prev = String(userMsgs.at(-2)?.content || '').trim();
  if (!latest) return '';

  const combined = latest.length < 48 && prev ? `${prev}\n${latest}` : latest;
  if (!PRODUCT_INTENT_RE.test(combined)) {
    return '';
  }

  const lower = combined.toLowerCase();
  const scored = DAYORA_KNOWLEDGE_TOPICS.map((topic) => {
    let score = 0;
    for (const kw of topic.keywords) {
      if (lower.includes(kw)) {
        score += kw.includes(' ') ? 3 : 2;
      }
    }
    return { topic, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  const selected = scored.length
    ? scored.slice(0, 2).map((x) => x.topic)
    : [DAYORA_KNOWLEDGE_TOPICS[0], DAYORA_KNOWLEDGE_TOPICS[1]];

  const body = selected.map((t) => t.content).join('\n\n').slice(0, 3400);
  return `\n\n<dayora_product_knowledge>\n${body}\n\nImportant accuracy rules:\n- Use numbered steps, exact DAYORA section/button names, and tell the user what they should see next.\n- Never invent buttons, settings, routes, or unsupported features (e.g. Google sign-in is disabled; workspace data is stored in browser localStorage on this device, not cloud-synced across devices).\n- Never claim Tasky executed an action unless you emit a valid <tasky_action> block; otherwise give instructions.\n</dayora_product_knowledge>`;
}
