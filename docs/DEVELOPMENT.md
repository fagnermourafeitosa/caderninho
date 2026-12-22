# Development

[← Back to Caderninho](../README.md)

Caderninho uses Electron, HTML, CSS and JavaScript. The main process owns the SQLite database and local media storage; the renderer presents the notebooks and the editor.

## Project structure

- `src/main/`: main process, preload, persistence and related-content modules.
- `src/shared/`: modules loaded by both the main process and the renderer.
- `src/renderer/`: `index.html`, styles and renderer scripts.
- `tests/`: unit tests, smoke scenarios and the smoke runner in `tests/smoke/`.
- `scripts/`, `native/`, `assets/`: tooling, the native OCR/PDF helper and static assets.

## Run the project

With Node.js 22 or newer and npm installed:

```sh
npm ci
npm start
```

## Validate changes

```sh
npm test
npm run test:app
```

The **Tests** GitHub Actions workflow (`.github/workflows/tests.yml`) runs `npm test` on Ubuntu with Node.js 22 for pushes to `main`, pull requests targeting `main`, and manual runs. It installs the lockfile dependencies with `npm ci --ignore-scripts`, since this unit/integration suite does not need Electron binaries or native/model installation scripts. The README test badge reports this workflow on `main`; Electron smoke tests remain a separate local validation step.

The app tests drive the real app from an external sandbox (`tests/smoke/sandbox.cjs`): a temporary data folder, separate from personal notebooks, plus replacements for sound, notifications, the related-pages model, the PDF save dialog, the desktop cursor and the editor's native context menu (scripted answers), set through `testHook.configure`. Windows stay hidden and the app never becomes the active one (Chromium focus emulation keeps pages behaving as focused), so a run does not take your keyboard; the copy check still uses the system clipboard and restores it. The app itself has no test mode; `tests/production-boundary.test.cjs` keeps it that way. They cover persistence, editor, selection, media, categories, calendar, reminders and undo/redo.

To validate note media layout (spec 013), including adjacent cards, responsive wrapping, drag insertion, paste position, layout undo/redo and typing after Undo while a text save is pending:

```sh
npm run test:app -- --media-layout-only
npm run test:app -- --fixed-media-only
```

To run only the native keyboard and mouse scenarios:

```sh
npm run test:app -- --native-only
```

To validate only actions linked to passages and media, including the editor's right-click menu:

```sh
npm run test:app -- --source-only
```

To validate only Mermaid diagram blocks (editor, undo, clipboard and PDF):

```sh
npm run test:app -- --diagram-only
```

To validate only boards (spec 007): index, tool rail, post-it, symbol library, contextual bar per selection, arrow binding, images by paste and drop, undo/redo, full screen, search, PNG/SVG export, no network requests, and a window close that waits for the pending board save. It runs at 1280×860, the size of the reference images, and ends by closing the window:

```sh
npm run test:app -- --boards-only
```

To validate only pipelines (spec 008): default columns, adding, renaming, moving and removing columns, the final-column guard, new tasks on top of the first column, a native drag between columns, the task modal (title, owner, description with the slash menu, a table and a dropped image served by `caderno-pipeline://`, comments added, edited and removed, column change and history), tasks created from a note selection and from `[]`, the home sections and the kanban folding, search by comment text, the unsent-comment and empty-title guards, and a window close that waits for the pending task save:

```sh
npm run test:app -- --pipelines-only
```

To validate only the Settings page (spec 010): the sidebar, menu command and **Ajustes…** (`Cmd+,`) entry points, alert mode, sound and volume saved to SQLite, **Testar som**, due reminders following the alert mode, and **Manter janela na frente** in sync with the Window menu:

```sh
npm run test:app -- --settings-only
```

To validate only the home page (specs 022 and 023): section order, the date line and day navigation, recent pages, the reminder line, the notebook tabs, kanban folding, the daily note (an editor on the page, one note created on the first character, autosave, one daily note per notebook), the trashed daily note, the layout, the day turn with a pending save and with the cursor in the text, and a past day with its note. It also covers the previous days (editing, cutting, older days), a save that fails, links, images and PDFs pasted or dropped, and **Guardados**. The page fetch is replaced, so nothing reaches the network. The smoke pastes with the real clipboard and restores it at the end:

