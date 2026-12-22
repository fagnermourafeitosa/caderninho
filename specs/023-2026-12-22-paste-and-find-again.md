# Specification: Paste and Find Again — Saved Cards on the Home Page and a Sheet That Does Not Empty

- **Specification ID**: 023
- **Date**: 2026-12-22
- **Slug**: paste-and-find-again
- **Status**: Implemented
- **Owner**: Home page (`src/renderer/home/`), Daily draft (`src/main/daily-draft/`), Saved cards read model (`src/main/saved-cards/`)
- **Related Specification**: [022 — Clean home sheet](022-2026-12-22-clean-home-sheet.md), [012 — Attached sidebar and daily home](012-2026-10-15-attached-sidebar-and-daily-home.md), [013 — Media card layout](013-2026-10-18-media-card-layout.md), [017 — Empty daily notes go to the trash](017-2026-11-22-empty-daily-note-trash.md), [020 — Window bubble](020-2026-12-21-window-bubble.md)

---

## Context & Background

Spec 022 made the home page the page of today: the daily note on the sheet, today's reminders in the margin, the kanban below. It is implemented on `feat/clean-home-sheet` and waits for the user's approval. This specification builds on that branch.

After seeing it, the user described how the app is really used (2026-12-22):

- It is opened as a **quick clipboard**: text and links are dropped there to look at later.
- The next day the text is hard to find: *"I had to search, because the note I left yesterday went to the history and today's note was already empty."*
- The **link card** (title, description and image) is the part of the app the user loves.
- A saved link **is still useful after it was seen**.
- When going back to what was saved the day before, the user **keeps writing there**, about the link.
- The user writes **anywhere** on the page, often below the link, and likes the card **with the preview image**, such as the one of a YouTube video.
- Reminders are never used, and boards are not used because the user forgets they exist. The kanban is little used because it is out of sight.

So what is saved on the home page is a collection, not a diary and not a queue of things to clear.

### What already exists

- A link pasted alone into a **note** becomes a card, placed beside the current paragraph. The page is fetched in the background; if that fails, the card stays as "Sem prévia".
- A link pasted into the **daily note on the home page** stays as plain text, and an image is refused ("Para adicionar imagens, abra a nota.").
- Every notebook has one daily note per day (`daily_drafts`). It is an ordinary note. At the day turn, the home page starts blank and an empty past daily note goes to the trash (spec 017).
- Search already covers the title, description and address of the cards of a note.

### Decisions settled with the user (2026-12-22)

1. A link pasted on the home page becomes a card, without opening the note.
2. The card appears in the text, with its preview image, as in a note. The user writes anywhere around it.
3. One page shows the whole collection of cards, newest first.
4. Nothing is marked as seen, and nothing disappears by itself.
5. The sheet does not empty at the day turn: the text of the previous days stays right below today's.
6. The text of the previous days is edited in place, on the home page.
7. Reminders become one line, shown only on days that have one.
8. The sheet, the date at the top and the notebook tabs of spec 022 stay. The kanban and the boards do not change for now.

### Details proposed here and approved with this specification (2026-12-22)

| # | Detail | Proposal |
| :--- | :--- | :--- |
| D1 | Name of the collection | **Guardados**. |
| D2 | What enters **Guardados** | Links, images and PDFs of every note, not only of the daily notes. Images and PDFs can also be pasted or dropped on the home page. |
| D3 | Notebook | Only the cards of the active notebook, like the rest of the sheet. |
| D4 | Place of the card on the home page | In the text, where the link was pasted: the same card as in a note, 240 px wide, with the whole image. The home page has no margin any more, and the sheet takes the full width. |
| D5 | Where the cursor starts | Always in today's note, also when opening from the bubble. Clicking a previous day moves it there. |
| D6 | How many previous days | The last three that are not empty (spec 017: title, text or cards). **Ver dias anteriores** adds five more in place. A long day, text and cards, is cut at 320 px, with **Mostrar tudo**; clicking its text also opens it. |
| D7 | **Recentes** | Leaves out every daily note, since they are now on the sheet. |
| D8 | Paste without clicking the note | `Cmd+V` anywhere on today's page goes to the daily note when no field has the focus. |
| D9 | A past day chosen in the date menu | Shows the text of that day, editable as on the home page, and its cards, in the active notebook, beside what it already shows. This covers slice 4 of spec 022 ("Diary"). |
| D10 | Menu | No new item in the sidebar. **Guardados** opens only from the home page. |

