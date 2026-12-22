# Specification: Clean Home Sheet — The Home Page Shows Only Today

- **Specification ID**: 022
- **Date**: 2026-12-22
- **Slug**: clean-home-sheet
- **Status**: Implemented
- **Owner**: Home page (`src/renderer/home/`), Today page read model (`src/main/today-page/`)
- **Related Specification**: [008 — Pipelines](008-2026-10-07-pipelines.md), [012 — Attached sidebar and daily home](012-2026-10-15-attached-sidebar-and-daily-home.md), [016 — Untitled daily note and link to the note](016-2026-11-01-daily-note-title-and-link.md), [017 — Empty daily notes go to the trash](017-2026-11-22-empty-daily-note-trash.md), [020 — Window bubble](020-2026-12-21-window-bubble.md)

---

## Context & Background

The home page (spec 012) stacks five foldable sections: **Nota do dia**, **Conexões** beside **Lembretes de hoje**, **Últimas notas** as three cards, and the kanban of the most recently created pipeline. The user uses the app daily and reported (2026-12-22) that the home page, and the distribution of features on it, is chaotic. The notebook style stays.

A product and a design review, judged by a project manager role, proposed four slices:

1. **Clean sheet** (this specification).
2. **Em andamento**: a short list of tasks in progress replaces the home kanban.
3. **Names and menu**: "Caderninho" becomes "Hoje", and the sidebar is regrouped.
4. **Diary**: a past day shows the daily note of that day.

Slices 2 to 4 need their own specifications and approvals. After this one, the home page still has its kanban, the sidebar still says "Caderninho", and past days still do not show their daily note.

The daily note itself (creation on the first character, autosave, one per notebook per day, day turn, empty-note sweep) does not change.

### Decisions settled with the user (2026-12-22)

The user received the proposal with a drawing of the final home page and asked for this specification.

1. The home page is the page of today: the user writes on the sheet, and what has a time stays in the margin.
2. The daily note is written straight on the paper, without a box, as the main area.
3. Reminders become rows in the margin, from every notebook, with the notebook name when it is not the active one.
4. **Últimas notas** becomes **Recentes**: three rows, from the active notebook only.
5. The related graph (**Conexões**) leaves the home page. It stays on the note page.
6. The date at the top, with **‹ Hoje ›** beside it, is the only day navigation.
7. The kanban stays, at the bottom, until the user has used the clean sheet for some days.
8. Clicking a notebook tab on the home page stays on the home page.
9. Paper, binding, notebook tabs and the handwritten date stay.

### Details proposed here and approved with this specification (2026-12-22)

The proposal did not state these. The user approved them, and the package exception in the Architecture Gate, with the specification.

| # | Detail | Rule |
| :--- | :--- | :--- |
| D1 | Boards in **Recentes** | Included, with the board icon, as today's list already includes them. |
| D2 | Daily note in **Recentes** | Today's daily note is left out: it is already on the sheet. |
| D3 | Untitled note in **Recentes** | The row shows the first non-blank line of its text; without text, "Sem título". |
| D4 | Number of reminders | Up to five open reminders; **+ N** shows the rest in place. |
| D5 | Reminders that already rang | Grouped in one line, **N já tocaram**, which opens in place. |
| D6 | One column | Reminders come before the daily note, so a long note never pushes them out of sight. |
| D7 | Fold arrows | Removed from every section except the kanban. |
| D8 | Opening from the bubble | Always lands on today, even when the page was showing a past day. |

### Superseded decisions

- Spec 012: 5.2 and 7 (graph card), 8 (reminders card), 9 (three note cards), 10 (every section foldable; only the kanban still folds), and the parts of 11 about the day picker in the toolbar and the day pager at the bottom.
- Spec 008, decision 18: only the fold of strips other than the kanban. The home kanban itself is unchanged.

---

## Problem Statement

### 1. Everything on the page has the same weight

Five sections share the same 19 px heading with an icon, and content sits in boxes inside boxes. Nothing tells the user where to look first. The largest block is the related graph, which offers no action for the day and stretches the reminders card beside it.

### 2. The page mixes notebooks without saying so

The daily note, the graph and the kanban belong to the active notebook. Reminders and recent notes come from every notebook (`ensureDaily` in `store.cjs`), and no row says which one.

