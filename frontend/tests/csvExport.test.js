import { describe, it, expect } from 'vitest';
import { buildCsvContent, formatCsvCell, makeCsvFilename } from '../src/utils/csvExport.js';

describe('csvExport utility (HP-3)', () => {
  it('prefixes UTF-8 BOM and formats RFC 4180 headers and rows', () => {
    const csv = buildCsvContent(
      [
        { header: 'Tanggal', accessor: 'date' },
        { header: 'Keterangan', accessor: (r) => r.desc },
        { header: 'Nominal', accessor: 'amount' },
      ],
      [
        { date: '2026-12-10', desc: 'Wakaf "Sumur Bor", Desa Sukamaju', amount: 150000 },
        { date: '2026-12-11', desc: null, amount: 25000 },
      ]
    );

    expect(csv.startsWith('\uFEFF')).toBe(true);
    const lines = csv.slice(1).split('\r\n');
    expect(lines[0]).toBe('Tanggal,Keterangan,Nominal');
    expect(lines[1]).toBe('2026-12-10,"Wakaf ""Sumur Bor"", Desa Sukamaju",150000');
    expect(lines[2]).toBe('2026-12-11,,25000');
  });

  it('neutralizes CSV Formula Injection payloads while preserving finite numbers', () => {
    expect(formatCsvCell('=CMD|\' /C calc\'!A0')).toBe("'=CMD|' /C calc'!A0");
    expect(formatCsvCell('+SUM(A1:A2)')).toBe("'+SUM(A1:A2)");
    expect(formatCsvCell('-2+3')).toBe("'-2+3");
    expect(formatCsvCell('@HYPERLINK("http://evil")')).toBe(`"'@HYPERLINK(""http://evil"")"`);
    expect(formatCsvCell(-6.2088)).toBe('-6.2088');
  });

  it('generates clean kebab-case filenames with .csv extension', () => {
    const name = makeCsvFilename('Buku Kas — Wakaf Sumur Bor!');
    expect(name).toMatch(/^buku-kas-wakaf-sumur-bor-\d{4}-\d{2}-\d{2}\.csv$/);
  });
});
