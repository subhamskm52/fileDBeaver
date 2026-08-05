import { importFiles } from '../store';

export default function Toolbar() {
  let fileInput;

  const triggerImport = () => fileInput?.click();

  const onFilesSelected = (event) => {
    const input = event.target;
    if (input.files?.length) {
      importFiles(input.files);
      input.value = '';
    }
  };

  return (
    <header class="toolbar">
      <div class="logo-group">
        <span class="logo-text">FileDB</span>
        <span class="version-tag">WASM</span>
      </div>

      <div class="actions">
        <button class="action-btn primary" onClick={triggerImport} title="Import CSV, TSV, JSON into FileDB WASM">
          Import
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
    </header>
  );
}