### 3. The same note appears up to three times

Writing the daily note makes it the latest note. It is then the text on the page, the center of the graph and the first card of **Últimas notas**.

### 4. A notebook tab leaves the home page

`openNotebook` keeps the current view only for the four content sections. On the home page a tab opens **Notas**, so the user cannot switch to the daily note of another notebook from the page that shows it. This contradicts decision 6.4 of spec 012. The home smoke does not catch it because it dispatches `notebook:select` directly instead of clicking the tab.

### 5. The bubble can open on a past day

`landOnDailyNote` changes the view only when the active view is not the home page. With the home page on a past day, the notebook expands on that day, which has no daily note. This contradicts Q5 of spec 020.

### 6. Three controls change the day

The day picker in the toolbar, **Voltar a hoje** and the arrows at the bottom do the same job, and the day appears again as the page number.

---

## Solution

1. The home page has a date line and two regions: the **sheet** (daily note, then **Recentes**) and the **margin** (**Lembretes**), separated by one vertical hairline. The kanban follows at full width.
2. Boxes, section icons and fold arrows are removed, except in the kanban.
3. A pure read model in the main process, **Today page**, decides what **Lembretes** and **Recentes** show. The snapshot carries the result and the renderer only draws it.
4. The home graph and what exists only for it are deleted.
5. The date becomes the page heading and the day picker; **‹ Hoje ›** sits beside it.
6. Notebook tabs keep the home page open, and the bubble always lands on today.

### Layout

| Region | Content |
| :--- | :--- |
| Toolbar | Right: **+ Nova nota**, search. Left: empty. |
| Date line | Left: the date, handwritten, 28 px, ink ("Quinta-feira, 1 de outubro"). Right: **‹**, **Hoje**, **›**. A hairline below. |
| Sheet (left, flexible) | 1. **Nota do dia**, with **Ir para nota →** on the same line, then the editor straight on the paper. 2. A hairline, then **Recentes**, with **Ver todas** on the same line, and up to three rows. |
| Margin (right, 215 px) | **Lembretes** and its rows. |
| Bottom (full width) | The home kanban, unchanged. |

- **Two columns** when the overview is at least 560 px wide: the sheet takes the remaining width, with a 24 px gap that holds the 1 px vertical `--hairline`. This covers the default window (820 px) and the minimum one (760 px) with the sidebar collapsed.
- **One column** below 560 px, for instance with the sidebar open in the default window: date line, **Lembretes**, **Nota do dia**, **Recentes**, kanban. The vertical hairline is not drawn.
- **Type**: section headings 13 px/600 in `--muted`; rows 15 px; metadata 12 px; daily note 17 px. No text on the page below 12 px, except inside the unchanged kanban.
- **Scrolling**: the page scrolls as a whole. The daily note has a minimum height of 240 px and never scrolls by itself.

### Content rules

| Block | Shows | Empty state |
| :--- | :--- | :--- |
| **Nota do dia** | The editor of the active notebook's daily note, as today. | Placeholder "O que você quer registrar hoje?" |
| **Lembretes** | Today's reminders of every notebook. Open ones first: "Horário passou", then pending, each group by time. Row: time and title; below it, "Horário passou" when it applies and the notebook name when it is not the active one. Up to five rows, then **+ N**. Last line: **N já tocaram** (**1 já tocou**). | "Nada agendado para hoje." |
| **Recentes** | The three most recently updated notes and boards of the active notebook, without today's daily note. Row: title and the date of the last update (`30/09`), with the full date and time in the tooltip. | The block, its heading and its hairline are not shown. |
| Kanban | Unchanged: the most recently created pipeline of the active notebook. | Unchanged. |

- The **Lembretes** heading opens the reminders section on today's page. A row opens what it opens today.
- **+ N** and **N já tocaram** open and close their rows in place. They start closed each time the page is drawn (opening it, changing day or notebook) and keep their state when a save or a reminder refreshes the rows.
- When every reminder of the day already rang, the block shows only **N já tocaram**.

### Past days

A past day stays a read-only record. The sheet shows only **Recentes**, with the notes recorded that day (up to three, from every notebook), and the margin shows every reminder recorded that day, with "Horário passou" or "Já tocou" where it applies, without limit or grouping. Past pages show no notebook names, because the record does not hold them. There is no daily note and no kanban, as today. The date and **‹ Hoje ›** work the same way.

