export type FileFormat = 'csv' | 'json' | 'jsonl' | 'tsv' | 'unknown';

export interface ImportedFile {
  id: string;
  name: string;
  path: string;
  format: FileFormat;
  size: number;
  importedAt: Date;
}

export interface DataTab {
  id: string;
  file: ImportedFile;
}

export interface TablePreview {
  columns: string[];
  rows: Record<string, string>[];
  totalRows: number;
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
