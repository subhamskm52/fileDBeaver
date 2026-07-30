<script lang="ts">
  import type { TablePreview } from '../lib/types';

  interface Props {
    preview: TablePreview;
    filePath: string;
    format: string;
  }

  let { preview, filePath, format }: Props = $props();
</script>

<div class="preview">
  <div class="preview-header">
    <div class="meta">
      <span class="path">{filePath}</span>
      <span class="badge">{format.toUpperCase()}</span>
    </div>
    <span class="row-count">
      Showing {preview.rows.length} of {preview.totalRows} rows
    </span>
  </div>

  {#if preview.columns.length === 0}
    <div class="empty">No data to display</div>
  {:else}
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th class="row-num">#</th>
            {#each preview.columns as col (col)}
              <th>{col}</th>
            {/each}
          </tr>
        </thead>
        <tbody>
          {#each preview.rows as row, i (i)}
            <tr>
              <td class="row-num">{i + 1}</td>
              {#each preview.columns as col (col)}
                <td title={row[col]}>{row[col]}</td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</div>

<style>
  .preview {
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
  }

  .preview-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 6px 12px;
    background: var(--bg-panel-alt);
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
  }

  .meta {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .path {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--accent);
  }

  .badge {
    font-size: 10px;
    padding: 1px 6px;
    border-radius: 3px;
    background: var(--bg-input);
    color: var(--text-muted);
    border: 1px solid var(--border);
  }

  .row-count {
    font-size: 11px;
    color: var(--text-dim);
  }

  .empty {
    padding: 48px;
    text-align: center;
    color: var(--text-dim);
  }

  .table-wrap {
    flex: 1;
    overflow: auto;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
  }

  th,
  td {
    padding: 4px 10px;
    border: 1px solid var(--border);
    text-align: left;
    white-space: nowrap;
    max-width: 300px;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  th {
    position: sticky;
    top: 0;
    background: var(--bg-panel);
    font-weight: 600;
    color: var(--text-muted);
    z-index: 1;
  }

  td {
    background: var(--bg-app);
    font-family: var(--font-mono);
    font-size: 11px;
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
  }
</style>
