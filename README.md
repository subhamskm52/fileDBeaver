# FileDbeaver

> **This project is fully vibecoded.**

Browser ETL workbench with a DBeaver-style UI. Displays **FileDB** in the browser. **SolidJS + JavaScript** frontend, **C++ WASM** database core (separate repo).

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:5173

## Documentation

| Guide | Description |
|-------|-------------|
| [docs/README.md](./docs/README.md) | Documentation index |
| [docs/FILE_STRUCTURE.md](./docs/FILE_STRUCTURE.md) | Project tree, component map, entry point |
| [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) | Layers, import/query data flow |
| [docs/WASM.md](./docs/WASM.md) | WASM loading, C++ API usage, adding another module |

## Entry points

```
index.html → src/index.jsx → src/App.jsx → components/
store.js     → lib/wasm-engine.js → lib/wasm/filedb-wasm.js
```

## Stack

- SolidJS + JavaScript + Vite
- memfs (browser file metadata)
- C++ / Emscripten WASM (`db_open`, `db_import_csv`, `db_execute`, `db_query`)
