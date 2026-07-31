<script lang="ts">
  import { appState } from '../lib/app-state.svelte';
  import type { DataTab } from '../lib/types';

  interface Props {
    tab: DataTab;
  }

  let { tab }: Props = $props();

  let filterText = $state('');
  let viewMode = $state<'grid' | 'raw'>('grid');

  let sqlInput = $derived(tab.sqlQuery);

  function handleKeydown(e: KeyboardEvent) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      runCurrentQuery();
    }
  }

  function runCurrentQuery() {
    appState.executeActiveTabQuery(tab.sqlQuery);
  }

  function applyPresetQuery(presetSql: string) {
    tab.sqlQuery = presetSql;
    runCurrentQuery();
  }

  let filteredRows = $derived.by(() => {
    if (!tab.result?.preview.rows) return [];
    if (!filterText.trim()) return tab.result.preview.rows;

    const term = filterText.toLowerCase().trim();
    return tab.result.preview.rows.filter((row) =>
      Object.values(row).some((val) => String(val).toLowerCase().includes(term))
    );
  });
</script>

<div class="data-view">
  <!-- Interactive SQL Query Console -->
  <div class="sql-console">
    <div class="console-header">
      <span class="console-title">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
          <path d="M4 2h8a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V4a2 2 0 012-2zm0 1.5a.5.5 0 00-.5.5v8a.5.5 0 00.5.5h8a.5.5 0 00.5-.5V4a.5.5 0 00-.5-.5H4z"/>
        </svg>
        SQL Query Console
      </span>

      <div class="preset-group">
        <span class="preset-label">Quick Queries:</span>
        {#if tab.tableName}
          <button
            class="preset-btn"
            onclick={() => applyPresetQuery(`SELECT * FROM "${tab.tableName}"`)}
          >
            SELECT *
          </button>
          <button
            class="preset-btn"
            onclick={() => applyPresetQuery(`SELECT count(*) FROM "${tab.tableName}"`)}
          >
            COUNT(*)
          </button>
          <button
            class="preset-btn"
            onclick={() => applyPresetQuery(`SELECT * FROM "${tab.tableName}" LIMIT 5`)}
          >
            LIMIT 5
          </button>
        {/if}
      </div>

      <button class="run-btn" onclick={runCurrentQuery} title="Execute Query (Ctrl + Enter)">
        <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor">
          <path d="M4 2.5l9 5.5-9 5.5v-11z"/>
        </svg>
        Execute Query
        <kbd>Ctrl+Enter</kbd>
      </button>
    </div>

    <div class="editor-wrap">
      <textarea
        class="sql-editor"
        bind:value={tab.sqlQuery}
        onkeydown={handleKeydown}
        placeholder="Type SELECT query here, e.g. SELECT * FROM 'abc' WHERE price > 100"
        rows="2"
      ></textarea>
    </div>
  </div>

  <!-- Query Results Header & Controls -->
  <div class="results-header">
    <div class="meta-left">
      <span class="badge wasm-badge">FileDB WASM Core</span>

      {#if tab.result?.executionTimeMs !== undefined}
        <span class="time-stat">⚡ {tab.result.executionTimeMs} ms</span>
      {/if}

      {#if tab.result?.preview}
        <span class="row-stat">
          {filteredRows.length} of {tab.result.preview.totalRows} rows
          ({tab.result.preview.columns.length} columns)
        </span>
      {/if}
    </div>

    <div class="controls-right">
      <input
        type="text"
        class="search-input"
        placeholder="Filter rows..."
        bind:value={filterText}
      />

      <div class="mode-toggle">
        <button
          class="mode-btn"
          class:active={viewMode === 'grid'}
          onclick={() => (viewMode = 'grid')}
        >
          Grid
        </button>
        <button
          class="mode-btn"
          class:active={viewMode === 'raw'}
          onclick={() => (viewMode = 'raw')}
        >
          Raw Text
        </button>
      </div>
    </div>
  </div>

  <!-- Error display -->
  {#if tab.result?.error}
    <div class="error-banner">
      <span class="error-icon">⚠️</span>
      <div class="error-msg">
        <strong>SQL Execution Error:</strong>
        <span>{tab.result.error}</span>
      </div>
    </div>
  {/if}

  <!-- View Content -->
  <div class="content-area">
    {#if viewMode === 'raw'}
      <pre class="raw-output">{tab.result?.rawOutput || 'No output'}</pre>
    {:else if !tab.result?.preview || tab.result.preview.columns.length === 0}
      <div class="empty-state">
        <span>No results returned. Run a SELECT query above.</span>
      </div>
    {:else}
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th class="row-num">#</th>
              {#each tab.result.preview.columns as col (col)}
                <th>{col}</th>
              {/each}
            </tr>
          </thead>
          <tbody>
            {#each filteredRows as row, i (i)}
              <tr>
                <td class="row-num">{i + 1}</td>
                {#each tab.result.preview.columns as col (col)}
                  <td title={row[col] ?? ''}>{row[col] ?? ''}</td>
                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</div>

<style>
  .data-view {
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
    background: var(--bg-app);
  }

  .sql-console {
    background: var(--bg-panel);
    border-bottom: 1px solid var(--border);
    display: flex;
    flex-direction: column;
  }

  .console-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 6px 12px;
    background: var(--bg-panel-alt);
    border-bottom: 1px solid var(--border);
  }

  .console-title {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    font-weight: 600;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .preset-group {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-left: auto;
    margin-right: 12px;
  }

  .preset-label {
    font-size: 10px;
    color: var(--text-dim);
  }

  .preset-btn {
    font-size: 10px;
    font-family: var(--font-mono);
    padding: 2px 6px;
    border-radius: 3px;
    background: var(--bg-input);
    color: var(--accent);
    border: 1px solid var(--border);
  }

  .preset-btn:hover {
    background: var(--bg-hover);
    border-color: var(--accent);
  }

  .run-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 12px;
    border-radius: 4px;
    background: #238636;
    color: #ffffff;
    font-size: 12px;
    font-weight: 600;
    border: 1px solid rgba(255, 255, 255, 0.1);
    transition: background 0.15s;
  }

  .run-btn:hover {
    background: #2ea043;
  }

  .run-btn kbd {
    font-family: var(--font-mono);
    font-size: 9px;
    background: rgba(0, 0, 0, 0.3);
    padding: 1px 4px;
    border-radius: 2px;
    opacity: 0.85;
  }

  .editor-wrap {
    padding: 8px 12px;
  }

  .sql-editor {
    width: 100%;
    font-family: var(--font-mono);
    font-size: 13px;
    line-height: 1.5;
    color: #58a6ff;
    background: var(--bg-input);
    border: 1px solid var(--border);
    border-radius: 4px;
    padding: 8px 12px;
    resize: vertical;
    outline: none;
    box-sizing: border-box;
  }

  .sql-editor:focus {
    border-color: var(--accent);
    box-shadow: 0 0 0 2px rgba(74, 158, 255, 0.15);
  }

  .results-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 6px 12px;
    background: var(--bg-panel-alt);
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
  }

  .meta-left {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .wasm-badge {
    font-size: 10px;
    padding: 2px 6px;
    border-radius: 3px;
    background: rgba(74, 158, 255, 0.12);
    color: var(--accent);
    border: 1px solid rgba(74, 158, 255, 0.3);
    font-weight: 600;
  }

  .time-stat {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--success);
    font-weight: 500;
  }

  .row-stat {
    font-size: 11px;
    color: var(--text-dim);
  }

  .controls-right {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .search-input {
    font-size: 11px;
    padding: 3px 8px;
    border-radius: 3px;
    border: 1px solid var(--border);
    background: var(--bg-input);
    color: var(--text);
    width: 140px;
  }

  .mode-toggle {
    display: flex;
    border: 1px solid var(--border);
    border-radius: 3px;
    overflow: hidden;
  }

  .mode-btn {
    font-size: 11px;
    padding: 2px 8px;
    background: var(--bg-panel);
    color: var(--text-muted);
  }

  .mode-btn.active {
    background: var(--accent);
    color: #ffffff;
    font-weight: 600;
  }

  .error-banner {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 10px 12px;
    background: rgba(248, 81, 73, 0.12);
    border-bottom: 1px solid rgba(248, 81, 73, 0.3);
    color: #f85149;
    font-size: 12px;
  }

  .error-msg {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .content-area {
    flex: 1;
    overflow: hidden;
    position: relative;
  }

  .raw-output {
    margin: 0;
    padding: 16px;
    font-family: var(--font-mono);
    font-size: 12px;
    color: var(--text);
    height: 100%;
    overflow: auto;
    box-sizing: border-box;
    white-space: pre-wrap;
  }

  .empty-state {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    color: var(--text-dim);
    font-style: italic;
    font-size: 13px;
  }

  .table-wrap {
    height: 100%;
    overflow: auto;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
  }

  th,
  td {
    padding: 6px 12px;
    border: 1px solid var(--border);
    text-align: left;
    white-space: nowrap;
    max-width: 350px;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  th {
    position: sticky;
    top: 0;
    background: var(--bg-panel);
    font-weight: 600;
    color: var(--text-muted);
    z-index: 2;
    border-top: none;
  }

  td {
    background: var(--bg-app);
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--text);
  }

  tr:hover td {
    background: var(--bg-panel);
  }

  .row-num {
    width: 40px;
    text-align: right;
    color: var(--text-dim);
    background: var(--bg-panel-alt) !important;
    font-family: var(--font-ui);
    user-select: none;
  }
</style>
