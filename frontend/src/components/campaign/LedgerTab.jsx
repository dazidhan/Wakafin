import { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, DownloadSimple, Receipt, X } from '@phosphor-icons/react';
import { formatDateID, formatRupiah } from '../../utils/formatters.js';
import { downloadCsv, makeCsvFilename } from '../../utils/csvExport.js';
import { getSafeExternalUrl } from '../../utils/safeUrl.js';

const FILTERS = [
  { key: 'ALL', label: 'Semua' },
  { key: 'MASUK', label: 'Dana Masuk' },
  { key: 'KELUAR', label: 'Dana Keluar' },
];

export function LedgerTab({ ledger, campaignTitle = 'program-wakaf' }) {
  const [filter, setFilter] = useState('ALL');
  const [previewUrl, setPreviewUrl] = useState(null);

  const filteredEntries = useMemo(() => {
    const entries = ledger?.entries || [];
    if (filter === 'ALL') return entries;
    return entries.filter((e) => e.type === filter);
  }, [ledger, filter]);

  const summary = ledger?.summary || { total_masuk: 0, total_keluar: 0, saldo_tersisa: 0 };

  const handleExportCsv = () => {
    if (filteredEntries.length === 0) return;
    downloadCsv({
      filename: makeCsvFilename(`buku-kas-${campaignTitle}`),
      columns: [
        { header: 'Tanggal', accessor: (e) => formatDateID(e.created_at) },
        { header: 'Tipe', accessor: (e) => (e.type === 'MASUK' ? 'Dana Masuk' : 'Dana Keluar') },
        { header: 'Keterangan', accessor: 'description' },
        { header: 'Nominal (Rp)', accessor: (e) => Number(e.amount || 0) },
        { header: 'Bukti Nota', accessor: (e) => e.receipt_url || '-' },
      ],
      rows: filteredEntries,
    });
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-md border border-border bg-surface-subtle p-4">
          <p className="text-xs text-ink-muted">Total Dana Masuk</p>
          <p className="mt-1 font-mono text-base font-bold text-brand tabular-nums">
            {formatRupiah(summary.total_masuk)}
          </p>
        </div>
        <div className="rounded-md border border-border bg-surface-subtle p-4">
          <p className="text-xs text-ink-muted">Total Belanja Aset</p>
          <p className="mt-1 font-mono text-base font-bold text-ink tabular-nums">
            {formatRupiah(summary.total_keluar)}
          </p>
        </div>
        <div className="rounded-md border border-border bg-surface-subtle p-4">
          <p className="text-xs text-ink-muted">Saldo Kas Program</p>
          <p className="mt-1 font-mono text-base font-bold text-ink tabular-nums">
            {formatRupiah(summary.saldo_tersisa)}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink-secondary">
          Setiap wakaf masuk tercatat otomatis setelah pembayaran berhasil. Setiap belanja
          pengadaan wajib disertai bukti nota resmi
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1.5" role="tablist" aria-label="Filter Buku Kas">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                role="tab"
                aria-selected={filter === f.key}
                onClick={() => setFilter(f.key)}
                className={`min-h-9 rounded-md px-3 text-xs font-semibold transition-colors cursor-pointer ${
                  filter === f.key
                    ? 'bg-brand text-white'
                    : 'border border-border bg-surface text-ink-secondary hover:text-ink'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredEntries.length === 0}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-semibold text-ink hover:border-brand-border hover:bg-brand-soft/40 disabled:opacity-40 cursor-pointer"
          >
            <DownloadSimple size={15} className="text-brand" aria-hidden="true" />
            Unduh Laporan (CSV)
          </button>
        </div>
      </div>

      {filteredEntries.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-surface-subtle p-8 text-center">
          <Receipt size={28} className="mx-auto text-ink-muted" aria-hidden="true" />
          <p className="mt-2 text-sm font-semibold text-ink">Belum ada transaksi pada kategori ini</p>
        </div>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
          {filteredEntries.map((entry) => {
            const isMasuk = entry.type === 'MASUK';
            return (
              <li
                key={entry.id}
                className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${
                      isMasuk
                        ? 'bg-brand-soft text-brand'
                        : 'bg-status-amber-bg text-status-amber-text'
                    }`}
                  >
                    {isMasuk ? (
                      <ArrowDownLeft size={16} weight="bold" aria-hidden="true" />
                    ) : (
                      <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
                    )}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">{entry.description}</p>
                    <p className="mt-0.5 text-xs text-ink-muted">{formatDateID(entry.created_at)}</p>
                    {(() => {
                      const safeReceiptUrl = getSafeExternalUrl(entry.receipt_url);
                      return safeReceiptUrl ? (
                        <button
                          type="button"
                          onClick={() => setPreviewUrl(safeReceiptUrl)}
                          className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline cursor-pointer"
                        >
                          <Receipt size={14} aria-hidden="true" />
                          Lihat Bukti Belanja
                        </button>
                      ) : null;
                    })()}
                  </div>
                </div>

                <span
                  className={`font-mono text-sm font-bold tabular-nums sm:text-right ${
                    isMasuk ? 'text-brand' : 'text-status-amber-text'
                  }`}
                >
                  {isMasuk ? '+' : '-'} {formatRupiah(entry.amount)}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {previewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau Bukti Belanja"
        >
          <div className="w-full max-w-2xl rounded-lg border border-border bg-surface p-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <p className="text-sm font-bold text-ink">Bukti Belanja Pengadaan</p>
              <button
                type="button"
                onClick={() => setPreviewUrl(null)}
                aria-label="Tutup pratinjau bukti belanja"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md text-ink-muted hover:bg-surface-subtle cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <img
              src={previewUrl}
              alt="Foto nota pengeluaran aset wakaf"
              className="mt-4 max-h-[70vh] w-full rounded-md object-contain bg-surface-subtle"
            />
          </div>
        </div>
      )}
    </div>
  );
}
