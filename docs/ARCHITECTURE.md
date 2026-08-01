# Architecture & Data Flow

How **FileDB** (SolidJS UI) talks to the **C++ WASM** database engine.

---

## Layer diagram

```mermaid
flowchart TB
    subgraph UI["UI Layer (SolidJS)"]
        IDX[index.jsx]
        APP[App.jsx]
        COMP[Toolbar / Sidebar / TabBar / DataPreview / Welcome / StatusBar]
    end

    subgraph STATE["State Layer"]
        STORE[store.js]
        MEM[memfs-store.js]
    end

    subgraph BRIDGE["WASM Bridge"]
        ENG[wasm-engine.js]
        GLUE[filedb-wasm.js]
        VFS[Emscripten FS / VFS]
    end

    subgraph CPP["C++ WASM"]
        WASM[filedb-wasm.wasm]
        OPEN[db_open]
        IMP[db_import_csv]
        EXEC[db_execute]
        Q[db_query]
        SQL[(SQLite :memory:)]
    end

    IDX --> APP --> COMP
    COMP --> STORE
    STORE --> MEM
    STORE --> ENG
    ENG --> GLUE --> WASM
    ENG --> VFS
    WASM --> OPEN & IMP & EXEC & Q
    IMP & EXEC & Q --> SQL
    Q --> ENG
    ENG --> STORE
    STORE --> COMP
```

---

## Application bootstrap

1. Browser loads `index.html` → `src/index.jsx`.
2. `index.jsx` renders `App.jsx` and imports `app.css` + `components/ui.css`.
3. `App.jsx` runs `onMount(() => initEngine())`.
4. `initEngine()` in `store.js`:
   - Calls `loadWasmEngine()` → loads `filedb-wasm.js`, runs `db_open(':memory:')`.
   - If no files exist, imports built-in sample `abc.csv`.
   - Otherwise syncs existing memfs files into WASM and refreshes table list.

---

## File import flow

```mermaid
sequenceDiagram
    participant User
    participant Toolbar
    participant Store as store.js
    participant Mem as memfs-store.js
    participant Eng as wasm-engine.js
    participant VFS as Emscripten VFS
    participant CPP as C++ WASM

    User->>Toolbar: Click Import / drop file
    Toolbar->>Store: importFiles([file])
    Store->>Mem: importFileToMemfs(file)
    Mem-->>Store: ImportedFile metadata
    Store->>Eng: importFileToWasmDb(name, text, format, tableName)
    Eng->>VFS: FS.writeFile('/filename.csv', content)
    Eng->>CPP: db_execute('DROP TABLE IF EXISTS ...')
    Eng->>CPP: db_import_csv('/filename.csv', 'table_name')
    Eng->>CPP: db_query('SELECT * FROM "table_name"')
    CPP-->>Eng: raw text (col=value blocks)
    Eng-->>Store: { tableName, queryResult }
    Store->>Store: refreshDbTables()
    Store->>Store: openTabForFile(file, queryResult)
    Store-->>User: Sidebar + grid update
```

### Step detail

| Step | Code location | What happens |
|------|---------------|--------------|
| 1 | `Toolbar.jsx` / `WelcomePanel.jsx` | Hidden `<input type="file">` or drag-drop → `importFiles()` |
| 2 | `store.importFiles` | Loop each `File`, read as text |
| 3 | `memfs-store.importFileToMemfs` | Copy bytes to memfs `/data/<name>` for sidebar file list |
| 4 | `wasm-engine.importFileToWasmDb` | Write CSV to **Emscripten** path `/<name>.csv` |
| 5 | `ccall('db_import_csv', ...)` | C++ `CsvImporter` creates table + inserts rows |
| 6 | `queryWasmDb('SELECT * ...')` | Initial grid data for the new tab |
| 7 | `getDatabaseTables()` | Updates sidebar table list from `sqlite_master` |

**Important:** There are two filesystems:

- **memfs** (`/data/`) — JS-side file browser metadata.
- **Emscripten VFS** (`/abc.csv`, etc.) — what C++ actually reads.

Import passes file **content** straight into Emscripten VFS; memfs is parallel bookkeeping.

---

## SQL query flow

```mermaid
sequenceDiagram
    participant User
    participant DP as DataPreview.jsx
    participant Store as store.js
    participant Eng as wasm-engine.js
    participant CPP as db_query

    User->>DP: Ctrl+Enter or Execute
    DP->>Store: executeActiveTabQuery(sql)
    Store->>Eng: queryWasmDb(sql)
    Eng->>CPP: ccall('db_query', 'string', ['string'], [sql])
    CPP-->>Eng: formatted text output
    Eng->>Eng: parseDbQueryResult()
    Eng-->>Store: { preview, executionTimeMs, rawOutput }
    Store->>Store: setAppState tabs[idx].result
    DP-->>User: Grid or raw view updates
```

### WASM text format → grid

C++ `db_query` returns text like:

```
product_id=101
product_name=iPhone 15
price=799.99

product_id=102
product_name=Galaxy S24
price=749.99
```

`parseDbQueryResult()` in `wasm-engine.js`:

- Splits on blank lines → one row per block.
- Each line `column=value` → `row[column] = value`.
- Collects unique column names across rows.

`DataPreview.jsx` renders `result.preview.columns` and `result.preview.rows`.

---

## C++ API surface (current engine)

Exposed from your separate C++ repo via `extern "C"`:

| Function | Args | Returns | Used when |
|----------|------|---------|-----------|
| `db_open` | `const char* path` | `int` status | App start (`:memory:`) |
| `db_import_csv` | csv path, table name | `int` status | File import |
| `db_execute` | SQL string | `int` status | `DROP TABLE IF EXISTS` before re-import |
| `db_query` | SQL string | `const char*` text | All SELECT / metadata queries |

All JS access goes through Emscripten `mod.ccall(name, returnType, argTypes, args)`.

---

## SolidJS reactivity notes

- `appState` is a Solid store — reading `appState.tabs` in JSX auto-subscribes.
- `activeTab()` is a plain function; call it in JSX so it re-runs when `activeTabId` or `tabs` change.
- Tab SQL edits use `setAppState('tabs', idx, 'sqlQuery', value)` so the store notifies subscribers.
- Components stay thin: no WASM imports in `.jsx` files.

---

## Build & runtime

| Piece | Role |
|-------|------|
| Vite | Bundles Solid JSX, resolves `import createModule from './wasm/filedb-wasm.js'` |
| `vite-plugin-node-polyfills` | `buffer`, `process`, etc. required by memfs |
| `locateFile` in `loadWasmEngine` | Maps `filedb-wasm.wasm` URL to `/wasm/filedb-wasm.wasm` at runtime |
| `import.meta.url` fallback | Glue also resolves wasm next to `filedb-wasm.js` in dev |

See [WASM.md](./WASM.md) for wasm path resolution and adding more modules.
