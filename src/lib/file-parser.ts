import type { FileFormat, TablePreview } from './types';

const PREVIEW_LIMIT = 200;

function parseCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  result.push(current.trim());
  return result;
}

function parseCsv(content: string, delimiter = ','): TablePreview {
  const lines = content.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length === 0) {
    return { columns: [], rows: [], totalRows: 0 };
  }

  const columns = parseCsvLine(lines[0], delimiter);
  const dataLines = lines.slice(1);
  const rows = dataLines.slice(0, PREVIEW_LIMIT).map((line) => {
    const values = parseCsvLine(line, delimiter);
    const row: Record<string, string> = {};
    columns.forEach((col, i) => {
      row[col || `col_${i}`] = values[i] ?? '';
    });
    return row;
  });

  return { columns, rows, totalRows: dataLines.length };
}

function parseJson(content: string): TablePreview {
  const parsed = JSON.parse(content);

  if (Array.isArray(parsed)) {
    if (parsed.length === 0) {
      return { columns: [], rows: [], totalRows: 0 };
    }

    const columns = Object.keys(parsed[0] ?? {}).map(String);
    const rows = parsed.slice(0, PREVIEW_LIMIT).map((item) => {
      const row: Record<string, string> = {};
      for (const col of columns) {
        const value = (item as Record<string, unknown>)[col];
        row[col] = value == null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);
      }
      return row;
    });

    return { columns, rows, totalRows: parsed.length };
  }

  if (typeof parsed === 'object' && parsed !== null) {
    const columns = ['key', 'value'];
    const entries = Object.entries(parsed as Record<string, unknown>);
    const rows = entries.slice(0, PREVIEW_LIMIT).map(([key, value]) => ({
      key,
      value: value == null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value),
    }));
    return { columns, rows, totalRows: entries.length };
  }

  return { columns: ['value'], rows: [{ value: String(parsed) }], totalRows: 1 };
}

function parseJsonl(content: string): TablePreview {
  const lines = content.split(/\r?\n/).filter((line) => line.trim().length > 0);
  const parsed = lines.map((line) => JSON.parse(line));
  return parseJson(JSON.stringify(parsed));
}

export function parseFilePreview(content: string, format: FileFormat): TablePreview {
  switch (format) {
    case 'csv':
      return parseCsv(content);
    case 'tsv':
      return parseCsv(content, '\t');
    case 'json':
      return parseJson(content);
    case 'jsonl':
      return parseJsonl(content);
    default:
      return {
        columns: ['content'],
        rows: [{ content: content.slice(0, 5000) }],
        totalRows: 1,
      };
  }
}
