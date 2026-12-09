# Subjects Guide

## Empty State (New Users)
- DAYORA does **not** add default or seeded subjects for new users.
- When you have no subjects, the **Subjects** page displays **"No subjects yet"** with a book illustration and an **＋ Add subject** button, plus the floating **`+`** bubble at the bottom-right.

## How to Add a Subject
1. Click **Subjects** in the left sidebar.
2. Click the floating **`+`** bubble (bottom-right) or the **`+`** icon bubble in the top-right header.
3. In the **New subject** modal:
   - Enter the **Subject name** (required, up to 50 characters). Duplicate names (case-insensitive) are blocked with a clear error message.
   - Optionally enter a **Description** (up to 160 characters).
   - Pick an **Icon** from the 12-icon grid (`▤`, `◈`, `✦`, `◎`, `⌗`, `⌘`, `⚛`, `∑`, `✎`, `♫`, `⚗`, `⚖`).
   - Pick a **Colour** from the 7 DAYORA-compatible colour swatches.
4. Click **Save Subject**. The new subject card appears immediately and persists in `localStorage`.

## Subject Cards & Progress
Each glassmorphism subject card displays:
- Custom **icon** and **colour** accent
- **Subject name** and optional **description**
- Assignment counts: **total**, **pending** (includes Pending and In Progress), and **completed**
- **Completion progress bar** (`% complete`) and **Next** upcoming due date
- **Clicking the card** opens **All Assignments** pre-filtered to that subject.

## How to Edit a Subject
1. Click the **Pencil** icon bubble on the subject card.
2. Update the name, description, icon, or colour.
3. Click **Save changes**. If you rename the subject, DAYORA automatically updates all linked assignments, study planner blocks, exams, resources, academic notes, and Focus Studio subject selection.

## How to Remove a Subject
1. Click the **Trash** icon bubble on the subject card.
2. In the **Remove subject?** confirmation modal:
   - **If no assignments are linked:** Click **Remove** to delete it immediately.
   - **If assignments are linked and other subjects exist:** Choose a replacement subject from **Reassign assignments to** and click **Reassign & Remove** so no assignments are orphaned.
   - **If assignments are linked and no other subjects exist:** Deletion is blocked with a clear explanation; click **＋ New subject** to create another subject first.

## Searching, Filtering & Sorting Subjects
- **Search:** Type in **Search subjects or descriptions…** to filter in real time.
- **Filter bubbles:** Switch between **All**, **With pending**, and **All completed** (each shows a live count).
- **Sort:** Choose **Sort: A–Z** or **Sort: Assignments**, and click the **↑ / ↓** bubble to reverse order.
