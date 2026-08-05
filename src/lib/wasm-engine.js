import createModule from './wasm/filedb-wasm.js';

let wasmModule = null;
let status = { loaded: false, loading: false, error: null };

export function getWasmStatus() {
  return status;
}

export function isEngineReady() {
  return wasmModule !== null && status.loaded && !status.error;
}

export async function loadWasmEngine(forceReload = false) {
  if (wasmModule && !forceReload) return wasmModule;
  if (status.loading) {
    await new Promise((resolve) => {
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
      locateFile: (file) => `/wasm/${file}`,
    });

    wasmModule = mod;

    try {
      wasmModule.ccall('db_open', 'number', ['string'], [':memory:']);
    } catch (e) {
      console.warn('[FileDB WASM] db_open notice:', e);
    }

    status = { loaded: true, loading: false, error: null };
    return wasmModule;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load FileDB WASM engine';
    console.error('[FileDB WASM] Loading error:', err);
    status = { loaded: false, loading: false, error: message };
    return null;
  }
}

export function parseDbQueryResult(rawText) {
  if (!rawText || !rawText.trim()) {
    return { columns: [], rows: [], totalRows: 0 };
  }

  const rowBlocks = rawText.trim().split(/\n\s*\n/);
  const rows = [];
  const columnsSet = new Set();

  for (const block of rowBlocks) {
    const lines = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) continue;

    const row = {};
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
  return { columns, rows, totalRows: rows.length };
}

export function sanitizeTableName(name) {
  const base = name.split('.')[0] || name;
  const sanitized = base.replace(/[^a-zA-Z0-9_]/g, '_').toLowerCase();
  return /^[0-9]/.test(sanitized) ? `tbl_${sanitized}` : sanitized || 'data_table';
}

export async function importFileToWasmDb(fileName, content, format, tableName) {
  let mod = await loadWasmEngine();
  if (!mod) {
    mod = await loadWasmEngine(true);
  }
  if (!mod) {
    throw new Error(status.error || 'WASM Engine failed to load');
  }

  const targetTable = tableName || sanitizeTableName(fileName);
  const isJson = format === 'json' || format === 'jsonl';
  const importFn = isJson ? 'db_import_json' : 'db_import_csv';
  const vfsPath = `/${fileName}`;

  try {
    mod.ccall('db_execute', 'number', ['string'], [`DROP TABLE IF EXISTS "${targetTable}"`]);
  } catch {
    // ignore
  }

  mod.FS.writeFile(vfsPath, content);

  const code = mod.ccall(importFn, 'number', ['string', 'string'], [vfsPath, targetTable]);

  if (code !== 0) {
    throw new Error(`C++ ${importFn} failed with code ${code}`);
  }

  const selectSql = `SELECT * FROM "${targetTable}"`;
  const queryResult = queryWasmDb(selectSql);

  return { tableName: targetTable, queryResult };
}

export function executeWasmSql(sql) {
  if (!wasmModule) {
    return { ok: false, error: status.error || 'WASM Engine is loading or not initialized' };
  }
  try {
    const code = wasmModule.ccall('db_execute', 'number', ['string'], [sql]);
    return code === 0 ? { ok: true } : { ok: false, error: `db_execute returned code ${code}` };
  } catch (err) {
    return { ok: false, error: err?.message || 'Error executing SQL in FileDB WASM' };
  }
}

export function dropTable(tableName) {
  return executeWasmSql(`DROP TABLE IF EXISTS "${tableName}"`);
}

export function getTableRowCount(tableName) {
  const result = queryWasmDb(`SELECT count(*) AS cnt FROM "${tableName}"`);
  if (result.error) return 0;
  const row = result.preview?.rows?.[0];
  if (!row) return 0;
  const val = row.cnt ?? row['count(*)'];
  return Number(val) || 0;
}

export function isNonQuerySql(sql) {
  return /^\s*(DROP|CREATE|ALTER|INSERT|UPDATE|DELETE|TRUNCATE|REPLACE)\b/i.test(sql.trim());
}

export function queryWasmDb(sql) {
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

    if (rawOutput?.startsWith('__ERROR__:')) {
      return {
        preview: { columns: [], rows: [], totalRows: 0 },
        executionTimeMs: duration,
        query: sql,
        error: rawOutput.slice('__ERROR__:'.length),
      };
    }

    const preview = parseDbQueryResult(rawOutput);

    return { preview, executionTimeMs: duration, query: sql, rawOutput };
  } catch (err) {
    const duration = Math.round((performance.now() - startTime) * 100) / 100;
    return {
      preview: { columns: [], rows: [], totalRows: 0 },
      executionTimeMs: duration,
      query: sql,
      error: err?.message || 'Error executing query in FileDB WASM',
    };
  }
}

export function getDatabaseTables() {
  if (!wasmModule) return [];
  try {
    const rawTables = wasmModule.ccall(
      'db_query',
      'string',
      ['string'],
      ["SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"]
    );
    const parsed = parseDbQueryResult(rawTables);
    const tables = [];

    for (const row of parsed.rows) {
      const name = row['name'];
      if (!name) continue;

      const sample = queryWasmDb(`SELECT * FROM "${name}" LIMIT 1`);
      tables.push({
        name,
        rowCount: getTableRowCount(name),
        columns: sample.preview.columns,
      });
    }

    return tables;
  } catch {
    return [];
  }
}
