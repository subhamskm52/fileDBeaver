# WebAssembly Integration

How FileDB loads and uses the C++ engine, and how to add **another** WASM module later.

---

## Files involved

```
src/lib/wasm-engine.js          ← JS API your app uses (only touch this + store)
src/lib/wasm/filedb-wasm.js     ← Emscripten glue (MODULARIZE factory)
src/lib/wasm/filedb-wasm.wasm   ← Compiled binary (must exist at runtime)
public/wasm/                    ← Optional public copy for locateFile('/wasm/...')
```

**Do not** import `filedb-wasm.js` from components. Always go through `wasm-engine.js`.

---

## How loading works

### 1. Glue import

`wasm-engine.js` starts with:

```js
import createModule from './wasm/filedb-wasm.js';
```

`filedb-wasm.js` is Emscripten output with `MODULARIZE` — it exports a **factory function** `createModule(options)` that returns a Promise of the module instance.

### 2. `loadWasmEngine()`

```js
const mod = await createModule({
  locateFile: (file) => `/wasm/${file}`,
});

wasmModule = mod;

mod.ccall('db_open', 'number', ['string'], [':memory:']);
```

| Option | Purpose |
|--------|---------|
| `locateFile` | Tells Emscripten where to fetch `filedb-wasm.wasm` (browser HTTP path) |
| `ccall` | Call C function by name with automatic string marshalling |

After load, `wasmModule` holds:

- `wasmModule.ccall(...)` — call exported C functions
- `wasmModule.FS` — Emscripten virtual filesystem (`writeFile`, `readFile`, etc.)

### 3. Status tracking

`wasm-engine.js` keeps module-local state:

```js
let wasmModule = null;
let status = { loaded: false, loading: false, error: null };
```

`getWasmStatus()` is read by `store.js` → `StatusBar.jsx` and `Sidebar.jsx`.

`loadWasmEngine(forceReload)` is idempotent unless `forceReload === true`.

---

## How each C++ API is used

### `db_open(path)`

- Called once after module load.
- Path is `:memory:` → SQLite in RAM, no disk.
- Return `0` = success (non-zero handled as warning in loader).

### `db_import_csv(csv_path, table_name)`

Full path in `importFileToWasmDb()`:

```js
// 1. Sanitize table name from filename
const targetTable = sanitizeTableName(fileName);
const vfsPath = `/${cleanFileName}`;

// 2. Drop old table if re-importing same name
mod.ccall('db_execute', 'number', ['string'], [`DROP TABLE IF EXISTS "${targetTable}"`]);

// 3. Write CSV bytes into WASM memory filesystem
mod.FS.writeFile(vfsPath, content);

// 4. C++ reads csv_path from VFS and builds table
const code = mod.ccall('db_import_csv', 'number', ['string', 'string'], [vfsPath, targetTable]);
```

C++ side opens `csv_path` with normal file I/O against Emscripten FS — path must match what JS wrote.

### `db_execute(sql)`

Used for statements that don't return rows (currently `DROP TABLE IF EXISTS`).

```js
mod.ccall('db_execute', 'number', ['string'], [sql]);
```

You can extend `wasm-engine.js` with `executeWasmSql()` pattern for DDL/DML without results.

### `db_query(sql)`

Used for every SELECT and metadata query:

```js
const rawOutput = wasmModule.ccall('db_query', 'string', ['string'], [sql]);
const preview = parseDbQueryResult(rawOutput);
```

Examples in the app:

| SQL | Caller |
|-----|--------|
| `SELECT * FROM "abc"` | After import, user queries, tab open |
| `SELECT name FROM sqlite_master WHERE type='table' ...` | `getDatabaseTables()` |

### Result parsing

C++ returns **text**, not JSON. Format per row:

```
column1=value1
column2=value2

column1=value3
column2=value4
```

`parseDbQueryResult(rawText)` → `{ columns: [], rows: [{}], totalRows }`.

---

## Emscripten VFS vs memfs

| System | Location | Used by |
|--------|----------|---------|
| **memfs** (`memfs-store.js`) | `/data/<file>` in JS heap | Sidebar "Files" list, workspace metadata |
| **Emscripten FS** (`mod.FS`) | `/abc.csv`, etc. in WASM heap | C++ `db_import_csv`, file reads |

On import, the same CSV text is:

1. Stored in memfs (via `importFileToMemfs`) for UI listing.
2. Written to Emscripten VFS (via `FS.writeFile`) for C++.

They are **not** automatically synced after load — only the import path writes both.

---

## Updating WASM from your C++ repo

1. Build with Emscripten in your C++ project (separate repo).
2. Copy outputs into this repo:

```bash
cp filedb-wasm.js filedb-wasm.wasm /path/to/FileDbeaver/src/lib/wasm/
# optional mirror for locateFile('/wasm/...')
cp filedb-wasm.wasm /path/to/FileDbeaver/public/wasm/
```

3. Required Emscripten flags (minimum):

```bash
emcc ... \
  -s MODULARIZE=1 \
  -s EXPORT_NAME=createModule \
  -s EXPORTED_FUNCTIONS='["_db_open","_db_import_csv","_db_execute","_db_query"]' \
  -s EXPORTED_RUNTIME_METHODS='["FS","ccall","cwrap"]' \
  -s ALLOW_MEMORY_GROWTH=1
```

4. Keep `extern "C"` names matching what `wasm-engine.js` calls (`db_open`, not `_db_open` in `ccall` — Emscripten adds `_` internally).

