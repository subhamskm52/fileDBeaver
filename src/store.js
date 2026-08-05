import { createStore } from 'solid-js/store';
import { initMemfs, importFileToMemfs, listImportedFiles, readFileContent, removeFile } from './lib/memfs-store';
import {
  loadWasmEngine,
  importFileToWasmDb,
  queryWasmDb,
  getWasmStatus,
  getDatabaseTables,
  sanitizeTableName,
  dropTable,
  executeWasmSql,
  isNonQuerySql,
} from './lib/wasm-engine';

initMemfs();

export const [appState, setAppState] = createStore({
  files: listImportedFiles(),
  dbTables: [],
  tabs: [],
  activeTabId: null,
  wasmStatus: getWasmStatus(),
  statusMessage: 'Initializing...',
  sidebarWidth: 260,
  queryHistory: [],
});

export function activeTab() {
  return appState.tabs.find((tab) => tab.id === appState.activeTabId) ?? null;
}

export async function initEngine() {
  setAppState('statusMessage', 'Loading FileDB WASM engine...');
  await loadWasmEngine();
  setAppState('wasmStatus', getWasmStatus());

  if (appState.wasmStatus.error) {
    setAppState('statusMessage', `WASM load error: ${appState.wasmStatus.error}`);
    return;
  }

  setAppState('statusMessage', 'FileDB WASM Engine ready');

  for (const file of appState.files) {
    try {
      const content = readFileContent(file.path);
      await importFileToWasmDb(file.name, content, file.format, file.tableName);
    } catch (e) {
      console.warn(`Failed to sync ${file.name} to WASM DB:`, e);
    }
  }

  refreshDbTables();
}

export function refreshDbTables() {
  setAppState('dbTables', getDatabaseTables());
}

export async function importFiles(fileList) {
  const files = Array.from(fileList);
  if (files.length === 0) return;

  setAppState('statusMessage', `Importing ${files.length} file(s) into FileDB WASM...`);

  for (const file of files) {
    const imported = await importFileToMemfs(file);
    const tableName = sanitizeTableName(imported.name);
    imported.tableName = tableName;

    try {
      const text = await file.text();
      await importFileToWasmDb(file.name, text, imported.format, tableName);

      setAppState(
        'files',
        listImportedFiles().map((f) => ({
          ...f,
          tableName: sanitizeTableName(f.name),
        }))
      );

      refreshDbTables();
      setAppState('statusMessage', `Imported ${imported.name} → table "${tableName}"`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`Import failed for ${file.name}:`, err);
      setAppState('statusMessage', `Error importing ${file.name}: ${message}`);
    }
  }

  setAppState('statusMessage', `Successfully imported ${files.length} file(s) into FileDB WASM`);
}

export function openTabForFile(file, precomputedResult) {
  const tableName = file.tableName || sanitizeTableName(file.name);
  const existing = appState.tabs.find((tab) => tab.file?.path === file.path);

  if (existing) {
    setAppState('activeTabId', existing.id);
    if (!existing.result && precomputedResult) {
      const idx = appState.tabs.findIndex((t) => t.id === existing.id);
      setAppState('tabs', idx, 'result', precomputedResult);
    }
    return;
  }

  const sqlQuery = `SELECT * FROM "${tableName}"`;
  const result = precomputedResult || queryWasmDb(sqlQuery);

  const tab = {
    id: crypto.randomUUID(),
    title: file.name,
    type: 'file',
    file,
    tableName,
    sqlQuery,
    result,
  };

  setAppState('tabs', (tabs) => [...tabs, tab]);
  setAppState('activeTabId', tab.id);
}

export function openTabForTable(tableName) {
  const existing = appState.tabs.find((tab) => tab.tableName === tableName && tab.type === 'file');
  if (existing) {
    setAppState('activeTabId', existing.id);
    return;
  }

  const sqlQuery = `SELECT * FROM "${tableName}"`;
  const result = queryWasmDb(sqlQuery);

  const tab = {
    id: crypto.randomUUID(),
    title: tableName,
    type: 'file',
    tableName,
    sqlQuery,
    result,
  };

  setAppState('tabs', (tabs) => [...tabs, tab]);
  setAppState('activeTabId', tab.id);
}

export function openNewQueryConsole(initialSql = '') {
  const tab = {
    id: crypto.randomUUID(),
    title: `SQL Console ${appState.tabs.filter((t) => t.type === 'query').length + 1}`,
    type: 'query',
    sqlQuery: initialSql,
    result: queryWasmDb(initialSql),
  };

  setAppState('tabs', (tabs) => [...tabs, tab]);
  setAppState('activeTabId', tab.id);
}

