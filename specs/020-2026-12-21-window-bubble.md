# Specification: Window Bubble — Collapse the Notebook into a Floating Icon

- **Specification ID**: 020
- **Date**: 2026-12-21
- **Slug**: window-bubble
- **Status**: Implemented
- **Owner**: Window shell (`src/main/bubble/`, `src/renderer/bubble/`, `src/main/main.cjs`)
- **Related Specification**: [012 — Attached sidebar and daily home](012-2026-10-15-attached-sidebar-and-daily-home.md)

---

## Context & Background

Today the notebook window can be minimized to the Dock, and reopening it takes a trip to the Dock or to Mission Control. The user mostly reopens the app to add a quick note to the daily note. They want the window to collapse into a small floating **bubble** with the app icon, always at hand, that expands back into the notebook, with animation, on a click.

### Decisions settled with the user (2026-12-21)

| # | Question | Decision |
| :--- | :--- | :--- |
| Q1 | What the compact state is for | Opening the app fast, mainly to add a note. No capture panel: a click on the bubble opens the full app, animated. |
| Q2 | Keyboard shortcut | None. |
| Q3 | Bubble look | The existing app icon alone, on a transparent background (changed on 2026-12-21; first a circle). |
| Q4 | How the window becomes a bubble | Minimizing collapses the window into the bubble, with animation, instead of sending it to the Dock. The red button still quits. |
| Q5 | Where the app opens from the bubble | On the day page, with the cursor in the daily note. |
| Q6 | Bubble placement | It floats above normal windows, not above full-screen apps. It can be dragged anywhere and keeps its position. |
| Q7 | The yellow traffic-light button | It also ends in the bubble. The window uses the native macOS buttons, and Electron reports a minimize only after macOS has played its own animation into the Dock, without a way to cancel it. So the yellow button shows the Dock animation first, then the window leaves the Dock and the bubble appears. `Cmd+M` and **Janela > Minimizar** are menu items the app controls, so they collapse straight into the bubble with its own animation. |

---

## Problem Statement

### 1. Reopening the notebook is slow
A minimized window sits in the Dock among other apps. Getting back to it, and then to the daily note, takes several steps, which is too much for a one-line note.

### 2. The app has no compact form
The window is either open (at least 760 px wide) or out of sight. Nothing on screen says "the notebook is one click away".

---

## Solution

1. **Collapse**: minimizing hides the notebook window and shows the bubble at its saved position. The notebook content shrinks towards the bubble and fades out (about 200 ms) before the window hides.
2. **Bubble window**: a separate, frameless, transparent 56 × 56 px window showing only the app icon. It floats above normal windows (`floating` level), appears on every desktop (Space), and stays out of full-screen apps. It has no Dock entry of its own.
3. **Expand**: a click on the bubble hides it, shows the notebook window and plays the reverse animation: the content grows from the bubble's corner to its full size. The app lands on the day page with the cursor in the daily note.
4. **Drag**: dragging the bubble moves it; a press that moves less than 4 px is a click. The position is saved and clamped to a visible display on the next collapse, so a disconnected monitor never strands the bubble.
5. **Lifecycle**: the bubble exists only while the notebook is collapsed. A Dock click while collapsed expands the notebook as a bubble click does. Closing the notebook (red button or `Cmd+Q`) closes the bubble too, so the app still quits as it does today.

---

## Practical Gains & Operational Outcomes

1. **Quick note in one click**:
   - *Before*: Dock (or Mission Control) → restore → Caderninho → day page → click in the daily note.
   - *Now*: click the bubble → type.
2. **Always at hand**:
   - *Before*: a minimized window is out of sight.
   - *Now*: the bubble stays visible above other windows, wherever it was dragged.

---

## User Stories

- [x] 1. As a note taker, I want minimizing to turn the notebook into a bubble, so that it stays one click away.
- [x] 2. As a note taker, I want a click on the bubble to open the notebook, animated, on the daily note with the cursor ready, so that I can write at once.
- [x] 3. As a person with a busy screen, I want to drag the bubble anywhere and have it stay there, so that it never covers what I work on.
- [x] 4. As a person using full-screen apps, I want the bubble to stay out of them, so that it never covers a presentation or a video.
- [x] 5. As a person quitting the app, I want closing the notebook to close the bubble too, so that nothing is left behind.

---

## Architecture Gate

