import { For, Show } from 'solid-js';
import { appState, closeTab, openNewQueryConsole, setAppState } from '../store';

export default function TabBar() {
  return (
    <div class="tab-bar">
      <Show when={appState.tabs.length > 0} fallback={<span class="no-tabs">No tabs open</span>}>
        <For each={appState.tabs}>
          {(tab) => (
            <button
              class="tab"
              classList={{ active: appState.activeTabId === tab.id }}
              onClick={() => setAppState('activeTabId', tab.id)}
            >
              <span class="tab-icon">
                {tab.type === 'query' ? '⚡' : tab.file?.format === 'json' ? '{ }' : '📊'}
              </span>
              <span class="tab-name">{tab.title}</span>
              <span
                class="tab-close"
                role="button"
                tabIndex={0}
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(tab.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.stopPropagation();
                    closeTab(tab.id);
                  }
                }}
              >
                ×
              </span>
            </button>
          )}
        </For>
      </Show>

      <button class="add-tab-btn" title="New SQL Console" onClick={() => openNewQueryConsole()}>
        + SQL
      </button>
    </div>
  );
}
