<script lang="ts">
  import { appState } from '../lib/app-state.svelte';

  let fileInput: HTMLInputElement;

  function triggerImport() {
    fileInput?.click();
  }

  function onFilesSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) {
      appState.importFiles(input.files);
      input.value = '';
    }
  }

  function handleDrop(e: DragEvent) {
    e.preventDefault();
    if (e.dataTransfer?.files.length) {
      appState.importFiles(e.dataTransfer.files);
    }
  }

  function handleDragOver(e: DragEvent) {
    e.preventDefault();
  }
</script>

<div
  class="welcome"
  ondrop={handleDrop}
  ondragover={handleDragOver}
  role="region"
  aria-label="Welcome File Drop Area"
>
  <div class="welcome-card">
    <div class="logo">⚡ FileDB Beaver</div>
    <h1>High-Performance C++ WASM Database Workbench</h1>
    <p class="subtitle">
      Import CSV, JSON, and TSV files directly into your browser's C++ FileDB WASM engine and run high-speed SQL <code>SELECT</code> queries.
    </p>

    <div class="steps">
      <div class="step">
        <span class="step-num">1</span>
        <div>
          <strong>Import Data</strong>
          <span>Load CSV / JSON files into FileDB WASM engine memory</span>
        </div>
      </div>
      <div class="step">
        <span class="step-num">2</span>
        <div>
          <strong>Run SELECT Queries</strong>
          <span>Execute custom SQL <code>SELECT * FROM "table" WHERE ...</code></span>
        </div>
      </div>
      <div class="step">
        <span class="step-num">3</span>
        <div>
          <strong>Display Results</strong>
          <span>View, filter, and inspect execution metrics in real-time</span>
        </div>
      </div>
    </div>

    <div class="button-row">
      <button class="import-btn" onclick={triggerImport}>
        📂 Import File
      </button>
      <button class="console-btn" onclick={() => appState.openNewQueryConsole('SELECT * FROM "abc"')}>
        ⚡ Open SQL Console
      </button>
    </div>

    <input
      bind:this={fileInput}
      type="file"
      accept=".csv,.tsv,.json,.jsonl,.ndjson,.txt"
      multiple
      onchange={onFilesSelected}
      style="display: none;"
    />
  </div>
</div>

<style>
  .welcome {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    background: var(--bg-app);
  }

  .welcome-card {
    max-width: 520px;
    padding: 40px;
    text-align: center;
    background: var(--bg-panel);
    border: 1px solid var(--border);
    border-radius: 8px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
  }

  .logo {
    font-size: 28px;
    font-weight: 700;
    color: var(--accent);
    margin-bottom: 8px;
    letter-spacing: -0.02em;
  }

  h1 {
    font-size: 18px;
    font-weight: 600;
    margin: 0 0 8px;
    color: var(--text);
  }

  .subtitle {
    color: var(--text-muted);
    line-height: 1.5;
    margin: 0 0 28px;
    font-size: 13px;
  }

  .steps {
    display: flex;
    flex-direction: column;
    gap: 16px;
    text-align: left;
    margin-bottom: 32px;
    background: var(--bg-panel-alt);
    padding: 16px;
    border-radius: 6px;
    border: 1px solid var(--border);
  }

  .step {
    display: flex;
    gap: 12px;
    align-items: flex-start;
  }

  .step-num {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: var(--bg-panel);
    border: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 11px;
    font-weight: 600;
    color: var(--accent);
    flex-shrink: 0;
  }

  .step div {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .step strong {
    font-size: 13px;
    color: var(--text);
  }

  .step span {
    font-size: 12px;
    color: var(--text-dim);
  }

  .step code {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--accent);
  }

  .button-row {
    display: flex;
    gap: 12px;
    justify-content: center;
  }

  .import-btn {
    padding: 9px 20px;
    background: var(--accent);
    color: #fff;
    border-radius: 4px;
    font-weight: 600;
    font-size: 13px;
    transition: background 0.15s;
  }

  .import-btn:hover {
    background: var(--accent-hover);
  }

  .console-btn {
    padding: 9px 20px;
    background: #238636;
    color: #fff;
    border-radius: 4px;
    font-weight: 600;
    font-size: 13px;
    transition: background 0.15s;
  }

  .console-btn:hover {
    background: #2ea043;
  }
</style>
