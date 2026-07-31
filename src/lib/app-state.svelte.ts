import { initMemfs, importFileToMemfs, listImportedFiles, readFileContent, removeFile } from './memfs-store';
import {
  loadWasmEngine,
  importFileToWasmDb,
  queryWasmDb,
  getWasmStatus,
  getDatabaseTables,
  sanitizeTableName,
} from './wasm-engine';
import type { DataTab, DbTableInfo, ImportedFile, QueryResult, WasmEngineStatus } from './types';

const SAMPLE_CSV = `product_id,product_name,category,price,in_stock,rating,launch_date
101,iPhone 15,Electronics,799.99,true,4.8,2023-09-22
102,Galaxy S24,Electronics,749.99,true,4.7,2024-01-17
103,MacBook Air,Computers,1199.00,true,4.9,2024-03-08
104,Office Chair,Furniture,189.50,false,4.3,2022-11-15
105,Mechanical Keyboard,Accessories,129.99,true,4.6,2023-05-10
106,27 Inch Monitor,Computers,299.99,true,4.5,2024-02-20
107,Wireless Mouse,Accessories,49.99,true,4.4,2022-08-12
108,Standing Desk,Furniture,399.00,false,4.7,2023-07-01`;

initMemfs();

class AppState {
  files = $state<ImportedFile[]>(listImportedFiles());
  dbTables = $state<DbTableInfo[]>([]);
  tabs = $state<DataTab[]>([]);
  activeTabId = $state<string | null>(null);
  wasmStatus = $state<WasmEngineStatus>(getWasmStatus());
  statusMessage = $state('Initializing...');
  sidebarWidth = $state(260);
  queryHistory = $state<string[]>([]);

  activeTab = $derived(this.tabs.find((tab) => tab.id === this.activeTabId) ?? null);

  async initEngine(): Promise<void> {
    this.statusMessage = 'Loading FileDB WASM engine...';
    await loadWasmEngine();
    this.wasmStatus = getWasmStatus();

    if (this.wasmStatus.error) {
      this.statusMessage = `WASM load error: ${this.wasmStatus.error}`;
      return;
    }

    this.statusMessage = 'FileDB WASM Engine ready';

    // Seed sample abc.csv if workspace is empty
    if (this.files.length === 0) {
      const sampleFile = new File([SAMPLE_CSV], 'abc.csv', { type: 'text/csv' });
      await this.importFiles([sampleFile]);
    } else {
      // Sync existing memfs files into WASM DB
      for (const file of this.files) {
        try {
          const content = readFileContent(file.path);
          await importFileToWasmDb(file.name, content, file.format, file.tableName);
        } catch (e) {
          console.warn(`Failed to sync ${file.name} to WASM DB:`, e);
        }
      }
      this.refreshDbTables();
      if (this.files.length > 0 && this.tabs.length === 0) {
        this.openTabForFile(this.files[0]);
      }
    }
  }

  refreshDbTables(): void {
    this.dbTables = getDatabaseTables();
  }

  async importFiles(fileList: FileList | File[]): Promise<void> {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    this.statusMessage = `Importing ${files.length} file(s) into FileDB WASM...`;

    for (const file of files) {
      const imported = await importFileToMemfs(file);
      const tableName = sanitizeTableName(imported.name);
      imported.tableName = tableName;
      
      try {
        const text = await file.text();
        const { queryResult } = await importFileToWasmDb(
          file.name,
          text,
          imported.format,
          tableName
        );

        this.files = listImportedFiles().map((f) => ({
          ...f,
          tableName: sanitizeTableName(f.name),
        }));

        this.refreshDbTables();
        this.openTabForFile(imported, queryResult);
      } catch (err: any) {
        console.error(`Import failed for ${file.name}:`, err);
        this.statusMessage = `Error importing ${file.name}: ${err?.message || err}`;
      }
    }

    this.statusMessage = `Successfully imported ${files.length} file(s) into FileDB WASM`;
  }

  openTabForFile(file: ImportedFile, precomputedResult?: QueryResult): void {
    const tableName = file.tableName || sanitizeTableName(file.name);
    const existing = this.tabs.find((tab) => tab.file?.path === file.path);

    if (existing) {
      this.activeTabId = existing.id;
      if (!existing.result && precomputedResult) {
        existing.result = precomputedResult;
      }
      return;
    }

    const sqlQuery = `SELECT * FROM "${tableName}"`;
    const result = precomputedResult || queryWasmDb(sqlQuery);

    const tab: DataTab = {
      id: crypto.randomUUID(),
      title: file.name,
      type: 'file',
      file,
      tableName,
      sqlQuery,
      result,
    };

    this.tabs = [...this.tabs, tab];
    this.activeTabId = tab.id;
  }

  openTabForTable(tableName: string): void {
    const existing = this.tabs.find((tab) => tab.tableName === tableName && tab.type === 'file');
    if (existing) {
      this.activeTabId = existing.id;
      return;
    }

    const sqlQuery = `SELECT * FROM "${tableName}"`;
    const result = queryWasmDb(sqlQuery);

    const tab: DataTab = {
      id: crypto.randomUUID(),
      title: tableName,
      type: 'file',
      tableName,
      sqlQuery,
      result,
    };

    this.tabs = [...this.tabs, tab];
    this.activeTabId = tab.id;
  }

  openNewQueryConsole(initialSql: string = 'SELECT * FROM "abc"'): void {
    const tab: DataTab = {
      id: crypto.randomUUID(),
      title: `SQL Console ${this.tabs.filter((t) => t.type === 'query').length + 1}`,
      type: 'query',
      sqlQuery: initialSql,
      result: queryWasmDb(initialSql),
    };

    this.tabs = [...this.tabs, tab];
    this.activeTabId = tab.id;
  }

  executeActiveTabQuery(overrideSql?: string): void {
    const tab = this.activeTab;
    if (!tab) return;

    const sqlToRun = (overrideSql ?? tab.sqlQuery).trim();
    if (!sqlToRun) return;

    tab.sqlQuery = sqlToRun;
    this.statusMessage = `Executing SELECT query...`;

    const result = queryWasmDb(sqlToRun);
    tab.result = result;

    if (!this.queryHistory.includes(sqlToRun)) {
      this.queryHistory = [sqlToRun, ...this.queryHistory.slice(0, 49)];
    }

    if (result.error) {
      this.statusMessage = `Query Error: ${result.error}`;
    } else {
      this.statusMessage = `Query executed in ${result.executionTimeMs} ms (${result.preview.rows.length} rows returned)`;
    }

    this.refreshDbTables();
  }

  closeTab(tabId: string): void {
    const index = this.tabs.findIndex((tab) => tab.id === tabId);
    if (index === -1) return;

    const nextTabs = this.tabs.filter((tab) => tab.id !== tabId);
    this.tabs = nextTabs;

    if (this.activeTabId === tabId) {
      this.activeTabId = nextTabs[Math.min(index, nextTabs.length - 1)]?.id ?? null;
    }
  }

  removeFileFromWorkspace(path: string): void {
    const fileToRemove = this.files.find((f) => f.path === path);
    removeFile(path);
    this.files = listImportedFiles().map((f) => ({
      ...f,
      tableName: sanitizeTableName(f.name),
    }));

    if (fileToRemove) {
      this.tabs = this.tabs.filter((tab) => tab.file?.path !== path);
    }
    if (this.activeTab && this.activeTab.file?.path === path) {
      this.activeTabId = this.tabs[0]?.id ?? null;
    }
    this.refreshDbTables();
  }
}

export const appState = new AppState();