5. Reload app or click **Reload** in toolbar (`initEngine()` → `loadWasmEngine(true)`).

---

## Adding another WASM module

Use a **separate wrapper file** per engine. Do not merge two Emscripten builds into one glue file.

### Recommended layout

```
src/lib/
├── wasm/
│   ├── filedb-wasm.js          # existing FileDB engine
│   ├── filedb-wasm.wasm
│   ├── analytics-wasm.js       # example: second engine
│   └── analytics-wasm.wasm
├── wasm-engine.js              # FileDB wrapper (existing)
└── wasm-analytics.js           # new wrapper for second module
```

### Step 1 — Create a dedicated wrapper

Mirror `wasm-engine.js` pattern:

```js
// src/lib/wasm-analytics.js
import createAnalytics from './wasm/analytics-wasm.js';

let analyticsModule = null;
let status = { loaded: false, loading: false, error: null };

export function getAnalyticsStatus() {
  return status;
}

export async function loadAnalyticsEngine() {
  if (analyticsModule) return analyticsModule;

  status = { loaded: false, loading: true, error: null };

  try {
    const mod = await createAnalytics({
      locateFile: (file) => `/wasm/analytics/${file}`,
    });
    analyticsModule = mod;
    status = { loaded: true, loading: false, error: null };
    return mod;
  } catch (err) {
    status = { loaded: false, loading: false, error: err.message };
    return null;
  }
}

export function runAnalytics(inputPath) {
  const mod = analyticsModule;
  if (!mod) throw new Error('Analytics WASM not loaded');
  return mod.ccall('analyze_file', 'string', ['string'], [inputPath]);
}
```

Place binary at `public/wasm/analytics/analytics-wasm.wasm` to match `locateFile`.

### Step 2 — Wire through store (not components)

```js
// store.js
import { loadAnalyticsEngine, runAnalytics } from './lib/wasm-analytics';

export async function runAnalyticsOnActiveFile() {
  await loadAnalyticsEngine();
  const tab = activeTab();
  if (!tab?.tableName) return;
  const result = runAnalytics(`/${tab.file.name}`);
  setAppState('statusMessage', result);
}
```

### Step 3 — Optional UI hook

Add a button in `Toolbar.jsx` that calls `runAnalyticsOnActiveFile()` from store — still no direct WASM import in the component.

### Step 4 — Sharing files between modules

Two Emscripten modules have **separate** VFS instances. To pass data:

| Approach | When to use |
|----------|-------------|
| **JS writes to both VFS** | Small files: read bytes in JS, `modA.FS.writeFile` + `modB.FS.writeFile` |
| **JS-only handoff** | Second module accepts serialized data via `ccall` string/buffer |
| **Single combined build** | Both C++ libs linked into **one** wasm (one glue, one VFS) — use when tight coupling |

For FileDB + unrelated analytics, **two wrappers + JS file copy** is usually simplest.

### Optional — registry pattern (3+ modules)

If you expect many WASM plugins:

```js
// src/lib/wasm-registry.js
const engines = new Map();

export async function registerEngine(name, loader) {
  engines.set(name, { loader, module: null, status: { loaded: false } });
}

export async function loadEngine(name) {
  const entry = engines.get(name);
  if (!entry) throw new Error(`Unknown engine: ${name}`);
  if (entry.module) return entry.module;
  entry.module = await entry.loader();
  entry.status.loaded = true;
  return entry.module;
}

export function callEngine(name, fn, returnType, argTypes, args) {
  const mod = engines.get(name)?.module;
  if (!mod) throw new Error(`${name} not loaded`);
  return mod.ccall(fn, returnType, argTypes, args);
}
```

Register at startup:

```js
import createFiledb from './wasm/filedb-wasm.js';
import createAnalytics from './wasm/analytics-wasm.js';

registerEngine('filedb', () => createFiledb({ locateFile: (f) => `/wasm/${f}` }));
registerEngine('analytics', () => createAnalytics({ locateFile: (f) => `/wasm/analytics/${f}` }));
```

Keep `wasm-engine.js` as the FileDB-specific API so existing code doesn't break; add new engines alongside it.

---

## Debugging WASM

| Symptom | Check |
|---------|--------|
| `WASM load error` | `filedb-wasm.wasm` 404 — verify `public/wasm/` or glue `import.meta.url` path |
| `db_import_csv failed with code N` | C++ return code; CSV path wrong or parse error |
| Empty grid after query | `parseDbQueryResult` format changed in C++ — align text format |
| memfs works but import fails | Emscripten VFS write failed — check `mod.FS` exported |
| Works in dev, fails in build | `locateFile` path — wasm must be copied to `dist` via `public/` |

Browser devtools → Network tab → filter `wasm` to confirm binary loads.

Console prefix `[FileDB WASM]` comes from `wasm-engine.js` loader errors.

---

## Checklist: new WASM module

- [ ] Emscripten build with `MODULARIZE=1` + `EXPORTED_RUNTIME_METHODS` includes `FS`, `ccall`
- [ ] Glue `.js` + binary `.wasm` in `src/lib/wasm/` or `public/wasm/<name>/`
- [ ] New wrapper file (`wasm-<name>.js`) — owns module singleton + status
- [ ] `locateFile` points to correct public URL
- [ ] Store functions call wrapper, not glue directly
- [ ] Components only call store
- [ ] Document exported C functions and string formats (like `db_query` text layout)
