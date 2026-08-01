# File & Component Map

Every folder, file, and UI component — where it lives and what it does.

---

## Project tree

```
FileDbeaver/
├── docs/                          # Documentation (you are here)
│   ├── README.md                  # Doc index
│   ├── FILE_STRUCTURE.md          # This file
│   ├── ARCHITECTURE.md            # Data flow & layers
│   └── WASM.md                    # WASM integration deep dive
│
├── public/                        # Static files (served at URL root)
│   ├── favicon.svg
│   ├── icons.svg
│   └── wasm/                      # Optional: extra WASM binaries served at /wasm/*
│       └── .gitkeep
│
├── index.html                     # HTML shell, mounts #app, loads index.jsx
├── vite.config.js                 # Vite + SolidJS + Node polyfills (memfs)
├── package.json
│
└── src/
    ├── index.jsx                  # ★ ENTRY POINT — renders App into #app
    ├── App.jsx                    # ★ ROOT LAYOUT — assembles all panels
    ├── store.js                   # ★ APP STATE — tabs, files, WASM orchestration
    ├── app.css                    # Global tokens, reset, scrollbar styles
    │
    ├── components/                # SolidJS UI (presentation only)
    │   ├── ui.css                 # Shared component layout styles
    │   ├── Toolbar.jsx            # Top bar: Import, SQL, Execute, Reload
    │   ├── Sidebar.jsx            # Left: tables list + file list
    │   ├── TabBar.jsx             # Tab strip for open tables / SQL consoles
    │   ├── DataPreview.jsx        # SQL editor + result grid / raw view
    │   ├── WelcomePanel.jsx       # Empty state when no tab is open
    │   └── StatusBar.jsx          # Bottom: status message, WASM state
    │
    └── lib/                       # Non-UI logic
        ├── wasm-engine.js         # ★ WASM BRIDGE — load, import, query
        ├── memfs-store.js         # Browser memfs at /data/ (file metadata)
        └── wasm/
            ├── filedb-wasm.js     # Emscripten glue (MODULARIZE factory)
            └── filedb-wasm.wasm   # Compiled C++ binary (loaded at runtime)
```

---

## Component tree (UI hierarchy)

Starting from the browser entry point:

```
index.html
└── #app
    └── index.jsx                    render(App)
        └── App.jsx
            ├── Toolbar.jsx          [fixed top]
            ├── .workspace
            │   ├── Sidebar.jsx      [left column]
            │   └── main.main
            │       ├── TabBar.jsx   [tab strip]
            │       └── .content
            │           ├── DataPreview.jsx    when a tab is active
            │           └── WelcomePanel.jsx   when no tab is open
            └── StatusBar.jsx        [fixed bottom]
```

### Layout sketch

```
┌─────────────────────────────────────────────────────────────┐
│ Toolbar.jsx          FileDB | Import | +SQL | Execute       │
├──────────────┬──────────────────────────────────────────────┤
│ Sidebar.jsx  │ TabBar.jsx  [abc.csv] [SQL Console 1] +SQL  │
│              ├──────────────────────────────────────────────┤
│ Tables       │                                              │
│  📋 abc      │  DataPreview.jsx                             │
│ Files        │  ┌ SQL editor ──────────────────────────┐  │
│  📊 abc.csv  │  │ SELECT * FROM "abc"                   │  │
│              │  └───────────────────────────────────────┘  │
│              │  [grid table or raw WASM text output]        │
├──────────────┴──────────────────────────────────────────────┤
│ StatusBar.jsx   Ready | Table: abc | WASM: ready            │
└─────────────────────────────────────────────────────────────┘
```

When no tab is open, `WelcomePanel.jsx` replaces `DataPreview.jsx` in the content area.

---

## File responsibilities

### Entry & shell

| File | Role |
|------|------|
| `index.html` | Page title **FileDB**, `#app` mount point, script tag → `src/index.jsx` |
| `src/index.jsx` | Imports global CSS, calls `render(() => <App />, #app)` |
| `src/App.jsx` | Layout shell; `onMount` → `initEngine()`; `Show` switches Welcome vs DataPreview |
| `vite.config.js` | `vite-plugin-solid`, `vite-plugin-node-polyfills` for memfs |

