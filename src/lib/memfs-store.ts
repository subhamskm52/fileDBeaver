import { fs, vol } from 'memfs';
import type { ImportedFile, FileFormat } from './types';

const DATA_DIR = '/data';

function detectFormat(filename: string): FileFormat {
  const ext = filename.split('.').pop()?.toLowerCase() ?? '';
  switch (ext) {
    case 'csv':
      return 'csv';
    case 'tsv':
      return 'tsv';
    case 'json':
      return 'json';
    case 'jsonl':
    case 'ndjson':
      return 'jsonl';
    default:
      return 'unknown';
  }
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function initMemfs(): void {
  vol.reset();
  ensureDataDir();
}

export async function importFileToMemfs(file: File): Promise<ImportedFile> {
  ensureDataDir();

  const buffer = await file.arrayBuffer();
  const path = `${DATA_DIR}/${file.name}`;

  if (fs.existsSync(path)) {
    fs.unlinkSync(path);
  }

  fs.writeFileSync(path, new Uint8Array(buffer));

  return {
    id: crypto.randomUUID(),
    name: file.name,
    path,
    format: detectFormat(file.name),
    size: file.size,
    importedAt: new Date(),
  };
}

export function listImportedFiles(): ImportedFile[] {
  ensureDataDir();

  const entries = fs.readdirSync(DATA_DIR) as string[];
  return entries.map((name) => {
    const path = `${DATA_DIR}/${name}`;
    const stat = fs.statSync(path);
    return {
      id: path,
      name,
      path,
      format: detectFormat(name),
      size: stat.size as number,
      importedAt: new Date(stat.mtimeMs ?? Date.now()),
    };
  });
}

export function readFileContent(path: string): string {
  return fs.readFileSync(path, 'utf8') as string;
}

export function removeFile(path: string): void {
  if (fs.existsSync(path)) {
    fs.unlinkSync(path);
  }
}

/** Sync memfs files into an Emscripten WASM module's virtual filesystem. */
export function syncMemfsToWasmModule(wasmModule: {
  FS: {
    mkdir: (path: string) => void;
    writeFile: (path: string, data: Uint8Array | string) => void;
  };
}): void {
  ensureDataDir();

  try {
    wasmModule.FS.mkdir(DATA_DIR);
  } catch {
    // directory may already exist
  }

  const entries = fs.readdirSync(DATA_DIR) as string[];
  for (const name of entries) {
    const path = `${DATA_DIR}/${name}`;
    const content = fs.readFileSync(path) as Uint8Array;
    wasmModule.FS.writeFile(path, content);
  }
}

export { DATA_DIR };
