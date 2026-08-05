import { createSignal, For, Show } from 'solid-js';
import { appState, executeActiveTabQuery, setAppState } from '../store';
import QueryHistoryButton from './QueryHistoryButton';

export default function DataPreview(props) {
  const [filterText, setFilterText] = createSignal('');
  const [viewMode, setViewMode] = createSignal('grid');

  const tabIdx = () => appState.tabs.findIndex((t) => t.id === props.tab.id);

  const runCurrentQuery = () => {
    executeActiveTabQuery(props.tab.sqlQuery);
  };

  const applyPresetQuery = (presetSql) => {
    const idx = tabIdx();
    if (idx !== -1) setAppState('tabs', idx, 'sqlQuery', presetSql);
    executeActiveTabQuery(presetSql);
  };

  const handleKeydown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      runCurrentQuery();
    }
  };

  const filteredRows = () => {
    const result = props.tab.result?.preview;
    if (!result?.rows) return [];
    const term = filterText().trim().toLowerCase();
    if (!term) return result.rows;
    return result.rows.filter((row) =>
      Object.values(row).some((val) => String(val).toLowerCase().includes(term))
    );
  };

  return (
    <div class="data-view">
      <div class="sql-console">
        <div class="console-header">
          <span class="console-title">SQL</span>

          <div class="preset-group">
            <Show when={props.tab.tableName}>
              {(tableName) => (
                <>
                  <button class="preset-btn" onClick={() => applyPresetQuery(`SELECT * FROM "${tableName()}"`)}>
                    SELECT *
                  </button>
                  <button
                    class="preset-btn"
                    onClick={() => applyPresetQuery(`SELECT count(*) FROM "${tableName()}"`)}
                  >
                    COUNT
                  </button>
                  <button
                    class="preset-btn"
                    onClick={() => applyPresetQuery(`SELECT * FROM "${tableName()}" LIMIT 5`)}
                  >
                    LIMIT 5
                  </button>
                </>
              )}
            </Show>
          </div>

          <QueryHistoryButton />

          <button class="run-btn" onClick={runCurrentQuery} title="Execute (Ctrl+Enter)">
            Execute <kbd>Ctrl+Enter</kbd>
          </button>
        </div>

        <div class="editor-wrap">
          <textarea
            class="sql-editor"
            value={props.tab.sqlQuery}
            onInput={(e) => {
              const idx = tabIdx();
              if (idx !== -1) setAppState('tabs', idx, 'sqlQuery', e.currentTarget.value);
            }}
            onKeyDown={handleKeydown}
            placeholder="SELECT * FROM &quot;table_name&quot;"
            rows={2}
          />
        </div>
      </div>

      <div class="results-header">
        <div class="meta-left">
          <span class="badge wasm-badge">FileDB WASM</span>
          <Show when={props.tab.result?.executionTimeMs !== undefined}>
            <span class="time-stat">⚡ {props.tab.result.executionTimeMs} ms</span>
          </Show>
          <Show when={props.tab.result?.preview}>
            <span class="row-stat">
              {filteredRows().length} of {props.tab.result.preview.totalRows} rows
            </span>
          </Show>
        </div>

        <div class="controls-right">
          <input
            type="text"
            class="search-input"
            placeholder="Filter rows..."
            value={filterText()}
            onInput={(e) => setFilterText(e.currentTarget.value)}
          />
          <div class="mode-toggle">
            <button
              class="mode-btn"
              classList={{ active: viewMode() === 'grid' }}
              onClick={() => setViewMode('grid')}
            >
              Grid
            </button>
            <button
              class="mode-btn"
              classList={{ active: viewMode() === 'raw' }}
              onClick={() => setViewMode('raw')}
            >
              Raw
            </button>
          </div>
        </div>
      </div>

      <Show when={props.tab.result?.error}>
        <div class="error-banner">
          <strong>Error:</strong> {props.tab.result.error}
        </div>
      </Show>

      <div class="content-area">
        <Show
          when={viewMode() === 'raw'}
          fallback={
            <Show
              when={props.tab.result?.preview && props.tab.result.preview.columns.length > 0}
              fallback={<div class="empty-state">Run a SELECT query above</div>}
            >
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th class="row-num">#</th>
                      <For each={props.tab.result.preview.columns}>{(col) => <th>{col}</th>}</For>
                    </tr>
                  </thead>
                  <tbody>
                    <For each={filteredRows()}>
                      {(row, i) => (
                        <tr>
                          <td class="row-num">{i() + 1}</td>
                          <For each={props.tab.result.preview.columns}>
                            {(col) => <td title={row[col] ?? ''}>{row[col] ?? ''}</td>}
                          </For>
                        </tr>
                      )}
                    </For>
                  </tbody>
                </table>
              </div>
            </Show>
          }
        >
          <pre class="raw-output">{props.tab.result?.rawOutput || 'No output'}</pre>
        </Show>
      </div>
    </div>
  );
}
