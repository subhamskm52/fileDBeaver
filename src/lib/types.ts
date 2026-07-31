export type FileFormat = 'csv' | 'json' | 'jsonl' | 'tsv' | 'unknown';

export interface ImportedFile {
  id: string;
  name: string;
  path: string;
  tableName?: string;
  format: FileFormat;
  size: number;
  importedAt: Date;
}

export interface TablePreview {
  columns: string[];
  rows: Record<string, string>[];
  totalRows: number;
}

export interface QueryResult {
  preview: TablePreview;
  executionTimeMs: number;
  query: string;
  error?: string;
  rawOutput?: string;
}

export interface DbTableInfo {
  name: string;
  rowCount: number;
  columns: string[];
}

export interface DataTab {
  id: string;
  title: string;
  type: 'file' | 'query';
  file?: ImportedFile;
  tableName?: string;
  sqlQuery: string;
  result?: QueryResult;
}

export interface WasmEngineStatus {
  loaded: boolean;
  loading: boolean;
  error: string | null;
}

export interface ProcessResult {
  success: boolean;
  message: string;
  outputPath?: string;
}