### Superseded decisions

- Spec 022: decisions 1 and 3 and the two regions (the margin is gone, so there is one column at every width), D4 to D6 (reminders), D2 (now every daily note is left out of **Recentes**), the 240 px minimum height of the daily note, and the rule that past days show no daily note.
- Spec 012, story 29: the text of a past day is no longer read only. Its stored record of reminders and recent notes still is.
- Spec 012: media cards were not available in the daily note on the home page.
- Spec 013: a card is anchored to a line number that does not change when the text changes. The number now follows the paragraph (problem 6). Grouping, dragging and sizes in notes do not change.
- Not superseded: one daily note per notebook per day, creation on the first character, autosave, and the empty-note sweep of spec 017.

---

## Problem Statement

### 1. The day turn hides what was saved

At midnight the daily note leaves the home page. The date menu shows yesterday's page with its reminders and recent notes, but not the text. The note has no title, so it is found only by its first line in **Recentes**, while it is among the last three.

### 2. A pasted link loses the card

`createTaskEditor` inserts pasted text as it is, and the card import in `cuts.js` runs only when the view is `notes`. The place where links are saved most is the only one that does not make the card.

### 3. There is no place to see the cards

Each card exists only inside its note. To see a link again, the user has to remember in which note, and on which day, it was pasted.

### 4. The best space of the home page shows what is not used

The margin is reserved for reminders, and is empty on most days.

### 5. A failed save drops the pending text

`saveHomeDraft` clears the pending document before saving. When updating an existing note fails, the notice is shown, but the text is not kept for another attempt; drawing the page again, for instance by clicking a notebook tab, loses it.

### 6. A card does not stay with its paragraph

The position of a card is a line number (`cuts.anchor`). Saving text does not update it. If lines are added or removed above the card, it is drawn in another place of the text the next time the note is opened. This already happens in notes, and would happen every day on the home page.

---

## Solution

1. The daily note editor on the home page accepts links, images and PDFs, and creates the same cards as a note, through the existing channels.
2. The cards are drawn inside the text of each day, as in a note. A card keeps its place when the text around it changes, on the home page and in notes.
3. A read model, **Saved cards**, lists the cards of the active notebook, newest first. A new page, **Guardados**, shows them all.
4. The Daily draft context lists the previous daily notes of the notebook. The home page shows them below today's note, each with the same editor and autosave.
5. The margin is removed. Reminders become one line above the sheet, drawn only when the day has one.
6. A failed save keeps the pending text.

### Layout

| Region | Content |
| :--- | :--- |
| Date line | Unchanged. |
| Reminder line (full width, only when today has reminders) | The next open reminder: time, title, and "Horário passou" or the notebook name when they apply; then **+ N**. |
| Sheet (full width) | 1. **Nota do dia**, with **Ver todos os guardados** and **Ir para nota →** on the same line. 2. The previous days, each with its date ("Ontem", then "Domingo, 20 de dezembro") and **Ir para nota →**; then **Ver dias anteriores**. 3. **Recentes**. |
| Bottom | The kanban, unchanged. |

- **Card**: the one of the notes, with the size it has there: whole image, site, title and description. Text flows beside it when there is room and continues below.
- **Daily note**: minimum height of 120 px, so yesterday's text is visible without scrolling. It still grows with the text.
- **Narrow page**: a card never gets wider than the page, as in notes.
- Type sizes, colors and horizontal hairlines are those of spec 022. The vertical hairline goes with the margin.

### Content rules

| Block | Rule | Empty state |
| :--- | :--- | :--- |
| Reminder line | Order of spec 022: time passed first, then by time. Clicking **+ N** opens the full list in place, including the ones that rang. When all rang, the line shows **N já tocaram**. A reminder opens what it opens today. | Not shown. |
| Previous days | Daily notes of the active notebook, before today, not empty, newest first. A trashed note is not shown. When the note has a title, it follows the date. | Not shown. |
| Cards of a day | The cards of that day's note, in their place in the text. Opening a card does not change its place. | Nothing. The placeholder of today's note becomes "Escreva ou cole um link". |
| **Ver todos os guardados** | Shown when the notebook has at least one card. | Not shown. |

