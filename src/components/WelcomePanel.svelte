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
</script>

<div class="welcome">
  <div class="welcome-card">
    <div class="logo">FileDB</div>
    <h1>Lightweight ETL Workbench</h1>
    <p class="subtitle">
      Import CSV, JSON, TSV, or JSONL files into browser memory and process them with your C++ WASM engine.
    </p>

    <div class="steps">
      <div class="step">
        <span class="step-num">1</span>
        <div>
          <strong>Import</strong>
          <span>Load files into memfs at <code>/data/</code></span>
        </div>
      </div>
      <div class="step">
        <span class="step-num">2</span>
        <div>
          <strong>Preview</strong>
          <span>Browse tabular data in a DBeaver-style grid</span>
        </div>
      </div>
      <div class="step">
        <span class="step-num">3</span>
        <div>
          <strong>Run</strong>
          <span>Send the virtual path to your C++ WASM core</span>
        </div>
      </div>
    </div>

    <button class="import-btn" onclick={triggerImport}>
      Import File
    </button>

    <input
      bind:this={fileInput}
      type="file"
      accept=".csv,.tsv,.json,.jsonl,.ndjson,.txt"
      multiple
      onchange={onFilesSelected}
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
    max-width: 480px;
    padding: 40px;
    text-align: center;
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
    font-weight: 500;
    margin: 0 0 8px;
    color: var(--text);
  }

  .subtitle {
    color: var(--text-muted);
    line-height: 1.5;
    margin: 0 0 32px;
  }

  .steps {
    display: flex;
    flex-direction: column;
    gap: 16px;
    text-align: left;
    margin-bottom: 32px;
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
    background: var(--bg-panel-alt);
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

  .import-btn {
    padding: 8px 24px;
    background: var(--accent);
    color: #fff;
    border-radius: 4px;
    font-weight: 500;
    transition: background 0.15s;
  }

  .import-btn:hover {
    background: var(--accent-hover);
  }
</style>