### 1. Bounded Context & Ubiquitous Language
- **Context**: Window shell (main process), with a small renderer page for the bubble and the collapse/expand animation in the notebook renderer.
- **Package Ownership**:
  - New `src/main/bubble/domain/bubble-state.cjs` — pure state machine of the window shell.
  - New `src/main/bubble/domain/bubble-position.cjs` — default position and clamping to a display's work area.
  - New `src/main/bubble/infrastructure/electron-bubble-window.cjs` — creates, shows, hides and moves the bubble window.
  - New `src/main/bubble/infrastructure/electron-ports.cjs` — notebook-window and screen adapters for the shell.
  - New `src/main/bubble/presentation/bubble-preload.cjs` — the bubble page's only bridge: report a pointer phase.
  - New `src/main/bubble/presentation/ipc.cjs` — bubble IPC (pointer phases, animation replies) with sender and value validation.
  - New `src/main/bubble/compose.cjs` — wires the state machine to the notebook window, the bubble window and the settings store.
  - New `src/renderer/bubble/bubble.html`, `bubble.css`, `bubble.js` — the bubble page: icon, click and drag.
  - New `src/renderer/window-bubble.js` — the notebook's collapse/expand animation and the "open on the daily note" step.
  - Changed `src/main/main.cjs` — routes minimize, Dock activation, a second launch, reminder notifications and close through the bubble shell.
  - Changed `src/main/settings/presentation/menu.cjs` — **Minimizar** (`Cmd+M`) collapses into the bubble.
  - Changed `src/main/preload.cjs` — the notebook's animation events (`onBubble`, `bubbleAnimated`).
- **Ubiquitous Terms**:
  - `Bubble`: the floating icon that stands for the collapsed notebook.
  - `Collapse`: notebook window → bubble.
  - `Expand`: bubble → notebook window, on the daily note.

### 2. Aggregate Root & State Transitions
- Persisted: the bubble position (`bubble_position` setting, `{ x, y }` in screen points).

```mermaid
stateDiagram-v2
  [*] --> Open
  Open --> Collapsing: Cmd+M / Janela > Minimizar
  Open --> Bubble: yellow button (after the macOS Dock animation, the window is restored hidden)
  Collapsing --> Bubble: animation done → notebook hidden, bubble shown
  Bubble --> Expanding: bubble click / Dock click
  Expanding --> Open: notebook shown, animation done, daily note focused
  Open --> [*]: close notebook / quit
  Bubble --> [*]: quit
```

- **Invariants**: the notebook and the bubble are never visible together outside an animation; a collapse or expand that is already running ignores a second request; the bubble position is always inside a display's work area when shown.

### 3. Commands, Queries & Domain Ports
```javascript
/** bubbleStep(state, event) -> state ; event: 'collapse' | 'collapsed' | 'minimized' | 'expand' | 'expanded' */
/** defaultBubblePosition(workArea) -> { x, y }   (bottom-right corner, 24 px margin) */
/** clampBubble(position, workAreas) -> { x, y } (nearest work area) */
/** parseBubblePosition(raw) -> { x, y } | null ; isClick(origin, cursor) -> boolean (moved < 4 points) */
/** BubbleWindowPort: { show({ x, y }), hide(), position() -> { x, y }, setPosition({ x, y }), close() } */
/** createBubbleShell(ports) -> { collapse(), minimized(), expand({ daily }), animated(reply), pointer(phase), close(), state() } */
```

### 4. IPC Contract & External Input Validation
- `bubble:pointer` (bubble page → main): `'start' | 'move' | 'end'`; accepted only from the bubble window's webContents. Main reads the cursor itself, as the notebook's own window move does; a press that moved less than 4 points is a click, otherwise the bubble follows the cursor and the clamped position is saved on `end`.
- `notebook:bubble` (main → notebook): `{ phase: 'collapse' | 'expand-prepare' | 'expand-play', origin?: { x, y }, daily?: boolean }`; `origin` is the bubble centre in window coordinates, `daily` asks to land on the daily note.
- `notebook:bubble-animated` (notebook → main): `'collapsed' | 'prepared' | 'expanded'`; accepted only from the notebook window. Each step also has an 800 ms fallback in main.

---

## Implementation Decisions

1. The animation runs in the notebook renderer, as a CSS transform (scale and opacity) on the app root with its origin at the bubble. The window is already transparent and has no shadow, so the shrinking content reads as the window shrinking, and the window's minimum size (760 px) is never changed.
2. The bubble is its own `BrowserWindow` (`frame: false`, `transparent`, `resizable: false`, `skipTaskbar`, `setAlwaysOnTop(true, 'floating')`, `setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false })`), loaded from a local file with its own preload and the same navigation and permission locks as the notebook.
3. Dragging is done by the bubble page sending pointer phases to main, not by `-webkit-app-region: drag`, because a drag region swallows the click.
4. Expanding reuses the existing home and daily-draft code: main asks the renderer to select the home and focus the daily note editor.
5. The "Manter na Frente" setting keeps applying to the notebook window only.
6. File limits: every new file stays under 250 lines; the domain files import nothing from Electron.

