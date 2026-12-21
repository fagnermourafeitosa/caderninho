# Specification: Drawn Window Buttons — The Yellow Button Becomes the Bubble

- **Specification ID**: 021
- **Date**: 2026-12-21
- **Slug**: drawn-window-buttons
- **Status**: Implemented
- **Owner**: Window shell (`src/renderer/window-buttons.js`, `src/main/window-actions.cjs`, `src/main/main.cjs`)
- **Related Specification**: [012 — Attached sidebar and daily home](012-2026-10-15-attached-sidebar-and-daily-home.md), [020 — Window bubble](020-2026-12-21-window-bubble.md)

---

## Context & Background

Spec 012 replaced the drawn traffic lights with the native macOS buttons. Spec 020 made the yellow button end in the bubble, but macOS plays its own animation into the Dock first, and Electron reports the minimize only after that animation, with no way to cancel it. The user found the Dock round trip clumsy: the yellow button must turn straight into the bubble.

This specification supersedes spec 012's choice of native window buttons and spec 020's Q7 (yellow button after the Dock animation).

### Decisions settled with the user (2026-12-21)

| # | Question | Decision |
| :--- | :--- | :--- |
| Q1 | How the yellow button turns straight into the bubble | The app draws the three window buttons itself and hides the native ones. |
| Q2 | Look and behavior (defaults, same as macOS) | 12 px circles 8 px apart, in red, yellow and green; hovering the group shows ×, − and the zoom glyph on all three; grey while the window is inactive. Red closes the app as today, yellow collapses into the bubble with the spec 020 animation, green toggles the tall window as today. |

---

## Problem Statement

### 1. The yellow button shows two animations
The native yellow button sends the window into the Dock, then the window comes back as the bubble. It reads as a glitch, not as "the notebook becomes the bubble".

### 2. Native buttons cannot be redirected from Electron
Electron exposes no hook before the native minimize. Keeping the native buttons would need compiled Objective-C in the app.

---

## Solution

1. The notebook window hides the native traffic lights (`setWindowButtonVisibility(false)`).
2. The page draws three buttons in a `.window-buttons` group, at the position the page already computes for the native ones: the top of the sidebar, or past the stitched binding while the sidebar is collapsed.
3. Red sends `close`, yellow sends `collapse`, green sends `maximize` through the existing `notebook:window` IPC. Main closes the window (with the usual flush), collapses into the bubble, or toggles the tall window.
4. The group turns grey when the window loses focus and shows its glyphs while hovered, as macOS does.

---

## Practical Gains & Operational Outcomes

1. **One animation**:
   - *Before*: yellow → Dock animation → window back → bubble.
   - *Now*: yellow → the notebook shrinks into the bubble.

---

## User Stories

- [x] 1. As a note taker, I want the yellow button to turn the notebook straight into the bubble, so that collapsing looks like one motion.
- [x] 2. As a Mac user, I want the window buttons to look and behave like the native ones, so that nothing feels foreign.

---

## Architecture Gate

### 1. Bounded Context & Ubiquitous Language
- **Context**: Window shell.
- **Package Ownership**:
  - New `src/main/window-actions.cjs` — the allowed `notebook:window` actions and their dispatch.
  - New `src/renderer/window-buttons.js` — draws the buttons, follows the position and focus, sends the actions.
  - Changed `src/main/main.cjs` — hides the native buttons; routes `notebook:window` through `window-actions.cjs`.
  - Changed `src/renderer/page-actions.js` — the computed position also places the drawn group.
  - Changed `src/renderer/shell.css` — the button group.
- **Ubiquitous Terms**:
  - `Window buttons`: the red, yellow and green controls at the top-left of the notebook.

### 2. Aggregate Root & State Transitions
- No persisted state. The group follows two inputs: its position (from the page layout) and the window focus.

### 3. Commands, Queries & Domain Ports
```javascript
/** windowAction(action, { close, collapse, maximize, state }) -> result ; throws on any other action */
```

### 4. IPC Contract & External Input Validation
- `notebook:window` (notebook → main) accepts `'close' | 'collapse' | 'maximize' | 'state'`, only from the notebook window; anything else throws `Ação de janela inválida.` (`'minimize'` stays rejected: it would bring the Dock animation back).

---

## Implementation Decisions

1. The position IPC to the native buttons (`notebook:window-buttons`) is removed; the page places only the drawn group, and the smokes read its position.
2. The buttons are plain `<button>`s with Portuguese labels (Fechar, Recolher na bolinha, Aumentar janela), out of the tab order, like the native ones.
3. The group is a manual popover in the top layer. A modal dialog makes everything outside it inert, so while one is open the group moves inside the topmost modal and is shown again on top; it returns to the body when the dialog closes. The buttons keep working over modals, as the native ones did.

---

## Testing Decisions

### Unit Tests (`tests/window-actions.test.cjs`)
- Each allowed action calls its handler; `minimize` and unknown actions throw.

### Smoke Tests (`tests/mac-shell-smoke.js`, `tests/smoke/run.cjs`, `tests/smoke/bubble.cjs`)
- The native buttons are hidden and the drawn group sits where the native buttons were placed, open and collapsed.
- The group greys out on blur.
- A click on the drawn yellow button collapses into the bubble, also a real mouse click while a modal dialog is open.
- With a task modal open, the buttons stay where they were (`--pipelines-only`).

---

## Acceptance Criteria

- [x] 1. The yellow button turns the notebook into the bubble with no Dock animation.
- [x] 2. Red closes the app, green toggles the tall window, as before.
- [x] 3. The buttons sit where the native ones were, follow the sidebar, grey out when the window is inactive and show glyphs on hover.
- [x] 4. All unit and smoke tests pass; `npm test` and `node --check` on changed files pass with 0 errors.

---

## Out of Scope

- Option-click and long-press behaviors of the native green button.
- Full screen (the window is not full-screenable).

---

## Implementation Notes (2026-12-21)

- **Addition — sender check**: `notebook:window` now also refuses calls from any webContents other than the notebook's, since it can close the window.
- **Native minimize kept**: the `minimize` handler from spec 020 stays, for a minimize that does not come from the buttons (for instance from Mission Control); the bubble smoke still covers it.
- **Verification**: `npm test` (336 pass), `node --check` on changed files, smokes `--mac-shell-only` and `--bubble-only` passing. The look (colors, glyphs on hover, grey when inactive) needs the user's check in the running app.
- **Review follow-up**: the buttons now work over a modal dialog (top-layer popover moved into the open modal), and the native position IPC was removed.
- **Fix found by the modal smoke (spec 020)**: a render during the bubble animation measured the scaled page and cached a wrong button position, so after an expand the buttons sat mid-window. Placement now skips while the page is scaled and runs again when the animation ends.
- **Verification after the follow-up**: `npm test` (336 pass), smokes `--mac-shell-only`, `--pipelines-only` and `--bubble-only` passing.
- Approved by the user on 2026-12-21.
