# Specification: Rail Shape Group — One Button for Rectangle, Diamond and Ellipse

- **Specification ID**: 019
- **Date**: 2026-12-19
- **Slug**: rail-shape-group
- **Status**: Implemented
- **Owner**: Boards bounded context, renderer side (`src/renderer/boards/canvas/`)
- **Related Specification**: [007 — Boards](007-2026-10-06-boards.md), [018 — Board Symbols](018-2026-12-19-board-symbols.md)

---

## Context & Background

Spec 007 gave the board rail one button per tool: Seleção, Mão, Retângulo, Losango, Elipse, Seta, Linha, Lápis, Texto, Post-it, Imagem, Frame, Borracha. Spec 018 added Símbolos (`M`). With 14 buttons the rail is long, and the three closed shapes take three slots for one idea: "draw a shape".

This specification supersedes spec 007's rail order: Retângulo, Losango and Elipse become one **Formas** button.

### Decisions settled with the user (2026-12-19)

| # | Question | Decision |
| :--- | :--- | :--- |
| Q1 | What a click on the group does | It activates the **last used shape**, and the button shows that shape's icon. A corner chevron opens a menu with Retângulo, Losango and Elipse. |
| Q2 | Shortcuts | `R`, `D` and `O` keep working. The group lights up, switches to the shape the key chose, and its shortcut badge shows that shape's letter. |
| Q3 | Members | Only the three closed shapes. Seta and Linha stay separate. |

---

## Problem Statement

### 1. Three rail slots for one idea
Rectangle, diamond and ellipse are variations of one action. Three buttons make the rail longer and push Post-it, Símbolos, Imagem and Frame further down.

### 2. The rail has no notion of a tool group
The rail is a flat list of tools, so grouping needs a model that a later group (connectors, for instance) can reuse without new UI code.

---

## Solution

1. The rail definition gains **group entries**: `{ group: 'shapes', label: 'Formas', tools: [...] }`, next to the existing single-tool entries.
2. A pure **rail model** answers which group a tool belongs to and what a group button shows (icon, shortcut, tool) from the active tool and the group's last used tool.
3. A **group button** renders the current member; a click activates it. A chevron in its corner opens a menu (the existing list popover) with every member, the current one checked. Choosing a member activates it and closes the menu.
4. Esc, a press outside, or choosing another tool closes the menu.

---

## Practical Gains & Operational Outcomes

1. **Shorter rail**:
   - *Before*: 14 buttons.
   - *Now*: 12 buttons; the same tools, all keyboard shortcuts unchanged.
2. **Reusable grouping**:
   - *Before*: no grouping.
   - *Now*: another group is one entry in the rail definition.

---

## User Stories

- [x] 1. As a person drawing, I want one Formas button, so that the rail is shorter.
- [x] 2. As a person drawing several boxes, I want a click on Formas to pick my last shape, so that repeating it is one click.
- [x] 3. As a person drawing, I want the chevron to list the three shapes, so that I can switch shape with the mouse.
- [x] 4. As a keyboard user, I want `R`, `D` and `O` to keep working and the button to follow, so that the rail always shows what is active.
- [x] 5. As a person drawing, I want Esc or a click outside to close the shape menu, so that it never gets in the way.

---

## Architecture Gate

### 1. Bounded Context & Ubiquitous Language
- **Context**: Boards (renderer side). No main-process or IPC change.
- **Package Ownership**:
  - New `canvas/rail-model.js` — the rail definition (tools, groups, separators) and pure queries over it.
  - New `canvas/use-dismiss.js` — closes a popover on Esc (capture phase) or a press outside; shared by the shape menu and the symbol popover (spec 018).
  - Changed `canvas/tool-rail.jsx` — renders single tools and group buttons from the rail model.
  - Changed `symbols/presentation/symbol-popover.jsx` — uses `use-dismiss.js`.
  - Changed `board.css` — group chevron and menu placement.
- **Ubiquitous Terms**:
  - `Tool group`: one rail button standing for several tools.
  - `Member`: a tool inside a group.
  - `Current member`: the active member, or else the last used one, or else the first.