---

## Practical Gains & Operational Outcomes

1. **One place to look first**:
   - *Before*: five sections of equal weight; reminders share a row with a large graph.
   - *Now*: the daily note is the page, and the day's reminders are beside it.
2. **Clear scope**:
   - *Before*: reminders and recent notes of other notebooks look like they belong to the active one.
   - *Now*: recent notes belong to the active notebook, and a reminder from another one says so.
3. **Notebook switching**:
   - *Before*: a tab on the home page opens **Notas**.
   - *Now*: the tab shows that notebook's daily note, on the same page.
4. **Less work while typing**:
   - *Before*: the home page asks for the related pages of the latest note after each pause.
   - *Now*: it asks for nothing.

---

## User Stories

- [x] 1. As a writer, I want the daily note straight on the paper and first on the sheet, so that opening the app means writing.
- [x] 2. As a writer, I want the daily note to grow with my text, so that I never scroll inside a box.
- [x] 3. As a writer, I want **Ir para nota →** to stay beside the daily note heading, so that I can still open the note page.
- [x] 4. As a planner, I want today's reminders in the margin, so that I see them while I write.
- [x] 5. As a planner, I want reminders from every notebook, so that I never miss a time because another notebook is open.
- [x] 6. As a planner, I want the notebook name on a reminder from another notebook, so that I know where it comes from.
- [x] 7. As a planner, I want reminders whose time passed first, so that I can reschedule them.
- [x] 8. As a planner, I want the reminders that already rang grouped in one line, so that they do not compete with what is still to come.
- [x] 9. As a planner, I want to open the remaining reminders in place, so that a busy day hides nothing, including reminders of other notebooks that the calendar of the active one does not show.
- [x] 10. As a writer, I want the last three pages I edited in this notebook, so that I can continue them.
- [x] 11. As a writer, I want today's daily note left out of **Recentes**, so that the page does not repeat itself.
- [x] 12. As a writer, I want an untitled note to show its first line, so that I can tell past daily notes apart.
- [x] 13. As a board user, I want boards in **Recentes** with their icon, so that I can tell them from notes.
- [x] 14. As a user, I want to click a notebook tab and stay on the home page, so that I see that notebook's daily note.
- [x] 15. As a writer, I want my last keystrokes saved in the right notebook when I click another tab, so that nothing is lost or misplaced.
- [x] 16. As a user, I want to click the date to choose a day, and **‹ Hoje ›** beside it, so that there is one place to change the day.
- [x] 17. As a user, I want the bubble to open on today with the cursor in the daily note, so that a quick note always lands in the right place.
- [x] 18. As a user, I want the kanban to stay at the bottom, interactive and foldable, so that I can judge the clean page before deciding about it.
- [x] 19. As a user, I want sections I had folded to show again, so that nothing stays hidden after the arrows are gone.
- [x] 20. As a user with a narrow window or an open sidebar, I want one column with reminders before the note, so that the page stays readable.
- [x] 21. As a user, I want past days to keep the notes and reminders they recorded, so that history does not change.
- [ ] 22. As a keyboard user, I want every row, the date and the day arrows reachable with a visible focus, so that I can use the page without a mouse.

---

## Architecture Gate

### 1. Bounded Context & Ubiquitous Language
- **Context**: Today page (new, read only). It owns no data: it selects and orders what the home page shows for today. Daily draft, Pipelines and the notes store are unchanged.
- **Package Ownership**:
  - New `src/main/today-page/domain/today-page.cjs`: the pure selection rules for reminders and recent pages.
  - New `src/renderer/home/home.css`: every style rule used only by the home page.
  - Changed `src/main/store.cjs`: composes the read model into the snapshot; the foldable strips are reduced to the kanban. The file does not grow.
  - Changed `src/main/daily-draft/infrastructure/sqlite-daily-draft-repository.cjs`: its migration deletes the retired fold settings beside `home_fold_latest`.
  - Changed `src/renderer/home/`: `home-page.js` (date line, regions, day navigation), `daily-draft-editor.js`, `home-reminders.js`, `home-recent-notes.js`, `home-kanban.js` (heading only, if the shared strip markup changes).
  - Changed `src/renderer/notebook-ui.js` (tabs on the home page), `src/renderer/window-bubble.js` (always today), `src/renderer/related-ui.js` (no home graph), `src/renderer/index.html` (scripts and stylesheet).
  - Changed `src/main/related/` (`presentation/ipc.cjs`, `compose.cjs`), `src/main/main.cjs` (wiring) and `src/main/preload.cjs`: the refresh channel is removed.
  - Deleted `src/renderer/home/home-graph.js`.