export function openQueryInNewTab(sql) {
  const trimmed = sql.trim();
  if (!trimmed) return;

  const tab = {
    id: crypto.randomUUID(),
    title: `SQL Console ${appState.tabs.filter((t) => t.type === 'query').length + 1}`,
    type: 'query',
    sqlQuery: trimmed,
    result: {
      preview: { columns: [], rows: [], totalRows: 0 },
      executionTimeMs: 0,
      query: trimmed,
    },
  };

  setAppState('tabs', (tabs) => [...tabs, tab]);
  setAppState('activeTabId', tab.id);
  executeActiveTabQuery(trimmed);
}

function addToQueryHistory(sql) {
  if (!sql || appState.queryHistory.includes(sql)) return;
  setAppState('queryHistory', [sql, ...appState.queryHistory.slice(0, 49)]);
}

export function executeActiveTabQuery(overrideSql) {
  const tab = activeTab();
  if (!tab) return;

  const sqlToRun = (overrideSql ?? tab.sqlQuery).trim();
  if (!sqlToRun) return;

  const tabIdx = appState.tabs.findIndex((t) => t.id === tab.id);
  if (tabIdx === -1) return;

  setAppState('tabs', tabIdx, 'sqlQuery', sqlToRun);

  if (isNonQuerySql(sqlToRun)) {
    setAppState('statusMessage', 'Executing SQL...');
    const { ok, error } = executeWasmSql(sqlToRun);
    if (!ok) {
      setAppState('statusMessage', `Query Error: ${error}`);
      setAppState('tabs', tabIdx, 'result', {
        preview: { columns: [], rows: [], totalRows: 0 },
        executionTimeMs: 0,
        query: sqlToRun,
        error,
      });
    } else {
      setAppState('tabs', tabIdx, 'result', {
        preview: { columns: [], rows: [], totalRows: 0 },
        executionTimeMs: 0,
        query: sqlToRun,
        rawOutput: 'OK',
      });
      setAppState('statusMessage', 'SQL executed successfully');
    }
    addToQueryHistory(sqlToRun);
    refreshDbTables();
    return;
  }

  setAppState('statusMessage', 'Executing SELECT query...');

  const result = queryWasmDb(sqlToRun);
  setAppState('tabs', tabIdx, 'result', result);

  addToQueryHistory(sqlToRun);

  if (result.error) {
    setAppState('statusMessage', `Query Error: ${result.error}`);
  } else {
    setAppState(
      'statusMessage',
      `Query executed in ${result.executionTimeMs} ms (${result.preview.rows.length} rows returned)`
    );
  }

  refreshDbTables();
}

export function closeTab(tabId) {
  const index = appState.tabs.findIndex((tab) => tab.id === tabId);
  if (index === -1) return;

  const nextTabs = appState.tabs.filter((tab) => tab.id !== tabId);
  setAppState('tabs', nextTabs);

  if (appState.activeTabId === tabId) {
    setAppState('activeTabId', nextTabs[Math.min(index, nextTabs.length - 1)]?.id ?? null);
  }
}

export function dropTableFromDb(tableName) {
  const { ok, error } = dropTable(tableName);
  if (!ok) {
    setAppState('statusMessage', `Drop failed: ${error}`);
    return;
  }

  const nextTabs = appState.tabs.filter((tab) => tab.tableName !== tableName);
  setAppState('tabs', nextTabs);

  if (!nextTabs.find((t) => t.id === appState.activeTabId)) {
    setAppState('activeTabId', nextTabs[0]?.id ?? null);
  }

  refreshDbTables();
  setAppState('statusMessage', `Dropped table "${tableName}"`);
}

export function removeFileFromWorkspace(path) {
  const fileToRemove = appState.files.find((f) => f.path === path);
  removeFile(path);
  setAppState(
    'files',
    listImportedFiles().map((f) => ({
      ...f,
      tableName: sanitizeTableName(f.name),
    }))
  );

  if (fileToRemove) {
    const tableName = fileToRemove.tableName || sanitizeTableName(fileToRemove.name);
    dropTable(tableName);
    setAppState('tabs', appState.tabs.filter((tab) => tab.file?.path !== path && tab.tableName !== tableName));
  }

  const current = activeTab();
  if (current?.file?.path === path) {
    setAppState('activeTabId', appState.tabs[0]?.id ?? null);
  }

  refreshDbTables();
}
