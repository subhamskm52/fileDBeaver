# FileDB Beaver — Complete File Map & Directory Guide

This document lists every file and folder in the project, explaining its exact purpose, exported functions, and how it connects to the rest of the application.

---

## Directory Tree

```
FileDbeaver/
├── docs/                             # Documentation folder
│   ├── ARCHITECTURE.md               # High-level WASM & data flow architecture
│   ├── FILE_STRUCTURE.md             # This file map guide
│   └── REACT_TO_SVELTE_GUIDE.md      # Svelte 5 vs React comparison guide
├── public/                           # Static assets served by Vite
│   ├── favicon.svg                   # App favicon
│   ├── icons.svg                     # UI SVG icon symbols
│   └── wasm/                         # Public WebAssembly assets
│       └── filedb-wasm.wasm          # C++ WebAssembly binary module
├── src/                              # Main application source code
│   ├── App.svelte                    # Root layout component
│   ├── main.ts                       # Application entrypoint
│   ├── app.css                       # Global CSS variables & design tokens
│   ├── components/                   # UI Components
│   │   ├── DataPreview.svelte        # Interactive SQL Query Console & Grid View
│   │   ├── Sidebar.svelte            # Left Database Navigator (Tables & Files)
│   │   ├── StatusBar.svelte          # Footer status bar & metrics
│   │   ├── TabBar.svelte             # Open tabs & SQL console manager
│   │   ├── Toolbar.svelte            # Top header action bar
│   │   └── WelcomePanel.svelte       # Empty state & quick-start panel
│   └── lib/                          # Core logic, engine, and stores
│       ├── app-state.svelte.ts       # Central Svelte 5 reactive store
│       ├── file-parser.ts            # Client-side file preview utilities
│       ├── memfs-store.ts            # Browser in-memory filesystem (memfs)
│       ├── types.ts                  # TypeScript interfaces & types
│       ├── wasm-engine.ts            # C++ WASM module loader & query wrapper
│       └── wasm/                     # WASM JavaScript glue code
│           ├── filedb-wasm.js        # Emscripten JS wrapper (with exported FS)
│           └── filedb-wasm.d.ts      # TypeScript declaration for WASM module
├── package.json                      # Project dependencies & npm scripts
├── svelte.config.js                  # Svelte compiler configuration
├── tsconfig.app.json                 # TypeScript config for application code
├── tsconfig.json                     # Main TypeScript config
├── tsconfig.node.json                 # TypeScript config for Vite/Node scripts
└── vite.config.ts                    # Vite build tool configuration
```

---

## Detailed File Breakdown