---

## Testing Decisions

### Unit Tests (`tests/bubble.test.cjs`)
- `bubbleStep`: every transition in the diagram; a second `collapse` while collapsing, or `expand` while expanding, is ignored; `expand` in `Open` is ignored.
- `defaultBubblePosition`: bottom-right corner with a 24 px margin.
- `clampBubble`: a position inside a work area is kept; one outside every work area moves to the nearest one.
- Bubble IPC validation: rejects unknown phases and replies, and senders other than the expected window.
- Shell flow with fake ports: collapse, the yellow-button path, the fallback timer, expand in two steps, the animation origin, click versus drag with the saved position, daily landing versus a reminder notification, and close.
- Window menu: **Minimizar** has `Cmd+M` and calls the collapse.

### Smoke Tests (`tests/smoke/bubble.cjs`, `--bubble-only`)
- Collapse through the menu action: the notebook window hides, the bubble window shows at the default position.
- A click on the bubble: the bubble hides, the notebook shows on the home, and the daily note editor has focus.
- A drag moves the bubble; after expand and collapse it comes back at the dragged position.
- The yellow-button path (`minimize` event) ends in the bubble with the notebook hidden and not minimized.
- Closing the notebook while collapsed closes the bubble.

---

## Acceptance Criteria

- [x] 1. `Cmd+M` and **Janela > Minimizar** collapse the notebook straight into the bubble; the yellow button ends in the bubble after the macOS Dock animation (Q7).
- [x] 2. A click on the bubble expands the notebook, animated, on the day page with the cursor in the daily note.
- [x] 3. The bubble floats above normal windows, appears on every desktop, and stays out of full-screen apps.
- [x] 4. The bubble can be dragged, and keeps its position across collapses and launches.
- [x] 5. Closing or quitting the app leaves no bubble behind.
- [x] 6. All unit and smoke tests pass; `npm test` and `node --check` on changed files pass with 0 errors; the packaged app starts.

---

## Out of Scope

- A capture panel or typing in the bubble.
- A global keyboard shortcut.
- Badges on the bubble (pending reminders, task counts).
- Windows and Linux behavior.

---

## Implementation Notes (2026-12-21)

- **Deviation — IPC contract**: the planned `bubble:click`, `bubble:drag { dx, dy }` and `bubble:drag-end` became one `bubble:pointer` channel with phases. Main reads the cursor and tells a click from a drag, so the bubble page cannot pass coordinates at all. The notebook channel is `notebook:bubble`, with a two-step expand (`expand-prepare` while the window is hidden, `expand-play` once it shows), because a hidden page runs no animation frames.
- **Addition — reminder notifications and a second launch**: both used to restore the window directly. They now expand from the bubble when it is showing; a notification passes `daily: false`, so it still opens the reminder's own note.
- **Addition — Dock activation**: `activate` now creates a window only when the notebook is gone (`liveWindow()`), since the hidden bubble window counts in `BrowserWindow.getAllWindows()`.
- **Smoke visibility**: the smoke runner hides every window to stay in the background, so `tests/smoke/bubble.cjs` records `show`/`hide` on `BrowserWindow` instead of drawing; the bubble click is a real mouse event sent to the bubble page.
- **Acceptance 3** is configured (`floating` level, every Space, not over full-screen apps) and the smoke checks the always-on-top level and size, but the behavior over other apps and Spaces needs the user's check in the running app.
- **File size**: `src/main/main.cjs` was already over 250 lines (329) and is 342 now; the bubble logic itself lives in `src/main/bubble/`.
- **Verification**: `npm test` (333 pass), `node --check` on changed files, smokes `--bubble-only`, default, `--mac-shell-only` and `--settings-only` passing, `npm run package` and the packaged app starting with an isolated data folder.
- **Review follow-up**: a request to open during the collapse (a reminder, a Dock click) now waits for it to end, so the notebook never flashes mid-animation; a bubble hidden while its page loads stays hidden when the load ends; the bubble's unreachable keyboard handler was removed, since it is shown without focus. `npm test` (335 pass), smokes `--bubble-only` and `--mac-shell-only` passing.
- Approved by the user on 2026-12-21.
- **Superseded (2026-12-21)**: Q7 is replaced by [spec 021](021-2026-12-21-drawn-window-buttons.md): the window buttons are drawn by the app, so the yellow button collapses straight into the bubble without the Dock animation.