### State (`src/store.js`)

Central store using SolidJS `createStore`. Components import functions from here — they do **not** call WASM directly.

| Export | Purpose |
|--------|---------|
| `appState` | Reactive state: `files`, `dbTables`, `tabs`, `activeTabId`, `wasmStatus`, `statusMessage` |
| `setAppState` | Immutable-style updates to store slices |
| `activeTab()` | Returns current tab object or `null` |
| `initEngine()` | Load WASM, seed sample CSV if empty |
| `importFiles(fileList)` | memfs + `db_import_csv` + open tab |
| `executeActiveTabQuery(sql?)` | Run SQL on active tab via `db_query` |
| `openTabForFile` / `openTabForTable` / `openNewQueryConsole` | Tab management |
| `refreshDbTables()` | Re-query `sqlite_master` for sidebar |
| `closeTab` / `removeFileFromWorkspace` | Cleanup |

### WASM bridge (`src/lib/wasm-engine.js`)

Single module that owns the FileDB WASM instance. See [WASM.md](./WASM.md) for full detail.

| Export | C++ call | Purpose |
|--------|----------|---------|
| `loadWasmEngine()` | `db_open` | Instantiate glue + open `:memory:` DB |
| `importFileToWasmDb(...)` | `db_execute`, `db_import_csv`, `db_query` | Write CSV to VFS, import, preview |
| `queryWasmDb(sql)` | `db_query` | SELECT → parsed grid data |
| `getDatabaseTables()` | `db_query` on `sqlite_master` | Sidebar table list |
| `parseDbQueryResult(text)` | — | Parse `col=value` WASM text to rows |
| `sanitizeTableName(name)` | — | Safe SQLite table name from filename |

### memfs (`src/lib/memfs-store.js`)

Separate from Emscripten VFS. Tracks imported files in browser memory at `/data/<filename>` for the sidebar file list and workspace metadata. WASM import reads file **content** from the `File` object directly (and writes to Emscripten VFS separately).

### Components

| Component | Reads from store | User actions |
|-----------|------------------|--------------|
| `Toolbar.jsx` | `appState.activeTabId` | Import file, new SQL tab, execute, reload WASM |
| `Sidebar.jsx` | `appState.dbTables`, `appState.files`, `wasmStatus` | Open table/file tab, refresh tables, remove file |
| `TabBar.jsx` | `appState.tabs`, `activeTabId` | Switch tab, close tab, new SQL |
| `DataPreview.jsx` | Active tab's `sqlQuery`, `result` | Edit SQL, run query, filter rows, grid/raw toggle |
| `WelcomePanel.jsx` | — | Import, open SQL console, drag-drop files |
| `StatusBar.jsx` | `statusMessage`, `dbTables`, `files`, `wasmStatus` | Display only |

---

## Who calls whom (logic graph)

```
Components
    │
    ▼
store.js
    ├── memfs-store.js     (file list in /data/)
    └── wasm-engine.js
            └── wasm/filedb-wasm.js
                    └── filedb-wasm.wasm (C++)
```

**Rule:** UI components → `store.js` → `wasm-engine.js`. Never import `filedb-wasm.js` from a component.

---

## Tab object shape (in `appState.tabs`)

Each tab in the store looks like:

```js
{
  id: string,              // crypto.randomUUID()
  title: string,           // file name or "SQL Console N"
  type: 'file' | 'query',
  file?: ImportedFile,     // only for file tabs
  tableName?: string,      // SQLite table name
  sqlQuery: string,        // current SQL in editor
  result?: {               // last query result
    preview: { columns, rows, totalRows },
    executionTimeMs: number,
    query: string,
    error?: string,
    rawOutput?: string
  }
}
```

---

## npm scripts

| Command | Effect |
|---------|--------|
| `npm run dev` | Vite dev server (default http://localhost:5173) |
| `npm run build` | Production bundle to `dist/` |
| `npm run preview` | Serve `dist/` locally |