### Pasting on the home page

- The rule is the one of the notes: when the clipboard holds **only one address**, it becomes a card and no text is inserted. Text that contains an address stays text.
- The card appears in the text, at the paragraph with the cursor, right away, with the site name and "Buscando metatags…", and is completed when the page answers.
- The cursor stays in the text, so the user goes on writing without clicking anything.
- If the daily note does not exist yet, the paste creates it, even without text.
- If the card cannot be created, the address is inserted as text and the notice says why. A paste is never lost.
- A link pasted while the cursor is in a previous day becomes a card of that day's note. In the **Guardados** page it is the newest one.
- Addresses already saved as text in older notes are not converted: that would fetch many pages the user did not ask for. On the home page, `Cmd`+click opens them, as it already does with formatted links.

### The Guardados page

- Toolbar: back arrow to the home page, **+ Nova nota**, search. Heading **Guardados** and the number of cards.
- A grid of cards, newest first, with image and full description. Below each card: the date it was saved and the name of its note, which opens the note. An untitled note shows its first line; without text, "Sem título".
- Clicking a card opens the link in the browser, the PDF in the reader, and, for an image, its note.
- Hovering or focusing a card, here and on the home page, shows **Mover para a lixeira**, with the current trash behavior.
- A notebook tab keeps this page open and shows the cards of that notebook.

### Past days

The page of a past day shows, on the sheet, the reminders recorded that day, the daily note of that day in the active notebook, in full and editable, with its cards in the text, and **Recentes**. The reminders and recent notes are still the stored record. The text and the cards are the current ones: if the note was edited or trashed later, the page follows it. There is no kanban.

---

## Practical Gains & Operational Outcomes

1. **Finding again**:
   - *Before*: open the history or search for an untitled note, then look for a bare address.
   - *Now*: yesterday's text is below today's, and the link is a card with its image, in the middle of that text.
2. **Saving a link**:
   - *Before*: the card required opening the note first.
   - *Now*: open the app and press `Cmd+V`.
3. **Space**:
   - *Before*: a quarter of the width for reminders, empty on most days.
   - *Now*: the full width for text and cards.
4. **Safety**:
   - *Before*: a failed save could drop the last text typed.
   - *Now*: the text is kept and saved on the next attempt.

---

## User Stories

- [x] 1. As someone who saves links, I want a link pasted on the home page to become a card, so that I recognize it later.
- [x] 2. As someone who saves links, I want the card to appear at once, so that I know it was saved before the page answers.
- [x] 3. As someone who saves links, I want the card with its image in the middle of my text, so that I write anywhere around it, as in a note.
- [x] 4. As someone who saves links, I want all my cards on one page, so that I find an old one by looking at its image.
- [x] 5. As someone who saves links, I want cards to stay after I open them, so that I can use them again.
- [x] 6. As someone who saves links, I want to go from a card to its note, so that I recover the text around it.
- [x] 7. As someone who saves links, I want to trash a card and restore it, so that I can clean up without risk.
- [x] 8. As a writer, I want yesterday's text right below today's, so that nothing goes away at midnight.
- [x] 9. As a writer, I want to keep writing in yesterday's text on the home page, and to copy from it, so that I continue where I stopped.
- [x] 10. As a writer, I want to reach older days in place, so that I do not need the date menu.
- [x] 11. As a writer, I want a long day to be cut with **Mostrar tudo**, so that it does not push the rest away.
- [x] 12. As a user in a hurry, I want `Cmd+V` to work without clicking the note first, so that saving takes one gesture.
- [x] 13. As a user, I want images and PDFs accepted the same way, so that I do not have to know the difference.
- [x] 14. As a user, I want a paste that cannot become a card to stay as text, so that I never lose it.
- [x] 15. As a user, I want the text I typed to survive a failed save, so that I never lose it.
- [x] 16. As a user, I want reminders in one line only when there is one, so that they do not take space from what I use.
- [x] 17. As a user, I want a past day to show what I wrote and saved that day, so that the history has the content.
- [x] 18. As a user of more than one notebook, I want each notebook to show its own text and cards, so that work and personal life do not mix.
- [x] 19. As a keyboard user, I want every card, link and button reachable with a visible focus, so that I can use the page without a mouse.
- [x] 20. As a writer who is typing at midnight, I want the cursor to stay in my text, so that the day turn does not interrupt me.
- [x] 21. As a writer, I want a card to keep its place when I add or remove text around it, on the home page and in notes, so that it does not jump when I open the note again.

