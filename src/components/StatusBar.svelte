<script lang="ts">
  import { appState } from '../lib/app-state.svelte';
</script>

<footer class="status-bar">
  <span class="status-item">{appState.statusMessage}</span>

  <span class="spacer"></span>

  {#if appState.activeTab?.tableName}
    <span class="status-item mono">Table: {appState.activeTab.tableName}</span>
  {/if}

  <span class="status-item">
    Tables: {appState.dbTables.length}
  </span>

  <span class="status-item">
    Files: {appState.files.length}
  </span>

  <span
    class="status-item"
    class:ok={appState.wasmStatus.loaded && !appState.wasmStatus.error}
    class:warn={!!appState.wasmStatus.error}
  >
    FileDB WASM: {appState.wasmStatus.loading
      ? 'loading...'
      : appState.wasmStatus.error
        ? 'error'
        : appState.wasmStatus.loaded
          ? 'ready'
          : 'idle'}
  </span>
</footer>

<style>
  .status-bar {
    display: flex;
    align-items: center;
    gap: 16px;
    height: var(--status-height);
    padding: 0 12px;
    background: var(--bg-panel-alt);
    border-top: 1px solid var(--border);
    font-size: 11px;
    color: var(--text-dim);
    flex-shrink: 0;
  }

  .status-item {
    white-space: nowrap;
  }

  .status-item.mono {
    font-family: var(--font-mono);
    color: var(--accent);
  }

  .status-item.ok {
    color: var(--success);
  }

  .status-item.warn {
    color: var(--warning);
  }

  .spacer {
    flex: 1;
  }
</style>
