# FileDB Documentation

Documentation for **FileDbeaver** — a DBeaver-style browser workbench. The UI displays **FileDB**. Stack: **SolidJS + JavaScript + C++ WASM**.

## Guides

| Doc | What it covers |
|-----|----------------|
| [FILE_STRUCTURE.md](./FILE_STRUCTURE.md) | Full project tree, component map, entry point, what each file does |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Layers, data flow diagrams, import and query lifecycles |
| [WASM.md](./WASM.md) | How WASM is loaded and called, C++ API surface, adding another WASM module |

## Quick orientation

**Start here when reading code:**

```
index.html  →  src/index.jsx  →  src/App.jsx  →  components/
```

**Start here when touching WASM:**

```
src/lib/wasm-engine.js  →  src/lib/wasm/filedb-wasm.js  →  filedb-wasm.wasm
```

**Start here when touching state / business logic:**

```
src/store.js  →  src/lib/wasm-engine.js  +  src/lib/memfs-store.js
```
