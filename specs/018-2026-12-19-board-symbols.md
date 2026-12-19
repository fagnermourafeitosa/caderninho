# Specification: Board Symbols — System Modelling Library

- **Specification ID**: 018
- **Date**: 2026-12-19
- **Slug**: board-symbols
- **Status**: Implemented
- **Owner**: Boards bounded context, renderer side (`src/renderer/boards/symbols/`)
- **Related Specification**: [007 — Boards](007-2026-10-06-boards.md)

---

## Context & Background

Spec 007 delivered boards: Excalidraw 0.18.1 wrapped by Caderninho's tool rail, contextual bar and popovers. The rail offers shapes, text, the Post-it (a custom tool that drops a ready-made element on the next canvas press), images and frames.

People use boards to sketch system architecture at a high level: a user talks to a browser, the browser calls a service, the service writes to a database and publishes to Kafka. Today every one of those boxes is a plain rectangle with a word inside. There is no symbol for a user, a database, a queue or a technology logo.

### Decisions settled with the user (2026-12-19)

| # | Question | Decision |
| :--- | :--- | :--- |
| Q1 | How a symbol reaches the canvas | A raster **PNG image element**, rendered at 4× from an SVG built by the app, stored through the existing board image path (media store, `board_files`). The main process, its validation and the IPC contract do not change. |
| Q2 | Logo source | **simple-icons** (CC0), a pinned devDependency, bundled offline. Generic symbols (user, database, queue…) are drawn by the app in the same stroke style as the rail icons. |
| Q3 | Colour | Monochrome ink (`#303025`), like everything else on the board. |
| Q4 | Interaction | A **Símbolos** button in the rail, in the Post-it group, opens a popover: a grid by category with a search field. Choosing a symbol arms the tool; the next press on the canvas drops it there, like the Post-it. |
| Q5 | What is inserted | The icon plus an editable text label below it, grouped. |
| Q6 | Extensibility | A declarative catalog, one entry per symbol. A new logo is one line; a new generic symbol is one line plus its SVG body. |
| Q7 | Initial list | The user's list plus: service, API gateway, load balancer, cache, object storage, cloud, mobile, scheduler, PostgreSQL, MongoDB, Docker, Kubernetes, AWS, Google Cloud, Java, Rust, Node.js, React, Gemini. |

### Facts found during the spec (2026-12-19)

