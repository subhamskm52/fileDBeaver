# FileDB Beaver — Architecture Overview

Welcome to **FileDB Beaver**, a lightweight, high-performance database workbench built with **Svelte 5** and **C++ WebAssembly (WASM)**.

This document explains how the application is built, how data flows through the system, and how the JavaScript frontend communicates with the underlying C++ database engine running natively inside the browser.

---

## High-Level Architecture Diagram

```mermaid
flowchart TD
    subgraph Browser_UI ["Browser UI (Svelte 5 Layer)"]
        UI[User Action: Import File / Run SELECT Query]
        Comp[Components: Toolbar / DataPreview / Sidebar]
        State[AppState Class: app-state.svelte.ts]
    end

    subgraph WASM_Bridge ["WASM Integration Layer"]
        Bridge[wasm-engine.ts]
        Glue[filedb-wasm.js Emscripten Glue]
        VFS[Emscripten Virtual File System /VFS/]
    end

    subgraph CPP_Engine ["C++ Database Core (WebAssembly)"]
        Binary[filedb-wasm.wasm]
        DBOpen[db_open :memory:]
        Importer[db_import_csv C++ CsvImporter]
        Execute[db_execute SQL Statement]
        Query[db_query SELECT Query]
        SQLite[(SQLite In-Memory DB)]
    end

    UI --> Comp
    Comp --> State
    State --> Bridge
    Bridge --> VFS
    Bridge --> Glue
    Glue --> Binary
    Binary --> DBOpen
    Binary --> Importer
    Binary --> Execute
    Binary --> Query
    Importer --> SQLite
    Execute --> SQLite
    Query --> SQLite
    Query -- Formatted text output --> Bridge
    Bridge -- Parsed TablePreview --> State
    State -- Reactive Updates --> Comp
```

---

## Core Technical Concepts

### 1. In-Browser C++ Database Engine (WebAssembly)
Unlike traditional web apps that send SQL queries to a backend server over the network, FileDB Beaver runs a compiled C++ database engine directly inside the user's browser tab using WebAssembly (`.wasm`).

The C++ source code is compiled using **Emscripten** into two output files:
- **`public/wasm/filedb-wasm.wasm`**: The binary WebAssembly machine code containing SQLite and the FileDB C++ engine (`db_open`, `db_import_csv`, `db_execute`, `db_query`).
- **`src/lib/wasm/filedb-wasm.js`**: The JavaScript glue code that loads the `.wasm` binary, provides memory management (`HEAPU8`), exports the Emscripten Virtual File System (`mod.FS`), and bridges JavaScript strings to C++ pointers (`mod.ccall`).

### 2. Emscripten Virtual File System (VFS)
WebAssembly binaries run in a secure sandbox and cannot access your physical hard drive directly.
To import a file (e.g. `abc.csv`):
1. The user picks a file in the browser UI.
2. The frontend reads the file content as text or binary.
3. The content is written to Emscripten's in-memory Virtual File System at `/abc.csv` using `mod.FS.writeFile('/abc.csv', content)`.
4. The C++ engine reads `/abc.csv` inside WASM memory using standard C++ file streams (`std::ifstream`), parses the headers and rows, and builds an in-memory database table.

### 3. Query Execution Lifecycle
When you execute a SQL query (e.g., `SELECT * FROM "abc"`):
1. **User Action**: You press **Execute Query** (`Ctrl+Enter`) in [`DataPreview.svelte`](file:///Users/subham/CLionProjects/FileDbeaver/src/components/DataPreview.svelte).
2. **State Dispatch**: `appState.executeActiveTabQuery()` calls `queryWasmDb(sql)` in [`wasm-engine.ts`](file:///Users/subham/CLionProjects/FileDbeaver/src/lib/wasm-engine.ts).
3. **C++ Invocation**: `queryWasmDb()` uses Emscripten's `ccall('db_query', 'string', ['string'], [sql])` to execute the query against the WASM database instance.
4. **C++ Formatting**: C++ executes SQLite callback loops and outputs a formatted string representation (`columnName=value\n\n`).
5. **JS Parsing**: `parseDbQueryResult()` splits the string blocks into structured column names and row objects `{ columns: string[], rows: Record<string, string>[] }`.
6. **Reactive Render**: Svelte 5's fine-grained reactivity automatically updates the HTML data grid in milliseconds with zero manual DOM manipulation.

---

## Data Flow Walkthrough: File Import Step-by-Step

```
[User selects file.csv] 
       │
       ▼
Toolbar.svelte / WelcomePanel.svelte (onchange event)
       │
       ▼
appState.importFiles([file])  (src/lib/app-state.svelte.ts)
       │
       ├─► importFileToMemfs(file)  --> Stores copy in browser memfs
       │
       ▼
importFileToWasmDb(fileName, text, format)  (src/lib/wasm-engine.ts)
       │
       ├─► mod.FS.writeFile('/fileName.csv', text)  --> Writes to WASM VFS
       ├─► mod.ccall('db_execute', ..., 'DROP TABLE IF EXISTS "tbl"')
       ├─► mod.ccall('db_import_csv', ..., ['/fileName.csv', 'tbl'])  --> C++ Importer
       └─► mod.ccall('db_query', ..., 'SELECT * FROM "tbl"')  --> Initial Preview Query
       │
       ▼
appState.refreshDbTables()  --> Runs SELECT name FROM sqlite_master WHERE type='table'
       │
       ▼
UI updates left sidebar + opens active grid tab for newly imported dataset!
```
