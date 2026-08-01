import { fs, vol } from 'memfs';

const DATA_DIR = '/data';

function detectFormat(filename) {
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

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function initMemfs() {
  vol.reset();
  ensureDataDir();
}

export async function importFileToMemfs(file) {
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

export function listImportedFiles() {
  ensureDataDir();

  const entries = fs.readdirSync(DATA_DIR);
  return entries.map((name) => {
    const path = `${DATA_DIR}/${name}`;
    const stat = fs.statSync(path);
    return {
      id: path,
      name,
      path,
      format: detectFormat(name),
      size: stat.size,
      importedAt: new Date(stat.mtimeMs ?? Date.now()),
    };
  });
}

export function readFileContent(path) {
  return fs.readFileSync(path, 'utf8');
}

export function removeFile(path) {
  if (fs.existsSync(path)) {
    fs.unlinkSync(path);
  }
}

export { DATA_DIR };