```sh
npm run test:app -- --home-only
```

`--saved-only` runs only the previous days, the pasted cards and **Guardados**.

To validate only the window shell: the attached sidebar with the stitched binding, the collapse tab, traffic lights at the sidebar top or past the binding when collapsed, one 34 px height for toolbar controls, and the Nota menu per view:

```sh
npm run test:app -- --mac-shell-only
```

To validate only the window bubble (spec 020): **Janela > Minimizar** collapses into the bubble at the default corner, a real click on the bubble expands on the daily note with the cursor ready, a drag moves the bubble and keeps its position, the yellow-button path ends in the bubble, and closing the notebook closes the bubble. Window visibility is recorded rather than drawn, so the run stays in the background:

```sh
npm run test:app -- --bubble-only
```

The smoke runner also works on Linux under a virtual display (`xvfb-run -a npx electron --no-sandbox tests/smoke/run.cjs --pipelines-only`). macOS-only checks (the New York font and native window buttons in the default suite, `Ctrl+A` in diagram code in `--native-only`/`--editor-only`, the native right-click in `--source-only`, focus in `--search-only` and PDF title extraction in `--pdf-cuts-only`) fail there and must be confirmed on a Mac.

## Boards (Excalidraw)

`@excalidraw/excalidraw` 0.18.1, `react`/`react-dom` 19.3.0 and `esbuild` are pinned dev dependencies. `scripts/vendor-excalidraw.cjs` bundles the board UI (`src/renderer/boards/canvas/`) with Excalidraw and React into `src/renderer/vendor/excalidraw/board.js` and copies Excalidraw's stylesheet and fonts next to it (git-ignored). It runs before `npm start`, `npm run test:app` and `npm run package`. The page loads the bundle the first time a board opens. Excalidraw is never patched: the board customises it only through props, its imperative API, CSS and its own keyboard bindings and (hidden) properties panel, which the contextual bar drives. The symbol library (spec 018) lives in `src/renderer/boards/symbols/`: `domain/catalog.js` lists every symbol (one entry each; `brand` is a simple-icons slug, `glyph` an entry of `domain/glyphs.js`). `scripts/brand-icons-plugin.cjs` resolves the virtual module `caderninho:brand-icons` during the bundle build with only the catalog's simple-icons paths (`simple-icons` is a pinned dev dependency), and fails the build when a slug does not exist. Symbol logic (catalog integrity, search, layout, SVG, build plugin) is unit-tested in `tests/board-symbols.test.cjs`. Pure board logic (the rail model with its tool groups, bar content and placement, style patches, post-it defaults, grid, autosave timing) is unit-tested in `tests/board-ui.test.cjs`; the main-process context in `tests/boards*.test.cjs`.

## Mermaid diagrams

`mermaid` is a pinned dev dependency. `scripts/vendor-mermaid.cjs` copies only its self-contained browser build to `src/renderer/vendor/` (git-ignored); it runs automatically before `npm start`, `npm run test:app` and `npm run package`, so the full npm package never enters the app. The drawing style (hand-drawn strokes, notebook palette and handwriting font) lives in `src/shared/diagram-style.js` and is shared by the editor and the PDF print view.

Diagrams use **Excalifont**, Excalidraw's handwriting font, bundled in `src/renderer/fonts/excalifont/` (SIL Open Font License 1.1, see `OFL.txt` there; copied unmodified from `@excalidraw/excalidraw` 0.18.1). `src/renderer/excalifont.css` declares the seven upstream Unicode-range subsets; PDF export copies the same files next to the print page.

## Build the package

```sh
npm run package
```

The package leaves out `onnxruntime-web` (the Node build of `@huggingface/transformers` inlines what it needs and loads `onnxruntime-node`) and the Linux and Windows binaries of `onnxruntime-node`, which keeps the app near 450 MB instead of about 800 MB.