---

## Architecture Gate

### 1. Bounded Context & Ubiquitous Language
- **Contexts**:
  - **Daily draft** (existing) gains one query: the daily notes of a notebook.
  - **Saved cards** (new, read only): which cards form the collection, and in which order. It owns no data; cards are still created, changed and trashed by the notes store.
  - **Today page** (existing): **Recentes** leaves out every daily note.
  - **Media layout** (existing) gains one rule: a card keeps its place in the text when the text changes.
- **Package Ownership**:
  - New `src/main/saved-cards/domain/saved-cards.cjs`: the pure selection and order.
  - New `src/main/daily-draft/application/list-daily-notes.cjs`: the query. Changed `domain/ports.cjs`, the SQLite adapter and `compose.cjs`.
  - Changed `src/main/today-page/domain/today-page.cjs`: receives the ids of the daily notes.
  - Changed `src/main/store.cjs`: composes the two read models into the snapshot and accepts the `saved` view. The file does not grow (320 lines).
  - New `src/renderer/home/day-cards.js`: the cards of a day inside its editor. New `src/renderer/home/previous-days.js`: which previous days are shown, their headings and the cut of long ones. The editor itself is the one of `daily-draft-editor.js`, which now handles more than one daily note at a time. New `src/renderer/home/home-paste.js`: paste and drop on the home page.
  - Changed `src/shared/media-layout/domain/layout.js` (`follow`) and `src/main/media-layout/` (applies it when a note is saved).
  - Changed `src/renderer/media-layout/render.js`: draws the cards of more than one editor on the same page; today it assumes only the note page.
  - New `src/renderer/saved/saved-page.js`, and `saved.css`: the page. The card itself is the one of `cuts.js`.
  - Changed `src/renderer/editor-host.js`: `createTaskEditor` accepts an optional `onMedia` handler. Task descriptions and comments do not pass it and do not change.
  - Changed `src/renderer/home/`: `home-page.js`, `daily-draft-editor.js`, `home-reminders.js` (one line), `home-recent-notes.js`, `home.css`.
  - Changed `src/renderer/cuts.js` (a completed preview also redraws the card on the home page and in **Guardados**), `renderer.js` (view routing), `notebook-ui.js` (tabs on **Guardados**), `index.html`.
- **Ubiquitous Terms**:
  - `Cartão` / card: a non-trashed link, image or PDF of a note (`cuts`).
  - `Guardados` / saved cards: the cards of the non-trashed notes of a notebook.
  - `Previous day`: a day before today whose daily note, in the active notebook, is not empty.
  - `Place of a card`: the block of the note at which the card is drawn.
- **Approved exception**: Saved cards has only a `domain/` package, for the reason approved for Today page in spec 022: no storage, no integration and no channel of its own.

### 2. Aggregate Root & State Transitions
- No new aggregate, table or column, and no migration. Notes, cards and `daily_drafts` keep their state machines.
- View state, not stored: the reminder list open or closed, how many previous days are shown, and which long days are open. It resets when the page is drawn and is kept when a save refreshes the rows.
- **Invariants**:
  1. A paste on the home page ends as a card or as text in the daily note of the notebook where it was made, never in neither.
  2. **Guardados** contains exactly the non-trashed cards of the non-trashed notes of the active notebook, each once.
  3. Opening a card changes no data.
  4. The previous days contain only daily notes of the active notebook, of days before today, not trashed and not empty when the page was drawn. Each edit is saved to the note where it was typed.
  5. A pending text is discarded only after the store confirms it was saved, and it never replaces a newer text of the same note.
  6. The stored record of each day (`daily_pages`) does not change.
  7. The app reaches the internet only for an address pasted alone, as today.
  8. After a save, a card is at the same paragraph as before it, while that paragraph exists. If it was removed, the card goes to the nearest paragraph above it, or to the first one. A card is never removed because its text was.

