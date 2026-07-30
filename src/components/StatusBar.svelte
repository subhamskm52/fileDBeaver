<script lang="ts">
  import { appState } from '../lib/app-state.svelte';
</script>

<footer class="status-bar">
  <span class="status-item">{appState.statusMessage}</span>

  <span class="spacer"></span>

  {#if appState.activeTab}
    <span class="status-item mono">{appState.activeTab.file.path}</span>
  {/if}

  <span class="status-item">
    Files: {appState.files.length}
  </span>

  <span class="status-item" class:ok={appState.wasmStatus.loaded && !appState.wasmStatus.error} class:warn={!!appState.wasmStatus.error}>
    WASM: {appState.wasmStatus.loading ? 'loading...' : appState.wasmStatus.error ? 'stub' : appState.wasmStatus.loaded ? 'ready' : 'idle'}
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