- **Ubiquitous Terms**:
  - `Folha` / sheet: the main region, with the daily note and **Recentes**.
  - `Margem` / margin: the side region with **Lembretes**.
  - `Open reminder`: a reminder of today that has not rung, pending or with its time passed (`expired`).
  - `Rung reminder`: a reminder of today that already rang (`fired`).
  - `Recentes`: the latest updated notes and boards of the active notebook, without today's daily note.
- **Approved exception**: the Today page context has only a `domain/` package. It has no storage, no external integration and no channel of its own, so `application/`, `infrastructure/` and `presentation/` would be empty wrappers. Owner: Today page.

### 2. Aggregate Root & State Transitions
- No aggregate and no persisted state. The read model is a function of the snapshot data.
- The open or closed state of **+ N** and **N já tocaram** is view state in the renderer and is not stored.
- **Invariants**:
  1. **Recentes** contains only non-trashed notes and boards of the active notebook, never today's daily note, and at most three.
  2. Every reminder recorded for today is either open or rung, never both and never dropped. **+ N** always equals the number of open reminders not shown.
  3. The read model never changes `daily_pages`. The stored record of each day keeps its current content and rules, so past pages show the same data as before.
  4. The read model always describes today, whatever day is selected.
  5. A pending daily note edit is saved to the notebook where it was typed before another notebook becomes active.

### 3. Commands, Queries & Domain Ports
```javascript
/** @typedef {{ id: string, name: string }} NotebookRef */
/** @typedef {{ id: string, title: string, due: string, expired: boolean, sourceActionId: string | null, notebook: NotebookRef | null }} ReminderRow  notebook is null for the active one */
/** @typedef {{ id: string, type: 'notes' | 'boards', title: string, updated: string }} RecentRow  title already resolved (D3) */
/** todayPage({ reminders, notes, notebooks, activeNotebook, dailyNoteId }) -> { reminders: { open: ReminderRow[], rung: ReminderRow[] }, recent: RecentRow[] } */
```
- No port: the function receives plain data and has no dependency.
- `reminders` is today's stored record. The notebook of a reminder is resolved through its note in `notes`.

### 4. IPC Contract & External Input Validation

| Channel | Change | Payload | Result | Errors |
| :--- | :--- | :--- | :--- | :--- |
| `notebook:state` and every channel that answers with the snapshot | Adds `todayPage`; `homeFolded` has only `pipeline` | — | snapshot | — |
| `notebook:action` (`home:fold`) | `strip` accepts only `'pipeline'` | `{ strip, folded }` | snapshot | `Faixa inválida.` |
| `related:refresh` (`relatedRefresh()`) | Removed, with its preload function | — | — | — |

- No channel is added. The other channels keep their validation.

---

## Implementation Decisions