### 3. Commands, Queries & Domain Ports
```javascript
/** @typedef {{ day: string, noteId: string }} DailyNoteRef */
/** @typedef {{ id: string, noteId: string }} SavedCardRef */

/** Daily draft: listDailyNotes({ notebookId }) -> { all: DailyNoteRef[], filled: DailyNoteRef[] }  newest first, trashed notes left out */
/** DailyDraftRepositoryPort gains: dailyNotes(notebookId: string): { day: string, noteId: string, title: string, body: string, media: number }[] */
/** Saved cards: savedCards({ notes, activeNotebook }) -> SavedCardRef[]  newest first */
/** Media layout: follow({ placements, before, after }) -> SavedPlacement[]  before and after are editor documents */
/** Today page: todayPage({ reminders, notes, notebooks, activeNotebook, dailyNoteIds }) */
```
- `savedCards` returns references. The card data stays in one place, `notes[].cuts`, so a completed preview updates both the note and the collection.
- Creating a card uses the existing commands: `startDailyDraft`, then the link, image or PDF import.

### 4. IPC Contract & External Input Validation

| Channel | Change | Payload | Result | Errors |
| :--- | :--- | :--- | :--- | :--- |
| `notebook:state` and every channel that answers with the snapshot | Adds `savedCards` and `dailyDraft.days` (`filled`) | — | snapshot | — |
| `notebook:action` (`view:select`) | Accepts `view: 'saved'` | `{ view }` | snapshot | `Seção inválida.` |
| `daily-draft:start`, `cuts:link`, `cuts:image`, `cuts:pdf`, `cuts:open`, `notebook:open-link` | Unchanged; now also used by the home page and **Guardados** | as today | as today | as today |

- No channel is added. The address is still validated by the renderer (`cutUrl`) and again by the main process (`webUrl`), and the fetch keeps its limits and its refusal of private addresses.

---

## Implementation Decisions

1. **Order of a paste**: save the pending text, make sure the daily note exists, then import with that note id and the position of the current paragraph. These steps run in the existing save chain of the draft, so two quick pastes keep their order. The draft is captured at the paste, so changing notebooks meanwhile does not redirect the card.
2. **Position**: the card is anchored to the paragraph where the caret was. The home page and the note page read the same position, so the card is in the same place in both.
3. **Import function**: the import in `cuts.js` is tied to the open note and its history. The home page calls the same preload functions from `home-paste.js`, and does not simulate an open note.
4. **`onMedia`**: when `createTaskEditor` receives this handler, pasted or dropped files and addresses pasted alone go to it as `{ files, url, line }`, in place of `attachImages`.
5. **`Cmd+V` without focus** (D8): a document `paste` listener acts only when the view is the home page, the day is today, no dialog is open and the focus is not in an editable field. A link, image or PDF becomes a card; text goes to a new paragraph at the end of the note. The card goes to a new paragraph at the end, and the cursor is left there, ready to write.
6. **Failed save**: `saveHomeDraft` puts the document back when the update fails, unless a newer one is already pending. `openNotebook` stops when there is still pending text, so the notice and the text stay on screen. A page drawn again shows the pending text, and the day turn waits for it. When the window is closed and the text still cannot be saved, the window stays open and says so; closing once more leaves, as a note page already does.
   - **Newer text**: each draft keeps the version it was written over. Before the save, in the same step of the queue, `src/shared/document-merge.js` joins the pending text to what the note has now, paragraph by paragraph. Changes in different paragraphs are joined in place; a paragraph changed on both sides keeps both texts; a removed one stays if the other side wrote in it.
   - **Open note page**: when the note was opened before the automatic save, its page is drawn again with the text from the home page, keeps the cursor, and its undo starts from there.
