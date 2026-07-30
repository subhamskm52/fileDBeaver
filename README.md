# FileDbeaver

> **This project is fully vibecoded.**

Browser-based ETL workbench with a DBeaver-inspired UI. The app displays as **FileDB** in the UI. Import CSV, JSON, TSV, or JSONL files into memfs, preview them in a data grid, and pass virtual paths to a C++ WASM engine built in a separate repo.

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:5173

## Scripts

| Command           | Description                |
|-------------------|----------------------------|
| `npm run dev`     | Start dev server           |
| `npm run build`   | Production build           |
| `npm run check`   | Type-check with svelte-check |
| `npm run preview` | Preview production build   |

## Project structure

```
FileDbeaver/
├── src/
│   ├── components/       # DBeaver-style UI panels
│   └── lib/
│       ├── memfs-store.ts   # Browser memfs file storage
│       ├── wasm-engine.ts   # WASM loader + stub
│       └── file-parser.ts   # CSV/JSON preview
└── public/wasm/          # Drop compiled engine.js + engine.wasm here
```

## How file → WASM flow works

1. User imports a file via the UI
2. File bytes are written to memfs at `/data/<filename>`
3. UI shows a tabular preview parsed in JavaScript
4. On **Run**, `processFile('/data/<filename>')` is called on the WASM module
5. Before calling, memfs files are synced into Emscripten's virtual FS via `syncMemfsToWasmModule()`

## Wiring your C++ WASM engine

The C++ core lives in a separate repo. After compiling with Emscripten, copy the output here:

```bash
# from your C++ repo after emscripten build
cp engine.js engine.wasm /path/to/FileDbeaver/public/wasm/
```

Then update `src/lib/wasm-engine.ts` to import your Emscripten glue:

```typescript
import createModule from '../../public/wasm/engine.js';

async function loadEmscriptenModule(): Promise<EmscriptenModule> {
  const module = await createModule({
    locateFile: (file) => `/wasm/${file}`,
  });
  return {
    processFile: (path) => ({
      success: true,
      message: module.ccall('process_file', 'string', ['string'], [path]),
    }),
    getVersion: () => module.ccall('get_version', 'string', [], []),
    FS: module.FS,
  };
}
```

Your C++ engine reads files from the Emscripten virtual FS using the path passed from JS (e.g. `/data/myfile.csv`).

## Supported preview formats

- CSV, TSV
- JSON (array of objects or key-value object)
- JSONL / NDJSON

## Stack

- Svelte 5 + TypeScript + Vite
- memfs — in-memory filesystem in the browser
- C++ / Emscripten WASM core (separate repo)
