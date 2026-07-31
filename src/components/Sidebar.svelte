<script lang="ts">
  import { appState } from '../lib/app-state.svelte';
  import type { ImportedFile } from '../lib/types';

  function formatIcon(format: ImportedFile['format']): string {
    switch (format) {
      case 'csv':
      case 'tsv':
        return '📊';
      case 'json':
      case 'jsonl':
        return '{ }';
      default:
        return '📄';
    }
  }

  function formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
</script>

<aside class="sidebar" style="width: {appState.sidebarWidth}px">
  <div class="sidebar-header">
    <span class="title">Database Navigator</span>
    <button
      class="icon-btn"
      title="Open SQL Query Editor"
      onclick={() => appState.openNewQueryConsole()}
    >
      ⚡ +SQL
    </button>
  </div>

  <div class="tree">
    <!-- WASM Database Tables Section -->
    <div class="section-title">
      <span class="tree-icon">🗄️</span>
      <span>FileDB Tables ({appState.dbTables.length})</span>
      <button
        class="refresh-btn"
        title="Re-query sqlite_master to update database table list"
        onclick={() => appState.refreshDbTables()}
      >
        🔄
      </button>
    </div>

    {#if appState.dbTables.length === 0}
      <div class="empty-hint">No database tables imported yet</div>
    {:else}
      <ul class="file-list">
        {#each appState.dbTables as tbl (tbl.name)}
          <li>
            <button
              class="file-item"
              class:active={appState.activeTab?.tableName === tbl.name}
              onclick={() => appState.openTabForTable(tbl.name)}
            >
              <span class="file-icon">📋</span>
              <span class="file-info">
                <span class="file-name">{tbl.name}</span>
                <span class="file-meta">{tbl.columns.length} cols · {tbl.rowCount} rows</span>
              </span>
            </button>
          </li>
        {/each}
      </ul>
    {/if}

    <div class="divider"></div>

    <!-- Virtual Filesystem Section -->
    <div class="section-title">
      <span class="tree-icon">📁</span>
      <span>Local Files (/data/)</span>
    </div>

    {#if appState.files.length === 0}
      <div class="empty-hint">Import a CSV / JSON file to begin</div>
    {:else}
      <ul class="file-list">
        {#each appState.files as file (file.path)}
          <li>
            <button
              class="file-item"
              class:active={appState.activeTab?.file?.path === file.path}
              onclick={() => appState.openTabForFile(file)}
            >
              <span class="file-icon">{formatIcon(file.format)}</span>
              <span class="file-info">
                <span class="file-name">{file.name}</span>
                <span class="file-meta">{file.format.toUpperCase()} · {formatSize(file.size)}</span>
              </span>
            </button>
            <button
              class="remove-btn"
              title="Remove from workspace"
              onclick={() => appState.removeFileFromWorkspace(file.path)}
            >
              ×
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  </div>

  <div class="sidebar-footer">
    <div class="path-label">Engine status</div>
    <code class="path-value">
      {appState.wasmStatus.loaded ? 'FileDB WASM Core Active' : 'Loading Engine...'}
    </code>
  </div>
</aside>

<style>
  .sidebar {
    display: flex;
    flex-direction: column;
    background: var(--bg-panel);
    border-right: 1px solid var(--border);
    flex-shrink: 0;
    min-width: 200px;
    max-width: 400px;
  }

  .sidebar-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 12px;
    border-bottom: 1px solid var(--border);
    background: var(--bg-panel-alt);
  }

  .title {
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--text-muted);
  }

  .icon-btn {
    font-size: 11px;
    padding: 2px 6px;
    border-radius: 3px;
    background: rgba(74, 158, 255, 0.15);
    color: var(--accent);
    font-weight: 600;
  }

  .icon-btn:hover {
    background: rgba(74, 158, 255, 0.25);
  }

  .tree {
    flex: 1;
    overflow-y: auto;
    padding: 8px 0;
  }

  .section-title {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 12px;
    font-size: 11px;
    font-weight: 600;
    color: var(--text);
    text-transform: uppercase;
    letter-spacing: 0.03em;
  }

  .refresh-btn {
    margin-left: auto;
    font-size: 10px;
    padding: 1px 4px;
    border-radius: 3px;
    background: transparent;
    opacity: 0.7;
    color: var(--text-muted);
  }

  .refresh-btn:hover {
    opacity: 1;
    background: var(--bg-hover);
    color: var(--accent);
  }

  .divider {
    height: 1px;
    background: var(--border);
    margin: 8px 12px;
  }

  .tree-icon {
    font-size: 13px;
  }

  .empty-hint {
    padding: 8px 24px;
    color: var(--text-dim);
    font-style: italic;
    font-size: 11px;
  }

  .file-list {
    list-style: none;
    margin: 0;
    padding: 0 4px;
  }

  .file-list li {
    display: flex;
    align-items: center;
    gap: 2px;
  }

  .file-item {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 5px 8px;
    border-radius: 4px;
    text-align: left;
    min-width: 0;
  }

  .file-item:hover {
    background: var(--bg-hover);
  }

  .file-item.active {
    background: var(--bg-active);
    border-left: 2px solid var(--accent);
    padding-left: 6px;
  }

  .file-icon {
    font-size: 12px;
    font-family: var(--font-mono);
    width: 20px;
    text-align: center;
    flex-shrink: 0;
  }

  .file-info {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .file-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 12px;
    color: var(--text);
  }

  .file-meta {
    font-size: 10px;
    color: var(--text-dim);
  }

  .remove-btn {
    width: 20px;
    height: 20px;
    border-radius: 3px;
    color: var(--text-dim);
    opacity: 0;
    flex-shrink: 0;
  }

  .file-list li:hover .remove-btn {
    opacity: 1;
  }

  .remove-btn:hover {
    background: rgba(224, 108, 117, 0.2);
    color: var(--error);
  }

  .sidebar-footer {
    padding: 8px 12px;
    border-top: 1px solid var(--border);
    background: var(--bg-panel-alt);
  }

  .path-label {
    font-size: 10px;
    color: var(--text-dim);
    margin-bottom: 2px;
  }

  .path-value {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--accent);
  }
</style>
