import { initMemfs, importFileToMemfs, listImportedFiles, readFileContent, removeFile } from './memfs-store';
import { parseFilePreview } from './file-parser';
import { loadWasmEngine, processFileWithEngine, getWasmStatus } from './wasm-engine';
import type { DataTab, ImportedFile, ProcessResult, TablePreview, WasmEngineStatus } from './types';

initMemfs();

class AppState {
  files = $state<ImportedFile[]>(listImportedFiles());
  tabs = $state<DataTab[]>([]);
  activeTabId = $state<string | null>(null);
  wasmStatus = $state<WasmEngineStatus>(getWasmStatus());
  lastProcessResult = $state<ProcessResult | null>(null);
  statusMessage = $state('Ready');
  sidebarWidth = $state(260);

  activeTab = $derived(this.tabs.find((tab) => tab.id === this.activeTabId) ?? null);

  activePreview = $derived.by((): TablePreview | null => {
    const tab = this.activeTab;
    if (!tab) return null;
    try {
      const content = readFileContent(tab.file.path);
      return parseFilePreview(content, tab.file.format);
    } catch {
      return null;
    }
  });

  async importFiles(fileList: FileList | File[]): Promise<void> {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    this.statusMessage = `Importing ${files.length} file(s)...`;

    for (const file of files) {
      const imported = await importFileToMemfs(file);
      this.files = listImportedFiles();
      this.openTab(imported);
    }

    this.statusMessage = `Imported ${files.length} file(s) into memfs`;
  }

  openTab(file: ImportedFile): void {
    const existing = this.tabs.find((tab) => tab.file.path === file.path);
    if (existing) {
      this.activeTabId = existing.id;
      return;
    }

    const tab: DataTab = { id: crypto.randomUUID(), file };
    this.tabs = [...this.tabs, tab];
    this.activeTabId = tab.id;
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
    removeFile(path);
    this.files = listImportedFiles();
    this.tabs = this.tabs.filter((tab) => tab.file.path !== path);
    if (this.activeTab && this.activeTab.file.path === path) {
      this.activeTabId = this.tabs[0]?.id ?? null;
    }
  }

  async initEngine(): Promise<void> {
    this.statusMessage = 'Loading WASM engine...';
    await loadWasmEngine();
    this.wasmStatus = getWasmStatus();
    this.statusMessage = this.wasmStatus.error
      ? `Engine ready (stub): ${this.wasmStatus.error}`
      : 'Engine ready';
  }

  async runEngineOnActiveFile(): Promise<void> {
    const tab = this.activeTab;
    if (!tab) {
      this.statusMessage = 'No file selected';
      return;
    }

    this.statusMessage = `Processing ${tab.file.path}...`;
    const result = await processFileWithEngine(tab.file.path);
    this.lastProcessResult = result;
    this.wasmStatus = getWasmStatus();
    this.statusMessage = result.message;
  }
}

export const appState = new AppState();
