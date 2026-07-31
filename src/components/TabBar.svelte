<script lang="ts">
  import { appState } from '../lib/app-state.svelte';
</script>

<div class="tab-bar">
  {#if appState.tabs.length === 0}
    <span class="no-tabs">No queries or tables open</span>
  {:else}
    {#each appState.tabs as tab (tab.id)}
      <button
        class="tab"
        class:active={appState.activeTabId === tab.id}
        onclick={() => (appState.activeTabId = tab.id)}
      >
        <span class="tab-icon">
          {tab.type === 'query' ? '⚡' : tab.file?.format === 'json' ? '{ }' : '📊'}
        </span>
        <span class="tab-name">{tab.title}</span>
        <span
          class="tab-close"
          role="button"
          tabindex="0"
          onclick={(e) => {
            e.stopPropagation();
            appState.closeTab(tab.id);
          }}
          onkeydown={(e) => {
            if (e.key === 'Enter') {
              e.stopPropagation();
              appState.closeTab(tab.id);
            }
          }}
        >×</span>
      </button>
    {/each}
  {/if}

  <button
    class="add-tab-btn"
    title="Open new SQL Console"
    onclick={() => appState.openNewQueryConsole()}
  >
    + SQL
  </button>
</div>

<style>
  .tab-bar {
    display: flex;
    align-items: flex-end;
    height: var(--tab-height);
    background: var(--bg-panel-alt);
    border-bottom: 1px solid var(--border);
    overflow-x: auto;
    flex-shrink: 0;
  }

  .no-tabs {
    padding: 0 12px;
    line-height: var(--tab-height);
    color: var(--text-dim);
    font-style: italic;
    font-size: 12px;
  }

  .tab {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: calc(var(--tab-height) - 1px);
    padding: 0 8px 0 12px;
    background: var(--bg-tab);
    border-right: 1px solid var(--border);
    color: var(--text-muted);
    max-width: 200px;
    flex-shrink: 0;
  }

  .tab:hover {
    background: var(--bg-hover);
    color: var(--text);
  }

  .tab.active {
    background: var(--bg-tab-active);
    color: var(--text);
    border-bottom: 1px solid var(--bg-tab-active);
    margin-bottom: -1px;
  }

  .tab-icon {
    font-size: 11px;
    font-family: var(--font-mono);
  }

  .tab-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 12px;
  }

  .tab-close {
    width: 18px;
    height: 18px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 3px;
    font-size: 14px;
    line-height: 1;
    color: var(--text-dim);
  }

  .tab-close:hover {
    background: var(--bg-active);
    color: var(--text);
  }

  .add-tab-btn {
    height: var(--tab-height);
    padding: 0 10px;
    font-size: 11px;
    font-weight: 600;
    color: var(--accent);
    opacity: 0.8;
  }

  .add-tab-btn:hover {
    opacity: 1;
    background: var(--bg-hover);
  }
</style>
