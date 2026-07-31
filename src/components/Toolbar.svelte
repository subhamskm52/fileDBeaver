<script lang="ts">
  import { appState } from '../lib/app-state.svelte';

  let fileInput: HTMLInputElement;

  function triggerImport() {
    fileInput?.click();
  }

  function onFilesSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) {
      appState.importFiles(input.files);
      input.value = '';
    }
  }
</script>

<header class="toolbar">
  <div class="logo-group">
    <span class="logo-icon">⚡</span>
    <span class="logo-text">FileDB Beaver</span>
    <span class="version-tag">C++ WASM Engine</span>
  </div>

  <div class="actions">
    <button class="action-btn primary" onclick={triggerImport} title="Import CSV/JSON file into FileDB WASM">
      <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
        <path d="M8 1v9M4 6l4-4 4 4M2 13h12" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round"/>
      </svg>
      Import File
    </button>

    <button
      class="action-btn"
      onclick={() => appState.openNewQueryConsole()}
      title="Open a new SQL Console"
    >
      <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
        <path d="M4 2h8a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2z"/>
      </svg>
      + New SQL
    </button>

    <button
      class="action-btn success"
      onclick={() => appState.executeActiveTabQuery()}
      disabled={!appState.activeTab}
      title="Run SELECT query on active table/console"
    >
      <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
        <path d="M5 3l8 5-8 5V3z"/>
      </svg>
      Execute Query
    </button>

    <button class="action-btn" onclick={() => appState.initEngine()} title="Reload FileDB WASM engine">
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
        <path d="M13 3v4H9M3 13V9h4"/>
        <path d="M3.5 6.5A5.5 5.5 0 0112 4.5M12.5 9.5A5.5 5.5 0 014 11.5"/>
      </svg>
      Reload WASM
    </button>
  </div>

  <input
    bind:this={fileInput}
    type="file"
    accept=".csv,.tsv,.json,.jsonl,.ndjson,.txt"
    multiple
    onchange={onFilesSelected}
    style="display: none;"
  />
</header>

<style>
  .toolbar {
    display: flex;
    align-items: center;
    gap: 16px;
    height: var(--toolbar-height);
    padding: 0 12px;
    background: var(--bg-toolbar);
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
  }

  .logo-group {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .logo-icon {
    font-size: 16px;
  }

  .logo-text {
    font-size: 14px;
    font-weight: 700;
    color: var(--text);
    letter-spacing: -0.01em;
  }

  .version-tag {
    font-size: 10px;
    padding: 1px 5px;
    border-radius: 3px;
    background: rgba(74, 158, 255, 0.12);
    color: var(--accent);
    font-weight: 600;
    margin-left: 4px;
  }

  .actions {
    display: flex;
    gap: 6px;
    margin-left: auto;
  }

  .action-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: 4px;
    font-size: 12px;
    font-weight: 500;
    color: var(--text-muted);
    background: var(--bg-panel);
    border: 1px solid var(--border);
    transition: all 0.15s;
  }

  .action-btn:hover:not(:disabled) {
    background: var(--bg-hover);
    color: var(--text);
    border-color: var(--accent);
  }

  .action-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .action-btn.primary {
    background: var(--accent);
    color: #ffffff;
    border-color: var(--accent);
  }

  .action-btn.primary:hover:not(:disabled) {
    background: var(--accent-hover);
  }

  .action-btn.success {
    background: #238636;
    color: #ffffff;
    border-color: #238636;
  }

  .action-btn.success:hover:not(:disabled) {
    background: #2ea043;
  }
</style>