See [Installing on macOS](INSTALLATION.md) to copy and open the generated app.

## Update the README images

To regenerate the PNG logo and the app icon from `assets/icon.svg`:

```sh
npm run icon
```

On macOS, this command also generates `assets/icon.icns` for the installed package.

To update the screenshots:

```sh
npx electron scripts/capture-readme.cjs
```

To generate only the linked actions and collage screenshots:

```sh
npx electron scripts/capture-readme.cjs --features-only
```

To generate only the task screenshots (note with tasks, kanban, open task, board and the day page with a fictional daily note):

```sh
npx electron scripts/capture-readme.cjs --pipelines-only
```

On a machine that cannot download the related-pages model, add `--lexical-related`: related pages are then ranked by categories and words in common only. Run the script in the São Paulo time zone (`TZ=America/Sao_Paulo`) so the fictional times match the data. The landing page uses WebP copies of `acoes-na-nota`, `kanban`, `tarefa`, `pagina-do-dia` and `quadro` in `site/img/`; `video-go.webp` is the video cover cropped from `pagina-do-dia`. Regenerate them after a new capture:

```sh
node -e "const sharp=require('sharp');for(const n of ['acoes-na-nota','pagina-do-dia','kanban','tarefa','quadro'])sharp('docs/images/'+n+'.png').webp({quality:82}).toFile('site/img/'+n+'.webp')"
```

The script uses the real renderer with fictional data in a temporary database. The video on the home page is a real YouTube link, so the capture needs the network. Screenshots are written to `docs/images/`; the temporary folder is removed when it finishes. No personal note is accessed.

Features not yet implemented are recorded in [ROADMAP.md](ROADMAP.md).

## Local connections

Computation is separate from presentation:

The related-pages context lives in `src/main/related/` (spec 011):

- `domain/model.cjs`: category/lexical/semantic weights, default threshold and count, pinned model version and the model files. Weights are normalized; the initial values still need calibration with real examples.
- `domain/documents.cjs` and `domain/ranking.cjs`: searchable documents, signal comparison and ranking restricted to the same notebook. Distance in the graph represents the combined affinity.
- `domain/preferences.cjs`: the user's on/off switch, count (3–12) and sensitivity levels (thresholds 0.35 / 0.40 / 0.48).
- `application/indexing-scheduler.cjs` and `application/index-pages.cjs`: queue after saving, one pass at a time, SQLite cache by content/model, disposal of old vectors and text extraction from images. Other use cases: query, read/update/reset settings, clear the cache.
- `infrastructure/embedding-worker.cjs`: EmbeddingGemma Q4 on CPU, off the UI thread. Long notes are split and their vectors combined. Uses the symmetric similarity prompt. `embedding-worker-client.cjs` owns the thread; `model-folder.cjs` measures and removes `userData/models`.
- `presentation/ipc.cjs`: `related:query`, `related:retry` and the `settings:related-*` channels of the Settings page.
- `src/renderer/related-ui.js`: footer and modal, without showing scores. The graph shows up to eight direct connections to the current page; clicking opens the source page.
- `native/ocr.swift`: Apple Vision OCR in Portuguese/English and PDFKit title/excerpt extraction. `prestart` and `prepackage` compile the helper; the distributed app includes the executable and does not require Swift.

The first run downloads the model files to `userData/models`. No text or image is sent for remote inference. After the download, processing works offline. The `related_vectors` and `related_ocr` tables are derived caches; the original content remains in the existing tables.

Optional validation with the real model, including a Portuguese/English pair and an unrelated subject:

```sh
node scripts/check-embedding.cjs
npm run test:app -- --related-only
```

The second command validates the graph with deterministic vectors in a temporary database; it does not measure semantic quality. To build the app on macOS, the development machine needs the Apple command line tools (`swiftc`).

To validate PDF export of notes, lists and reminders with fictional data:

```sh
npm run test:app -- --pdf-only
```

Test PDFs are written to `artifacts/pdf/`; they include large images and link cards with and without a cover. Export uses an isolated WebContentsView with no visible window and a temporary HTML file with embedded local media, without loading network resources.
