import { syncMemfsToWasmModule } from './memfs-store';
import type { ProcessResult, WasmEngineStatus } from './types';

export interface WasmEngine {
  processFile: (path: string) => ProcessResult;
  getVersion: () => string;
}

type EmscriptenModule = WasmEngine & {
  FS: {
    mkdir: (path: string) => void;
    writeFile: (path: string, data: Uint8Array | string) => void;
  };
};

let engine: WasmEngine | null = null;
let status: WasmEngineStatus = { loaded: false, loading: false, error: null };

const stubEngine: WasmEngine = {
  processFile(path: string): ProcessResult {
    return {
      success: true,
      message: `Stub engine received path: ${path}. Replace with compiled C++ WASM module.`,
      outputPath: path,
    };
  },
  getVersion(): string {
    return 'stub-0.1.0';
  },
};

export function getWasmStatus(): WasmEngineStatus {
  return status;
}

export async function loadWasmEngine(): Promise<WasmEngine> {
  if (engine) return engine;
  if (status.loading) {
    await new Promise<void>((resolve) => {
      const interval = setInterval(() => {
        if (!status.loading) {
          clearInterval(interval);
          resolve();
        }
      }, 50);
    });
    return engine ?? stubEngine;
  }

  status = { loaded: false, loading: true, error: null };

  try {
    const wasmUrl = '/wasm/engine.wasm';
    const response = await fetch(wasmUrl);

    if (!response.ok) {
      console.info('[FileDB] WASM module not found, using stub engine.');
      engine = stubEngine;
      status = { loaded: true, loading: false, error: null };
      return engine;
    }

    const wasmModule = await loadEmscriptenModule(wasmUrl);
    syncMemfsToWasmModule(wasmModule);
    engine = wasmModule;
    status = { loaded: true, loading: false, error: null };
    return engine;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load WASM engine';
    console.warn('[FileDB] WASM load failed, falling back to stub:', message);
    engine = stubEngine;
    status = { loaded: true, loading: false, error: message };
    return engine;
  }
}

async function loadEmscriptenModule(wasmUrl: string): Promise<EmscriptenModule> {
  // Placeholder for Emscripten glue — replace with your generated engine.js import.
  // Example once built:
  //   import createModule from '../../../wasm/engine.js';
  //   return createModule({ locateFile: (file) => `/wasm/${file}` });
  throw new Error(`Emscripten glue not wired yet. Place engine.js + engine.wasm in public/wasm/. Requested: ${wasmUrl}`);
}

export async function processFileWithEngine(path: string): Promise<ProcessResult> {
  const wasm = await loadWasmEngine();

  if (engine && 'FS' in (engine as EmscriptenModule)) {
    syncMemfsToWasmModule(engine as EmscriptenModule);
  }

  return wasm.processFile(path);
}

export function getEngine(): WasmEngine | null {
  return engine;
}
