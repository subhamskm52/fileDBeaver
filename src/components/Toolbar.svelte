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
  <div class="menu-group">
    <button class="menu-btn" onclick={triggerImport}>File</button>
    <button class="menu-btn">Edit</button>
    <button class="menu-btn">View</button>
    <button class="menu-btn">Tools</button>
  </div>

  <div class="actions">
    <button class="action-btn primary" onclick={triggerImport} title="Import file">
      <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
        <path d="M8 1v9M4 6l4-4 4 4M2 13h12" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round"/>
      </svg>
      Import
    </button>
    <button
      class="action-btn"
      onclick={() => appState.runEngineOnActiveFile()}
      disabled={!appState.activeTab}
      title="Run ETL engine on active file"
    >
      <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
        <path d="M5 3l8 5-8 5V3z"/>
      </svg>
      Run
    </button>
    <button class="action-btn" onclick={() => appState.initEngine()} title="Reload WASM engine">
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
        <path d="M13 3v4H9M3 13V9h4"/>
        <path d="M3.5 6.5A5.5 5.5 0 0112 4.5M12.5 9.5A5.5 5.5 0 014 11.5"/>
      </svg>
      Reload Engine
    </button>
  </div>

  <input
    bind:this={fileInput}
    type="file"
    accept=".csv,.tsv,.json,.jsonl,.ndjson,.txt"
    multiple
    onchange={onFilesSelected}
  />
</header>

<style>
  .toolbar {
    display: flex;
    align-items: center;
    gap: 16px;
    height: var(--toolbar-height);
    padding: 0 8px;
    background: var(--bg-toolbar);
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
  }

  .menu-group {
    display: flex;
    gap: 2px;
  }

  .menu-btn {
    padding: 4px 10px;
    border-radius: 3px;
    color: var(--text-muted);
  }

  .menu-btn:hover {
    background: var(--bg-hover);
    color: var(--text);
  }

  .actions {
    display: flex;
    gap: 4px;
    margin-left: auto;
  }

  .action-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: 3px;
    color: var(--text-muted);
    border: 1px solid transparent;
  }

  .action-btn:hover:not(:disabled) {
    background: var(--bg-hover);
    color: var(--text);
    border-color: var(--border);
  }

  .action-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .action-btn.primary {
    color: var(--accent);
  }

  .action-btn.primary:hover:not(:disabled) {
    background: rgba(74, 158, 255, 0.12);
    border-color: rgba(74, 158, 255, 0.3);
  }
</style>
