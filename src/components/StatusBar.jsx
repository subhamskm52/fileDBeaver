import { Show } from 'solid-js';
import { appState, activeTab } from '../store';

export default function StatusBar() {
  return (
    <footer class="status-bar">
      <span class="status-item">{appState.statusMessage}</span>
      <span class="spacer" />
      <Show when={activeTab()?.tableName}>
        <span class="status-item mono">Table: {activeTab().tableName}</span>
      </Show>
      <span class="status-item">Tables: {appState.dbTables.length}</span>
      <span class="status-item">Files: {appState.files.length}</span>
      <span
        class="status-item"
        classList={{
          ok: appState.wasmStatus.loaded && !appState.wasmStatus.error,
          warn: !!appState.wasmStatus.error,
        }}
      >
        WASM:{' '}
        {appState.wasmStatus.loading
          ? 'loading...'
          : appState.wasmStatus.error
            ? 'error'
            : appState.wasmStatus.loaded
              ? 'ready'
              : 'idle'}
      </span>
    </footer>
  );
}