7. **Several editors**: `daily-draft-editor.js` keeps one draft per daily note on the page, each with its own timer, save chain and undo. Leaving the page, changing notebooks and closing the window flush all of them. The text comes from `state.notes`, already in the snapshot.
8. **Plain addresses**: `Cmd`+click on an `http` or `https` address in a home page editor opens it. The address is read from the text under the pointer; the stored document does not change.
9. **Refresh**: a save redraws **Recentes**, never an editor or a card. The list of previous days changes only when the page is drawn or **Ver dias anteriores** is clicked. A completed preview changes only its own card.
10. **Day turn**: the pending texts are saved, empty notes are swept (spec 017), and the page is drawn again; the text just written becomes the first previous day. If the cursor was in it, it returns to the same place.
11. **Previous day left without text**: the editor stays on the page until it is drawn again. Afterwards the note follows spec 017: without title, text or cards, it goes to the trash at the next sweep.
12. **Cards inside the editor**: they are drawn by the functions of the note page (`mountMediaGroups`, `cutCard`) and are not part of the text: reading, saving and undo ignore them, as in notes. On the home page a card has only **Abrir** and **Mover para a lixeira**; an undo that draws the editor again puts the cards back.
13. **Keep the place**: when a save brings a new document, the line number of each card is recomputed in the same transaction. `follow` finds the block at the old line, by block id, and returns its line in the new document. It needs no new column. Notes without a structured document keep the current behavior. The recomputed number is a consequence of the text, not a layout step of its own in undo and redo. When an undo restores the places of the cards itself, its save says so (`cardsPlaced`), and they are not moved twice.
14. **Images**: loaded with `loading="lazy"`, so a large collection does not read every file at once.
15. **File limits**: new files stay under 250 lines. `main.cjs` (337) and `store.cjs` (320) do not grow, and `run.cjs`, already above the limit, does not grow.
16. **Dependency direction**: `saved-cards.cjs` imports nothing from Electron, `node:sqlite`, `fs` or the DOM.

---

## Testing Decisions

Tests assert behavior through the existing seams: the store snapshot over a temporary directory, the IPC handlers and the Electron smoke runner. Each item is a Red-Green cycle. The failed save (problem 5) and the card position (problem 6) start with a test that fails on the current code.

### Unit Tests
- `tests/saved-cards.test.cjs` (new): active notebook only; trashed notes and trashed cards left out; links, images and PDFs; newest first; ties by creation order; empty list.
- `tests/today-page.test.cjs`: **Recentes** leaves out today's and older daily notes.
- Previous days: blank body, only spaces, only cards, only a title.
- `tests/media-follow.test.cjs` (new), `follow`: lines added above, removed above, a paragraph split, moved or removed, two cards in one paragraph, a grouped row, a multi-line block (table, code), an unknown block.
- `tests/document-merge.test.cjs` (new): one side alone, different paragraphs, the same paragraph, removals, no paragraph in common, the same formatted text in other pieces.

### Integration Tests (`tests/daily-draft-store.test.cjs`)
- The snapshot carries `savedCards` and `dailyDraft.days`, and both change with the notebook.
- After the day turn, yesterday's note is the first previous day and today's is blank.
- A daily note that has only cards is not swept, and its cards stay in **Guardados**.
- Restoring a card or a note from the trash brings the card back to its place.
- After a line is added above and the store is reopened, the card is still at its paragraph. This test fails on the current code.
- `view:select` accepts `saved`; the app still opens on the home page.

### IPC Contract Tests
- The existing contracts pass without changes.

### Smoke Tests (no real network: the runner replaces the page fetch)
- New `tests/smoke/home-saved.cjs` (`--home-only`, or `--saved-only` alone), with a real `Cmd+V` where the clipboard is involved. The user's clipboard is restored at the end, as in the diagram smoke.
  - A link pasted in a blank daily note creates the note and the card, inserts no text, and is completed when the preview arrives; the same when the preview fails.
  - Text with an address inside stays text.
  - `Cmd+V` without focus; no effect on a past day, with a dialog open or in the search field.
  - An image pasted and a PDF dropped become cards; a refused file shows the notice.
  - When the card cannot be created, the address stays as text.
  - A paste followed at once by a click on another notebook tab keeps the card in the first notebook.
  - The card is drawn in the text with its image; typing above, below and beside it saves the text and keeps the card in its place, also after reopening the page.
  - Undo and redo of text keep the cards on the page.
  - **Guardados**: opening a note, trashing a card, notebook tabs, back arrow.
  - Previous days: "Ontem" below today; typing there saves to yesterday's note and changes neither today's note nor its place; a link pasted there belongs to yesterday's note; `Cmd`+click on an address; a long day cut and opened; **Ver dias anteriores**.
  - Typing in today's note and in yesterday's, then clicking another notebook tab before the autosave, keeps both texts in their notes.
  - The day turn while typing keeps the cursor and the text.
  - A save that fails keeps the text, and a click on a tab does not discard it.
  - `tests/smoke/home-newer-text.cjs` (new, same command): a note edited on its page while the home page text is pending, or opened before the automatic save, ends with both texts; undo on the note page does not remove the text from the home page.
