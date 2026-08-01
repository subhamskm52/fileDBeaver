import { importFiles, openNewQueryConsole } from '../store';

export default function WelcomePanel() {
  let fileInput;

  const triggerImport = () => fileInput?.click();

  const onFilesSelected = (event) => {
    const input = event.target;
    if (input.files?.length) {
      importFiles(input.files);
      input.value = '';
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer?.files.length) {
      importFiles(e.dataTransfer.files);
    }
  };

  return (
    <div
      class="welcome"
      onDrop={handleDrop}
      onDragOver={(e) => e.preventDefault()}
      role="region"
      aria-label="Welcome"
    >
      <div class="welcome-card">
        <div class="logo">FileDB</div>
        <h1>Browser ETL workbench</h1>
        <p class="subtitle">
          Import CSV files into the C++ WASM engine and run SQL <code>SELECT</code> queries.
        </p>

        <div class="button-row">
          <button class="import-btn" onClick={triggerImport}>Import File</button>
          <button class="console-btn" onClick={() => openNewQueryConsole('SELECT * FROM "abc"')}>
            Open SQL Console
          </button>
        </div>

        <input
          ref={fileInput}
          type="file"
          accept=".csv,.tsv,.json,.jsonl,.ndjson,.txt"
          multiple
          onChange={onFilesSelected}
          style="display: none;"
        />
      </div>
    </div>
  );
}
