import { For, Show } from 'solid-js';
import {
  appState,
  openNewQueryConsole,
  openTabForFile,
  openTabForTable,
  refreshDbTables,
  removeFileFromWorkspace,
  activeTab,
} from '../store';

function formatIcon(format) {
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

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function Sidebar() {
  return (
    <aside class="sidebar" style={{ width: `${appState.sidebarWidth}px` }}>
      <div class="sidebar-header">
        <span class="title">Navigator</span>
        <button class="icon-btn" title="Open SQL Console" onClick={() => openNewQueryConsole()}>
          +SQL
        </button>
      </div>

      <div class="tree">
        <div class="section-title">
          <span class="tree-icon">🗄️</span>
          <span>Tables ({appState.dbTables.length})</span>
          <button class="refresh-btn" title="Refresh tables" onClick={() => refreshDbTables()}>
            ↻
          </button>
        </div>

        <Show when={appState.dbTables.length > 0} fallback={<div class="empty-hint">No tables yet</div>}>
          <ul class="file-list">
            <For each={appState.dbTables}>
              {(tbl) => (
                <li>
                  <button
                    class="file-item"
                    classList={{ active: activeTab()?.tableName === tbl.name }}
                    onClick={() => openTabForTable(tbl.name)}
                  >
                    <span class="file-icon">📋</span>
                    <span class="file-info">
                      <span class="file-name">{tbl.name}</span>
                      <span class="file-meta">{tbl.columns.length} cols · {tbl.rowCount} rows</span>
                    </span>
                  </button>
                </li>
              )}
            </For>
          </ul>
        </Show>

        <div class="divider" />

        <div class="section-title">
          <span class="tree-icon">📁</span>
          <span>Files</span>
        </div>

        <Show when={appState.files.length > 0} fallback={<div class="empty-hint">Import a file to begin</div>}>
          <ul class="file-list">
            <For each={appState.files}>
              {(file) => (
                <li>
                  <button
                    class="file-item"
                    classList={{ active: activeTab()?.file?.path === file.path }}
                    onClick={() => openTabForFile(file)}
                  >
                    <span class="file-icon">{formatIcon(file.format)}</span>
                    <span class="file-info">
                      <span class="file-name">{file.name}</span>
                      <span class="file-meta">{file.format.toUpperCase()} · {formatSize(file.size)}</span>
                    </span>
                  </button>
                  <button
                    class="remove-btn"
                    title="Remove"
                    onClick={() => removeFileFromWorkspace(file.path)}
                  >
                    ×
                  </button>
                </li>
              )}
            </For>
          </ul>
        </Show>
      </div>

      <div class="sidebar-footer">
        <div class="path-label">Engine</div>
        <code class="path-value">
          {appState.wasmStatus.loaded ? 'FileDB WASM ready' : 'Loading...'}
        </code>
      </div>
    </aside>
  );
}