### 2. Aggregate Root & State Transitions
- No persisted state. The last used member lives in the rail's React state for the board session.

```mermaid
stateDiagram-v2
  [*] --> Closed
  Closed --> Open: chevron
  Open --> Closed: choose a member (activates it)
  Open --> Closed: Esc / press outside / chevron again
```

- **Invariants**: every tool appears once in the rail; a group has at least two members; the group's current member is always one of its members.

### 3. Commands, Queries & Domain Ports
```javascript
/** RAIL: (Tool | Group | '|')[] ; Tool = { tool, icon, key, label } ; Group = { group, label, tools: Tool[] } */
/** groupOf(tool) -> Group | null */
/** currentMember(group, { active, last }) -> Tool */
/** railTools() -> string[]  (every tool id, in rail order) */
```

### 4. IPC Contract & External Input Validation
- No IPC channel is added or changed.

---

## Implementation Decisions

1. The group button keeps `data-tool` = its current member and adds `data-group="shapes"`, so existing selectors that look up a tool's button still find the active shape.
2. Menu items reuse `ListPopover` (spec 007) as one section titled "Formas", each with icon and label.
3. The chevron is its own button (`aria-haspopup="menu"`, `aria-expanded`), placed in the top-right corner of the group button; the shortcut badge stays bottom-right.
4. File limits: every changed file stays under 250 lines; dependencies point inward (the rail model imports nothing).

---

## Testing Decisions

### Unit Tests (`tests/board-ui.test.cjs`)
- Every tool appears once; the shapes group lists rectangle, diamond, ellipse.
- `groupOf` returns the group for a member and null for others.
- `currentMember`: active member wins; else last used; else first.

### Smoke Tests (`tests/boards-smoke.js`, `tests/smoke/boards.cjs`)
- The rail lists `selection,hand,rectangle,arrow,line,freedraw,text,postit,symbols,image,frame,eraser` with shortcuts `VHRALPTNM9FE`.
- `R`, `D`, `O` activate their shape and the group button shows it.
- The chevron opens the menu; choosing Losango activates diamond; a later click on the button activates diamond again.

---

## Acceptance Criteria

- [x] 1. The rail shows one Formas button in place of Retângulo, Losango and Elipse.
- [x] 2. A click on it activates the current member; the chevron menu switches member.
- [x] 3. `R`, `D` and `O` still work and the button follows.
- [x] 4. Esc or a press outside closes the menu.
- [x] 5. All unit and smoke tests pass; `npm test` and `node --check` on changed files pass with 0 errors.

---

## Out of Scope

- Grouping Seta and Linha.
- Remembering the last shape across board sessions.
- Long press to open the menu.

---

## Implementation Notes (2026-12-19)

- **Deviation — Red/Green order (smoke)**: the rail model followed Red → Green. The smoke edits were written after the rail UI, because a series of boards smoke runs (spec 018 investigation) was loading the smoke files at the time. Red was then checked by running the new smoke against the previous rail: it failed on the rail list, as expected, before the new rail was restored.
- **Shared dismissal**: `canvas/use-dismiss.js` now serves both the shape menu and the symbol popover (spec 018), replacing the popover's own listeners.
- **Rail CSS**: the rail button rules were scoped to tool buttons (`.board-rail>button`, `.board-rail-group>button[data-tool]`) so menu items inside the rail keep the list-popover style.
- **Verification**: `npm test` (317 pass), `node --check` on changed `.js`/`.cjs`, boards smoke passing on 3 runs after the change.
- **Review follow-up**: `useDismiss` defaults `keepOpen` to a module-level `NEVER`, so the shape menu no longer resubscribes its window listeners on every render; the chevron gets an invisible `::before` hit area of 24×24 px (WCAG 2.5.8) without changing its drawing.
- **Smoke under load**: right after the follow-up, 4 boards smoke runs failed at different timing-bound steps (save wait, element count, symbol search, arrow binding). The same files then passed 2 + 2 + 3 runs, with each change isolated and both restored, so the failures point to machine load (load average about 3), not to the change.
- Approved by the user on 2026-12-19.