### 1. Core Application & Setup
- [`src/main.ts`](file:///Users/subham/CLionProjects/FileDbeaver/src/main.ts): The JavaScript entry point that mounts the root `<App />` Svelte component onto `#app` in `index.html`.
- [`src/App.svelte`](file:///Users/subham/CLionProjects/FileDbeaver/src/App.svelte): The primary layout component containing `<Toolbar />`, `<Sidebar />`, `<TabBar />`, `<DataPreview />`, and `<StatusBar />`.
- [`src/app.css`](file:///Users/subham/CLionProjects/FileDbeaver/src/app.css): Dark-themed CSS design system defining global tokens (`--bg-app`, `--bg-panel`, `--accent`, `--border`, `--font-mono`).

---

### 2. State & Engine (`src/lib/`)

#### [`src/lib/types.ts`](file:///Users/subham/CLionProjects/FileDbeaver/src/lib/types.ts)
Contains all TypeScript interface definitions:
- `ImportedFile`: Metadata for files loaded in browser memory.
- `TablePreview`: Column array and row records returned from queries.
- `QueryResult`: Query execution metrics, parsed `TablePreview`, duration in ms, and raw output text.
- `DbTableInfo`: Metadata for database tables discovered via `sqlite_master`.
- `DataTab`: Defines state for open tabs (File tabs vs SQL Console tabs).
- `WasmEngineStatus`: WASM engine loading/error state.

#### [`src/lib/wasm-engine.ts`](file:///Users/subham/CLionProjects/FileDbeaver/src/lib/wasm-engine.ts)
The bridge between JavaScript/TypeScript and C++ WebAssembly:
- `loadWasmEngine()`: Instantiates `filedb-wasm.js` and opens an in-memory SQLite database via `db_open(":memory:")`.
- `importFileToWasmDb(fileName, content, format, tableName)`: Writes file contents to Emscripten VFS and calls `db_import_csv(vfsPath, tableName)` strictly using C++.
- `queryWasmDb(sql)`: Calls C++ `db_query(sql)` using Emscripten `ccall`, measures execution time in ms, and parses `key=value` string outputs into `TablePreview`.
- `executeWasmSql(sql)`: Executes non-query SQL statements via `db_execute(sql)`.
- `getDatabaseTables()`: Queries `sqlite_master` via `db_query` to return all active database tables and schemas for the sidebar.
- `parseDbQueryResult(rawText)`: Converts WASM `key=value\n\n` text blocks into structured JavaScript array objects.

#### [`src/lib/app-state.svelte.ts`](file:///Users/subham/CLionProjects/FileDbeaver/src/lib/app-state.svelte.ts)
The central reactive store class managing application state using Svelte 5 runes (`$state`, `$derived`):
- `files`: Array of imported local files.
- `dbTables`: Array of active tables in the FileDB WASM engine.
- `tabs`: Array of open workspace tabs.
- `activeTab`: Derived property pointing to the currently active tab.
- `importFiles(fileList)`: Reads files, syncs them to WASM DB via `importFileToWasmDb`, refreshes database tables, and opens new tabs.
- `refreshDbTables()`: Triggers `sqlite_master` lookup to keep left sidebar updated in real time.
- `executeActiveTabQuery(sql)`: Executes SQL entered in the interactive console.
- `openNewQueryConsole()`: Spawns a new SQL Query Editor tab.

#### [`src/lib/memfs-store.ts`](file:///Users/subham/CLionProjects/FileDbeaver/src/lib/memfs-store.ts)
Manages client-side file storage using `memfs` (an in-memory filesystem mock) at `/data/`.

#### [`src/lib/wasm/filedb-wasm.js`](file:///Users/subham/CLionProjects/FileDbeaver/src/lib/wasm/filedb-wasm.js) & [`filedb-wasm.d.ts`](file:///Users/subham/CLionProjects/FileDbeaver/src/lib/wasm/filedb-wasm.d.ts)
Emscripten glue code. `Module['FS'] = FS;` is exported so TypeScript can write files into WASM memory.

---

### 3. UI Components (`src/components/`)

#### [`src/components/DataPreview.svelte`](file:///Users/subham/CLionProjects/FileDbeaver/src/components/DataPreview.svelte)
The main workspace view:
- **SQL Editor**: Multiline code textarea for typing custom `SELECT` queries with `Ctrl+Enter` execution shortcut.
- **Preset Buttons**: Quick query shortcuts (`SELECT *`, `COUNT(*)`, `LIMIT 5`).
- **Metrics Bar**: Displays execution time in ms (`⚡ 1.2 ms`), row count, column count, and `FileDB WASM Core` status badge.
- **Data Grid Table**: Sticky header table with row numbers, cell tooltips, and real-time client-side filter search box.
- **Raw View Toggle**: Allows switching between structured grid mode and raw WASM text output.

#### [`src/components/Sidebar.svelte`](file:///Users/subham/CLionProjects/FileDbeaver/src/components/Sidebar.svelte)
Left Database Navigator:
- Lists all active tables in FileDB WASM engine (queried live from `sqlite_master`).
- Provides a **🔄 Refresh** button to re-query database schema.
- Lists local files stored in `/data/`.
- Provides **+ SQL** shortcut button to spawn query tabs.

#### [`src/components/Toolbar.svelte`](file:///Users/subham/CLionProjects/FileDbeaver/src/components/Toolbar.svelte)
Top navigation bar containing FileDB Beaver branding, **Import File** button, **New SQL** console button, **Execute Query** button, and **Reload WASM** engine trigger.

#### [`src/components/TabBar.svelte`](file:///Users/subham/CLionProjects/FileDbeaver/src/components/TabBar.svelte)
Workspace tab header showing open table/console tabs with active tab highlights, icons (`⚡` for SQL, `📊` for table data), and close buttons.

#### [`src/components/WelcomePanel.svelte`](file:///Users/subham/CLionProjects/FileDbeaver/src/components/WelcomePanel.svelte)
Empty-state landing page shown when no tabs are open, with drag & drop file import support and quick-start actions.

#### [`src/components/StatusBar.svelte`](file:///Users/subham/CLionProjects/FileDbeaver/src/components/StatusBar.svelte)
Bottom status bar displaying WASM engine status (`FileDB WASM: Ready`), active table name, total tables count, and status messages.