- `tests/home-smoke.js` and `tests/smoke/home-layout.cjs`: new section order, the reminder line, one column at every width, a card that fits a narrow page.
- `tests/smoke/run.cjs` (past day): the text and the cards of that day.

### Regression Tests
- `npm test` and the default smoke suite pass. Pasting in notes, task descriptions and comments does not change.
- The daily note cases of specs 012, 016, 017 and 022 pass; only the assertions this specification supersedes change.

### Visual Verification
- The user checks the running app with fictional data, in the default and in a narrow window, with a YouTube link, with an empty and a full collection.

---

## Acceptance Criteria

- [x] 1. A link pasted alone on the home page becomes a card in the text at once, with the preview image when the site has one, and is completed or marked "Sem prévia" later.
- [x] 2. No paste is lost: it ends as a card or as text in the notebook where it was made.
- [x] 3. The user can write above, below and beside a card, and the card keeps its place, also after reopening the app and in the note page.
- [x] 4. **Guardados** shows all the cards of the active notebook, newest first.
- [x] 5. Opening a card does not move or remove it; trashing it can be undone in **Lixeira**.
- [x] 6. After the day turn, yesterday's text is on the home page, below today's note, and can be edited and copied there.
- [x] 7. Older days open in place, and long days are cut with **Mostrar tudo**.
- [x] 8. A past day shows its text and its cards.
- [x] 9. Reminders take one line, only on days that have one, and none is hidden without a visible count.
- [x] 10. A failed save keeps the pending text, also when the user clicks another notebook, and it never covers a newer text of the same note.
- [x] 11. Pasting in notes, tasks and comments behaves as before.
- [ ] 12. The running app matches the agreed layout, as verified by the user.
- [x] 13. All unit, integration, smoke and regression tests pass.
- [x] 14. Quality checks (`npm test` on Node 22+, `node --check` on changed files, affected smoke tests) pass with 0 errors.

---

## Out of Scope

- Changes to the kanban, the boards, the sidebar or the names in it.
- Converting addresses already saved as text into cards.
- Folders, tags, filters or a separate search inside **Guardados**. `Cmd+F` already finds cards by title, description and address, and opens their note.
- Merging repeated links. The same address pasted twice gives two cards.
- Updating the preview of an old card.
- Dragging, resizing or grouping cards on the home page. The note page keeps those tools.
- "Remind me tomorrow" on a card.
- Saving without opening the app: dropping on the bubble, a global shortcut or the macOS share menu.

---

## Further Notes

- **Why no "seen" mark**: the user said a saved link is still useful afterwards. A mark would add work and hide things again.
- **How to tell whether it worked**: the user finds yesterday's link without the history or the search. If **Guardados** becomes one more forgotten place, the answer is to make old cards easier to reach from the home page, not to add a menu item.
- **Order of approval**: spec 022 is still in `Waiting Approve`. This specification removes its margin, so the two can be reviewed in the app together, but each has its own approval.
- **Spec 022 slice 2** ("Em andamento", tasks in progress in place of the home kanban) is left open: the user barely uses the kanban, so there is no evidence for it yet.
- **Documentation to update with the implementation**: `README.md` ("O seu dia numa página" and its image), `docs/USER_GUIDE.md` (opening, "Página do dia", "Imagens, PDFs e links"), `docs/DESIGN.md` (home page), `docs/DEVELOPMENT.md` (home smoke), `scripts/capture-readme.cjs` and the home page parts of `site/index.html`.
- `docs/USER_GUIDE.md` has three paragraphs in English in "Imagens, PDFs e links"; they are translated when that section is updated.
- Approved by the user on 2026-12-22.