1. **Selection in the main process**: the renderer no longer filters, orders or limits recent pages. It limits only how many open reminders are visible before **+ N**.
2. **Recent order**: by `updated`, newest first; ties keep the order the store uses today (`rowid`, newest first).
3. **Resolved title**: the trimmed title; if blank, the first non-blank line of the body; if there is none, "Sem título". On past days the recorded title is used, then the recorded excerpt, then "Sem título".
4. **Reminder order**: expired before pending, then by `due`. Rung reminders are ordered by `due`.
5. **Fold settings**: the migration deletes `home_fold_draft`, `home_fold_graph`, `home_fold_reminders` and `home_fold_notes`. `home_fold_pipeline` is kept.
6. **Date line**: the date is the `h1` of the page and keeps the Excalifont accent. The native day `select` (`#daily-select`) covers it, transparent, so a click opens the system menu and the keyboard works as in any `select`. The focus ring is drawn around the date.
7. **Day buttons**: **‹** and **›** move between recorded days, as today. On today's page **Hoje** and **›** are disabled; on the oldest page **‹** is disabled. **Voltar a hoje**, the bottom pager and the page number of the home page are removed. The page number of the other views stays.
8. **Two columns**: a container query on `#daily-overview`. In the document, the sheet comes before the margin, so the focus order follows the default layout; in one column, only the visual order changes.
9. **Notebook tabs**: on the home page, `openNotebook` first awaits `flushHomeDraft()`, then selects the notebook and draws the home page again. The selected day is kept. From **Cadernos**, **Lixeira** and **Ajustes**, a tab still opens **Notas**.
10. **Bubble**: before expanding, the page goes to today whenever the active view is not the home page or the selected day is not today. When it is already on today, nothing is drawn again, so the caret and any pending edit are kept.
11. **Graph removal**: `home-graph.js`, the `openCenter` variant of `renderRelatedGraph`, the home branch of `refreshRelated`, the `related:refresh` channel and the `.home-graph` styles are deleted. The related dialog and the note footer do not change.
12. **Styles**: rules used only by the home page move from `style.css`, `shell.css` and `pipelines.css` to `home/home.css`, and the ones the new page does not use are deleted. Colors and sizes come from the existing tokens.
13. **Refresh while typing**: saves and reminder alerts redraw only the rows of **Lembretes** and **Recentes**, never the daily note editor.
14. **File limits**: every new or changed home file stays under 250 lines. `store.cjs` (320 lines) does not grow, and `style.css`, already above the limit, only shrinks.
15. **Dependency direction**: `today-page.cjs` imports nothing from Electron, `node:sqlite`, `fs` or the DOM.

---

## Testing Decisions

Tests assert behavior through existing seams: the store snapshot over a temporary data directory, the IPC handlers and the Electron smoke runner. The one new seam is the pure `todayPage` function. Each item below is a Red-Green cycle; the two defects (notebook tab, bubble) start with a smoke that fails on the current code.

### Unit Tests (`tests/today-page.test.cjs`)
- Recent pages: active notebook only; trashed pages, today's daily note, reminders and pipelines left out; boards included; newest first; at most three; empty list.
- Resolved title: title, first non-blank line, "Sem título".
- Reminders: expired first, then by time; rung ones apart; notebook reference only for other notebooks; none dropped when there are more than five.

### Integration Tests (`tests/daily-draft-store.test.cjs`, `tests/pipelines-store.test.cjs`, `tests/store.test.cjs`)
- The snapshot carries `todayPage`, still about today while a past day is selected.
- Switching notebooks changes **Recentes** and the notebook names on reminders.
- The recorded content of a past day is the same before and after switching notebooks.
- Reopening the store deletes the four retired fold settings and keeps `home_fold_pipeline`; `home:fold` accepts `pipeline` and rejects every other strip.

### IPC Contract Tests (`tests/related-ipc.test.cjs`)
- `related:refresh` is no longer registered; the other related channels are unchanged.

### Smoke Tests
- `tests/home-smoke.js` (`--home-only`):
  - Order of the regions, no graph, no cards, and a fold arrow only on the kanban.
  - The daily note grows past 320 px without its own scroll bar.
  - A real click on a notebook tab, right after typing and before the autosave, stays on the home page, shows the other notebook's daily note and leaves the text in the first one.
  - Reminders: notebook name on one from another notebook, **+ N** with six open ones, **N já tocaram**, and both kept open after a save.
  - **Recentes**: rows open their page; the daily note is not listed; the block is absent in an empty notebook.
  - Date menu, **‹**, **›** and **Hoje**, with their disabled states; a past day without the daily note or kanban.
  - Two columns at 820 and 760 px with the sidebar collapsed; one column, reminders first, at 820 px with the sidebar open.
- `tests/smoke/bubble.cjs` (`--bubble-only`): collapsing on a past day and expanding lands on today with the cursor in the daily note.
- `tests/mac-shell-smoke.js` (`--mac-shell-only`): date casing and Excalifont, and the height of the toolbar controls without the day picker.
- `tests/related-smoke.js` and the geometry check in `tests/smoke/run.cjs` (`--related-only`): the home graph checks are removed; the note footer and dialog checks stay.
- `tests/pipelines-smoke.js` (`--pipelines-only`): new section order; the fold check moves from the notes to the kanban.

