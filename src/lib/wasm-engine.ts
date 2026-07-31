import createModule, { type FileDBModule } from './wasm/filedb-wasm';
import type { DbTableInfo, FileFormat, QueryResult, TablePreview, WasmEngineStatus } from './types';

let wasmModule: FileDBModule | null = null;
let status: WasmEngineStatus = { loaded: false, loading: false, error: null };

export function getWasmStatus(): WasmEngineStatus {
  return status;
}

export function isEngineReady(): boolean {
  return wasmModule !== null && status.loaded && !status.error;
}

export async function loadWasmEngine(forceReload = false): Promise<FileDBModule | null> {
  if (wasmModule && !forceReload) return wasmModule;
  if (status.loading) {
    await new Promise<void>((resolve) => {
      const interval = setInterval(() => {
        if (!status.loading) {
          clearInterval(interval);
          resolve();
        }
      }, 50);
    });
    return wasmModule;
  }

  status = { loaded: false, loading: true, error: null };
  wasmModule = null;

  try {
    const mod = await createModule({
      locateFile: (file: string) => `/wasm/${file}`,
    });

    wasmModule = mod;

    // Call C++ db_open(":memory:")
    try {
      wasmModule.ccall('db_open', 'number', ['string'], [':memory:']);
    } catch (e: any) {
      console.warn('[FileDB WASM] db_open notice:', e);
    }

    status = { loaded: true, loading: false, error: null };
    return wasmModule;
  } catch (err: any) {
    const message = err instanceof Error ? err.message : 'Failed to load FileDB WASM engine';
    console.error('[FileDB WASM] Loading error:', err);
    status = { loaded: false, loading: false, error: message };
    return null;
  }
}

export function parseDbQueryResult(rawText: string): TablePreview {
  if (!rawText || !rawText.trim()) {
    return { columns: [], rows: [], totalRows: 0 };
  }

  // Row blocks separated by double newlines \n\n
  const rowBlocks = rawText.trim().split(/\n\s*\n/);
  const rows: Record<string, string>[] = [];
  const columnsSet = new Set<string>();

  for (const block of rowBlocks) {
    const lines = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) continue;

    const row: Record<string, string> = {};
    for (const line of lines) {
      const eqIdx = line.indexOf('=');
      if (eqIdx !== -1) {
        const col = line.substring(0, eqIdx).trim();
        const val = line.substring(eqIdx + 1);
        columnsSet.add(col);
        row[col] = val;
      }
    }
    if (Object.keys(row).length > 0) {
      rows.push(row);
    }
  }

  const columns = Array.from(columnsSet);
  return {
    columns,
    rows,
    totalRows: rows.length,
  };
}

export function sanitizeTableName(name: string): string {
  const base = name.split('.')[0] || name;
  const sanitized = base.replace(/[^a-zA-Z0-9_]/g, '_').toLowerCase();
  return /^[0-9]/.test(sanitized) ? `tbl_${sanitized}` : sanitized || 'data_table';
}

/**
 * Imports a CSV file into FileDB using ONLY the C++ db_import_csv WASM function.
 * No fallbacks.
 */
export async function importFileToWasmDb(
  fileName: string,
  content: string | Uint8Array,
  _format: FileFormat,
  tableName?: string
): Promise<{ tableName: string; queryResult: QueryResult }> {
  let mod = await loadWasmEngine();
  if (!mod) {
    mod = await loadWasmEngine(true);
  }
  if (!mod) {
    throw new Error(status.error || 'WASM Engine failed to load');
  }

  const targetTable = tableName || sanitizeTableName(fileName);
  const cleanFileName = fileName.endsWith('.csv') ? fileName : `${targetTable}.csv`;
  const vfsPath = `/${cleanFileName}`;

  // 1. Drop existing table to prevent SQLite duplicate table exception
  try {
    mod.ccall('db_execute', 'number', ['string'], [`DROP TABLE IF EXISTS "${targetTable}"`]);
  } catch {
    // ignore
  }

  // 2. Write CSV file content into Emscripten Virtual File System (VFS)
  mod.FS.writeFile(vfsPath, content);

  // 3. Call C++ WASM binding db_import_csv strictly
  const code = mod.ccall('db_import_csv', 'number', ['string', 'string'], [vfsPath, targetTable]);

  if (code !== 0) {
    throw new Error(`C++ db_import_csv failed with code ${code}`);
  }

  // 4. Query table using C++ WASM db_query
  const selectSql = `SELECT * FROM "${targetTable}"`;
  const queryResult = queryWasmDb(selectSql);

  return {
    tableName: targetTable,
    queryResult,
  };
}

export function queryWasmDb(sql: string): QueryResult {
  if (!wasmModule) {
    return {
      preview: { columns: [], rows: [], totalRows: 0 },
      executionTimeMs: 0,
      query: sql,
      error: status.error || 'WASM Engine is loading or not initialized',
    };
  }

  const startTime = performance.now();
  try {
    const rawOutput = wasmModule.ccall('db_query', 'string', ['string'], [sql]);
    const duration = Math.round((performance.now() - startTime) * 100) / 100;
    const preview = parseDbQueryResult(rawOutput);

    return {
      preview,
      executionTimeMs: duration,
      query: sql,
      rawOutput,
    };
  } catch (err: any) {
    const duration = Math.round((performance.now() - startTime) * 100) / 100;
    return {
      preview: { columns: [], rows: [], totalRows: 0 },
      executionTimeMs: duration,
      query: sql,
      error: err?.message || 'Error executing query in FileDB WASM',
    };
  }
}

export function executeWasmSql(sql: string): { success: boolean; message: string; duration: number } {
  if (!wasmModule) {
    return { success: false, message: 'WASM Engine not ready', duration: 0 };
  }

  const startTime = performance.now();
  try {
    const code = wasmModule.ccall('db_execute', 'number', ['string'], [sql]);
    const duration = Math.round((performance.now() - startTime) * 100) / 100;
    return {
      success: code === 0,
      message: code === 0 ? 'Statement executed successfully' : `Execution failed with code ${code}`,
      duration,
    };
  } catch (err: any) {
    const duration = Math.round((performance.now() - startTime) * 100) / 100;
    return {
      success: false,
      message: err?.message || 'SQL execution failed',
      duration,
    };
  }
}

export function getDatabaseTables(): DbTableInfo[] {
  if (!wasmModule) return [];
  try {
    const rawTables = wasmModule.ccall(
      'db_query',
      'string',
      ['string'],
      ["SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"]
    );
    const parsed = parseDbQueryResult(rawTables);
    const tables: DbTableInfo[] = [];

    for (const row of parsed.rows) {
      const name = row['name'];
      if (!name) continue;

      const sample = queryWasmDb(`SELECT * FROM "${name}" LIMIT 500`);
      tables.push({
        name,
        rowCount: sample.preview.rows.length,
        columns: sample.preview.columns,
      });
    }

    return tables;
  } catch {
    return [];
  }
}
