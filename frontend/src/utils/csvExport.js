const FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/;

/**
 * Escapes a single CSV cell per RFC 4180 and neutralizes CSV Formula Injection
 * on string values beginning with =, +, -, @, tab, or CR.
 */
export function formatCsvCell(value) {
  if (value === null || value === undefined) return '';

  let text;
  if (typeof value === 'number' && Number.isFinite(value)) {
    text = String(value);
  } else {
    text = String(value);
    if (FORMULA_PREFIX_REGEX.test(text)) {
      text = `'${text}`;
    }
  }

  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/**
 * Builds an Excel-Indonesia-friendly CSV string prefixed with UTF-8 BOM.
 * @param {Array<{ header: string, accessor: string | ((row: any) => any) }>} columns
 * @param {Array<any>} rows
 */
export function buildCsvContent(columns, rows) {
  const headerLine = columns.map((col) => formatCsvCell(col.header)).join(',');
  const dataLines = rows.map((row) =>
    columns
      .map((col) => {
        const raw = typeof col.accessor === 'function' ? col.accessor(row) : row?.[col.accessor];
        return formatCsvCell(raw);
      })
      .join(',')
  );

  return `\uFEFF${[headerLine, ...dataLines].join('\r\n')}`;
}

export function makeCsvFilename(prefix) {
  const slug = String(prefix || 'laporan-wakafin')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  const datePart = new Date().toISOString().slice(0, 10);
  return `${slug || 'laporan-wakafin'}-${datePart}.csv`;
}

export function downloadCsv({ filename, columns, rows }) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const csv = buildCsvContent(columns, rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