### Regression Tests
- `npm test` and the default smoke suite pass. Tests change only where they asserted behavior this specification removes.
- The daily note cases of specs 012, 016 and 017 (first character, autosave, trash, day turn with a pending save, past-day sweep) pass without changes to their assertions, apart from selectors.

### Visual Verification
- The user checks the running app against the drawing of 2026-12-22, in two columns and in one.

---

## Acceptance Criteria

- [x] 1. The home page shows the date line, the daily note and **Recentes** on the sheet, **Lembretes** in the margin and the kanban at the bottom, without boxes, section icons or arrows outside the kanban.
- [x] 2. The daily note has no box and no scroll of its own, and keeps the behavior of specs 012, 016 and 017.
- [x] 3. **Recentes** follows D1 to D3 and shows only the active notebook.
- [x] 4. **Lembretes** shows today's reminders of every notebook, names the other notebooks, and hides none without a visible count that opens them.
- [x] 5. The graph is gone from the home page and unchanged on the note page.
- [x] 6. The date, **‹**, **Hoje** and **›** are the only day controls.
- [x] 7. A notebook tab keeps the home page open, and a pending edit stays in the notebook where it was typed.
- [x] 8. The bubble always opens on today, with the cursor in the daily note.
- [x] 9. Sections folded before the update are visible after it; the kanban keeps its fold state.
- [x] 10. The page uses two columns from 560 px of content and one column below it, with reminders first.
- [x] 11. Past days show the same recorded notes and reminders as before.
- [ ] 12. The running app matches the agreed layout, as verified by the user.
- [x] 13. All unit, integration, smoke and regression tests pass.
- [x] 14. Quality checks (`npm test` on Node 22+, `node --check` on changed files, affected smoke tests) pass with 0 errors.

---

## Out of Scope

- Replacing the home kanban with **Em andamento** (slice 2). Whether it happens depends on how the user uses the kanban after this one.
- Renaming "Caderninho" to "Hoje", regrouping the sidebar and renaming the "Pipelines" index (slice 3).
- The daily note on past days (slice 4).
- A calendar that shows every notebook.
- A "Relacionados:" line on the home page. It may come back in this form if the user misses the graph.
- New keyboard shortcuts.
- Any change to the daily note editor's commands (blocks, slash menu, images).

---

## Further Notes

- **Documentation to update with the implementation**: `README.md` (section "O seu dia numa página", screenshot and its description), `docs/USER_GUIDE.md` (opening, view table, "Página do dia"), `docs/DESIGN.md` (toolbar rule about the day picker, home page), `docs/DEVELOPMENT.md` (home smoke description), `scripts/capture-readme.cjs` (its `related:refresh` stand-in), `docs/images/pagina-do-dia.png` and the home page parts of `site/index.html`.
- **Why the recent list is not filtered in `ensureDaily`**: that function writes one record per day, shared by every notebook. Filtering there would make the history of a day depend on the notebook that was active when it was written.
- **Why the flush comes before the notebook changes**: today the pending edit is saved after the other notebook is drawn. The text reaches the right note, but when that save creates the note, it enables **Ir para nota** on the blank daily note of the new notebook.
- The sizes in **Layout** were computed from the current CSS (639 px of content at 820 px, 579 px at 760 px, with the sidebar collapsed), not measured in the running app.

### Implementation notes (2026-12-22)

- Story 22 and criterion 12 stay open until the user checks the running app: the visible focus ring and the final look are not asserted by any test.
- The layout checks (two columns, one column, note growth, text sizes) are in `tests/smoke/home-layout.cjs`, run by `--home-only`, because `tests/smoke/run.cjs` is already above the file limit.
- The home smoke draws the reminder rows from fixed data, so it does not depend on the time of day, and simulates the refresh after a save by calling `refreshHomePanels`. The selection from real reminders is covered by the unit and store tests.
- `tests/store.test.cjs` did not need changes; the snapshot tests are in `tests/daily-draft-store.test.cjs`.
- `docs/images/pagina-do-dia.png` is now captured in a 1080 × 1100 window, since the page is shorter.
- Approved by the user on 2026-12-22.