- simple-icons 16.41.0 has Anthropic, Claude, Model Context Protocol, Apache Kafka, Redis, Keycloak, Go, Python, TypeScript, PostgreSQL, MongoDB, Docker, Kubernetes, Google Cloud, OpenJDK, Rust, Node.js, React and Google Gemini.
- It does **not** have OpenAI/ChatGPT, gRPC, AWS or Amazon S3 (removed at the brands' request). These become generic symbols with the brand name as label: OpenAI → `llm` glyph, AWS → `cloud` glyph, gRPC → `rpc` glyph, S3 → covered by the generic object storage.
- The full simple-icons index is about 5 MB. Bundling it whole would grow the board bundle for nothing, so the build includes only the slugs the catalog names.
- Excalidraw binds plain `S` to the stroke-colour popup while something is selected, so the shortcut agreed in Q4 (`S`) is taken. **`M` (Modelagem)** is unbound and is used instead.
- The page CSP allows `img-src data:`, so an SVG data URL can be drawn into a canvas to produce the PNG.

---

## Problem Statement

### 1. No vocabulary for system diagrams
A board has rectangles, ellipses and diamonds, but no user, database, queue, topic, identity provider or technology logo. Every element must be explained in words, and diagrams lose the at-a-glance reading that architecture sketches rely on.

### 2. Adding symbols must not mean touching UI code
A symbol library grows over time (a new tool, a new cloud). If the list lives inside the popover or the insertion code, each new symbol means editing several files.

---

## Solution

1. A **symbol catalog**: a plain data module listing categories and symbols. Each symbol has an id, a pt-BR label, a category, search keywords and a source: `{ brand: '<simple-icons slug>' }` or `{ glyph: '<glyph id>' }`.
2. A **glyph set**: the SVG bodies of the generic symbols, drawn on a 24-unit grid as ink strokes.
3. A **build-time brand module**: the board bundle build resolves a virtual module `caderninho:brand-icons` with the SVG path of only the slugs the catalog names, read from simple-icons.
4. A **symbol tool**: the rail button and the `M` shortcut open the symbol popover. Choosing a symbol arms the custom Excalidraw tool `symbol`; the next canvas press drops the symbol there and returns to the selection tool.
5. A **symbol element**: a 64×64 image element with a 16 px text label below it, centred, in ink, both in one group. The image file id is deterministic per symbol and rendering version, so inserting the same symbol twice reuses one stored file.

---

## Practical Gains & Operational Outcomes

1. **Readable architecture sketches**:
   - *Before*: every component is a rectangle with a word.
   - *Now*: users, databases, queues, topics, identity providers, AI providers and languages have a recognisable symbol.
2. **Cheap growth**:
   - *Before*: no extension point.
   - *Now*: one catalog line adds a logo; a catalog line and a glyph body add a generic symbol. The popover, search, build and insertion read the catalog.
3. **No new trust boundary**:
   - *Before*: board images are user-picked PNG/JPEG/GIF/WebP.
   - *Now*: symbols are PNGs through the same path and the same main-process validation; SVG never reaches the main process.

---

## User Stories

- [x] 1. As a person sketching a system, I want a Símbolos button in the board rail, so that I find modelling symbols next to the Post-it.
- [x] 2. As a keyboard user, I want `M` to open the symbol popover, so that I do not reach for the mouse.
- [x] 3. As a person sketching, I want symbols grouped by category, so that I scan for the one I need.
- [x] 4. As a person sketching, I want to search symbols by name or keyword ("fila", "kafka", "postgres"), so that I find one without scrolling.
- [x] 5. As a person sketching, I want to choose a symbol and then press where it goes, so that it lands exactly where I want, like a post-it.
- [x] 6. As a person sketching, I want the symbol to come with a label I can edit, so that "Banco de dados" can become "Pedidos DB".
- [x] 7. As a person sketching, I want the icon and its label to move together, so that the diagram stays tidy.
- [x] 8. As a person sketching, I want symbols in the same ink as the rest of the board, so that the board looks like one drawing.
- [x] 9. As a person reopening a board, I want the symbols to be there, so that my diagram survives quit and reload.
- [x] 10. As a person searching my notebook, I want symbol labels found by global search, so that "Kafka" finds the board.
- [x] 11. As a maintainer, I want to add a symbol by adding a catalog entry, so that the library grows without UI changes.
- [x] 12. As a person sketching, I want Esc or a click outside to close the popover, so that it never gets in the way.

---

## Architecture Gate

### 1. Bounded Context & Ubiquitous Language
- **Context**: Boards (renderer side). The main-side boards context (`src/main/boards/`) is unchanged.
- **Package Ownership** (`src/renderer/boards/symbols/`):
  - `domain/catalog.js` — categories and symbols (data only).
  - `domain/glyphs.js` — SVG bodies of generic glyphs (data only).
  - `domain/symbol-search.js` — query matching and grouping by category.
  - `domain/symbol-layout.js` — geometry of an inserted symbol (icon box, centred label), file id.
  - `domain/symbol-tool-state.js` — the tool's pure state machine (`symbolToolStep`): open, close, toggle, choose, press, tool change.
  - `application/symbol-svg.js` — the ink SVG document for a symbol, from catalog + glyphs + brand paths.
  - `infrastructure/rasterize.js` — SVG document → PNG data URL through an image and a canvas (DOM).
  - `infrastructure/symbol-pictures.js` — binds glyphs and the bundled brand paths: popover preview (SVG data URL) and the cached 4× PNG.
  - `infrastructure/insert-symbol.js` — adds the file and the grouped elements to the Excalidraw scene.
  - `presentation/symbol-popover.jsx` — the popover: search field, categories, symbol grid.
  - `presentation/use-symbol-tool.js` — binds the state machine to Excalidraw: custom tool, canvas press, `M` binding.
  - `scripts/brand-icons-plugin.cjs` — esbuild plugin resolving `caderninho:brand-icons` at build time.
  - Changed: `canvas/tool-rail.jsx` (Símbolos button), `canvas/board-app.jsx` (popover state, armed symbol), `canvas/icon-paths.js` (rail icon), `board.css`, `scripts/vendor-excalidraw.cjs` (plugin; `esbuild.build` instead of `buildSync`, which takes no plugins).
- **Ubiquitous Terms**:
  - `Symbol`: a catalog entry that can be placed on a board.
  - `Brand symbol`: a symbol drawn from a simple-icons logo.
  - `Glyph`: a generic symbol drawn by Caderninho.
  - `Armed symbol`: the symbol the next canvas press will drop.
  - `Symbol element`: the image + label group a symbol becomes on the canvas.

### 2. Aggregate Root & State Transitions
- No persisted aggregate is added: a symbol element is ordinary Excalidraw elements in the board scene (spec 007).
- Tool state:

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Picking: rail button or M
  Picking --> Idle: Esc / click outside / choose another tool
  Picking --> Armed: choose a symbol
  Armed --> Idle: canvas press drops the symbol (selection tool)
  Armed --> Idle: another tool chosen
```

- **Invariants**:
  - Every catalog id is unique; every symbol names an existing category and exactly one source.
  - Every brand slug exists in simple-icons; every glyph id exists in the glyph set.
  - A symbol's file id matches the board file id format (`[A-Za-z0-9_-]{1,128}`).
  - The inserted image and label share one group id and are both selected after insertion.

### 3. Commands, Queries & Domain Ports
```javascript
/** @typedef {{ id: string, label: string, category: string, keywords?: string[], brand?: string, glyph?: string }} BoardSymbol */
/** searchSymbols(query: string, catalog) -> { category: { id, label }, symbols: BoardSymbol[] }[] */
/** symbolLayout({ origin: {x,y}, labelWidth }) -> { icon: {x,y,width,height}, label: {x,y} } */
/** symbolFileId(symbol) -> string */
/** symbolSvg(symbol, { glyphs, brands }) -> string (SVG document) */
/** rasterize(svg: string, size: number) -> Promise<string> (PNG data URL) */
```

### 4. IPC Contract & External Input Validation
- **No IPC channel is added or changed.** Symbol images go through the existing `board:attach-image` path and its validation (PNG, ≤ 15 MB). Symbol input comes only from the bundled catalog, never from user text.

---

## Implementation Decisions

1. **PNG at 4×**: the icon renders at 256×256 px for a 64×64 element, so it stays sharp up to 400 % zoom.
2. **Deterministic file id** `symbol-<id>-v1`: the same symbol on the same board stores one file; bumping the version suffix re-renders after a glyph change.
3. **Label**: an unbound text element (not a container label), 16 px, Excalifont, ink, centred under the icon with an 8 px gap, so it can be edited and moved with the icon.
4. **Brand paths are filled, glyphs are stroked** (1.6 width, round caps and joins), both in ink on a 24-unit viewBox.
5. **Search** is case- and accent-insensitive, over label, id and keywords. An empty query lists every category.
6. **Shortcut**: `M`, bound through `api.registerAction` like the Post-it's `N`.
7. **File limits**: every new file has one responsibility and stays under 250 lines.
8. **Dependency direction**: `domain/` imports nothing; `application/` imports only domain data passed in; `infrastructure/` and `presentation/` depend on Excalidraw, the DOM and React.

---

## Testing Decisions

### Unit Tests (`tests/board-symbols.test.cjs`)
- Catalog: unique ids, known categories, exactly one source each, every glyph exists, every brand slug exists in simple-icons, every category has at least one symbol.
- The catalog holds every symbol settled in Q7.
- Search: accent/case-insensitive match on label, id and keyword; empty query returns all categories in order; no match returns an empty list.
- Layout: icon centred on the press point; label centred under the icon with the gap.
- File id: deterministic, valid id format.
- SVG: brand uses `fill`, glyph uses `stroke`, both in ink, valid viewBox; an unknown brand throws.

### Smoke Tests (`tests/boards-smoke.js`, `tests/smoke/boards.cjs`)
- The rail lists `symbols` after `postit` with shortcut `M`.
- `M` opens the popover; typing "kafka" filters to Apache Kafka; Esc closes it.
- Choosing a symbol and pressing the canvas adds one image and one label in one group; the board saves both and the image file is attached.
- Global search finds the symbol label.

### Regression Tests
- Existing board unit and smoke tests pass unchanged except the rail list and shortcut string, which gain `symbols` / `M`.

---

## Acceptance Criteria

- [x] 1. The rail shows Símbolos (`M`) in the Post-it group; clicking it or pressing `M` opens the popover.
- [x] 2. The popover lists every category with its symbols and filters by search.
- [x] 3. Choosing a symbol and pressing the canvas inserts a 64×64 ink icon and an editable label, grouped and selected.
- [x] 4. The symbol survives save and reload; its label is found by global search.
- [x] 5. Adding a catalog entry (and a glyph body for generic symbols) is all a new symbol needs.
- [x] 6. The board bundle includes only the catalog's simple-icons paths.
- [x] 7. All unit, integration and regression tests pass.
- [x] 8. Quality checks (`npm test` on Node 22+, `node --check` on changed files, board smoke) pass with 0 errors.

---

## Out of Scope

- Brand colours, colour per symbol, or recolouring a placed symbol.
- User-defined symbols or importing `.excalidrawlib` files.
- OpenAI, AWS, gRPC and S3 official logos (not in simple-icons; generic glyphs stand in).
- Dragging symbols from the popover onto the canvas.

---

## Further Notes

- simple-icons ships under CC0; brand logos remain trademarks of their owners and are used here only to name technologies in the user's own diagrams.

## Implementation Notes (2026-12-19)

- **Deviation — tool wiring**: the pointer handler and the `M` binding live in `symbols/presentation/use-symbol-tool.js` instead of `canvas/use-board-session.js`, so the symbol tool stays inside its own package and the session hook is unchanged.
- **Deviation — build script**: `esbuild.buildSync` does not accept plugins; `scripts/vendor-excalidraw.cjs` now runs `esbuild.build` and exits non-zero on failure.
- **Popover keys**: Enter in the search field chooses the first match. Esc is caught in the window capture phase, so it closes the popover without leaving the board's full screen.
- **Bundle size**: the board bundle grows by about 44 KB (only the catalog's brand paths), instead of the ~5 MB simple-icons index.
- **Verification**: `npm test` (309 pass), `node --check` on every changed `.js`/`.cjs`, `electron tests/smoke/run.cjs --boards-only` (BOARDS_SMOKE_OK), `npm run package` and a start of the packaged app.
- **Review follow-up (2026-12-19)**: the tool's transitions moved to the pure `domain/symbol-tool-state.js` (unit-tested; switching to another tool now disarms a chosen symbol); every opening, including `M` while the popover is open, refocuses the search; the rail button announces `aria-haspopup="dialog"` and `aria-expanded` instead of `aria-pressed`; `symbolLayout` no longer takes the unused `labelHeight`. Verification: `npm test` (314 pass), `node --check`, boards smoke passing 3 of 4 runs (one run failed in the pre-existing close-with-pending-save step; see below).
- **Open observation**: in one boards smoke run, `closeWithPendingSave` (spec 007) failed after the symbol scenario; its message was not captured. It did not reproduce in the next 12 runs (6 of them in series with full logs kept), so no cause is recorded and no fix was made.
- Approved by the user on 2026-12-19.
