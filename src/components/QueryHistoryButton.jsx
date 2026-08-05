import { createSignal, For, Show, onCleanup } from 'solid-js';
import { appState, openQueryInNewTab, setAppState } from '../store';

function truncateSql(sql, max = 80) {
  const oneLine = sql.replace(/\s+/g, ' ').trim();
  return oneLine.length > max ? `${oneLine.slice(0, max)}…` : oneLine;
}

export default function QueryHistoryButton() {
  const [open, setOpen] = createSignal(false);

  const close = () => setOpen(false);

  const onDocClick = (e) => {
    if (!e.target.closest('.history-wrap')) close();
  };

  document.addEventListener('click', onDocClick);
  onCleanup(() => document.removeEventListener('click', onDocClick));

  const copySql = async (sql) => {
    try {
      await navigator.clipboard.writeText(sql);
      setAppState('statusMessage', 'Query copied to clipboard');
    } catch {
      setAppState('statusMessage', 'Failed to copy to clipboard');
    }
  };

  const runInNewTab = (sql) => {
    close();
    openQueryInNewTab(sql);
  };

  return (
    <div class="history-wrap">
      <button
        class="history-btn"
        title="Query history"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
      >
        History
        <Show when={appState.queryHistory.length > 0}>
          <span class="history-count">{appState.queryHistory.length}</span>
        </Show>
      </button>

      <Show when={open()}>
        <div class="history-panel">
          <div class="history-panel-header">
            <span>Query history</span>
            <span class="history-panel-meta">{appState.queryHistory.length} queries</span>
          </div>

          <Show
            when={appState.queryHistory.length > 0}
            fallback={<div class="history-empty">No queries yet — run SQL to build history</div>}
          >
            <ul class="history-list">
              <For each={appState.queryHistory}>
                {(sql) => (
                  <li class="history-item">
                    <code class="history-sql" title={sql}>{truncateSql(sql)}</code>
                    <div class="history-actions">
                      <button
                        class="history-action-btn"
                        title="Execute in new tab"
                        onClick={() => runInNewTab(sql)}
                      >
                        New tab
                      </button>
                      <button
                        class="history-action-btn"
                        title="Copy to clipboard"
                        onClick={() => copySql(sql)}
                      >
                        Copy
                      </button>
                    </div>
                  </li>
                )}
              </For>
            </ul>
          </Show>
        </div>
      </Show>
    </div>
  );
}
