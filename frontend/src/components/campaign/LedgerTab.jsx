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
      <div className="grid grid-cols-1 gap-4 rounded-2xl bg-surface p-5 ring-1 ring-border/60 shadow-[var(--shadow-soft)] sm:grid-cols-3 sm:divide-x sm:divide-border/70">
        <div>
          <p className="text-xs text-ink-muted">Total Dana Masuk</p>
          <p className="mt-1 font-display text-lg font-bold text-status-success-text tabular-nums">
            {formatRupiah(summary.total_masuk)}
          </p>
        </div>
        <div className="pt-3 sm:pt-0 sm:pl-5">
          <p className="text-xs text-ink-muted">Total Dana Keluar (Belanja Aset)</p>
          <p className="mt-1 font-display text-lg font-bold text-danger tabular-nums">
            {formatRupiah(summary.total_keluar)}
          </p>
        </div>
        <div className="pt-3 sm:pt-0 sm:pl-5">
          <p className="text-xs text-ink-muted">Saldo Kas Program</p>
          <p className="mt-1 font-display text-lg font-bold text-brand tabular-nums">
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
            {FILTERS.map((f) => {
              const activeClass =
                f.key === 'MASUK'
                  ? 'bg-status-success-text text-white shadow-xs'
                  : f.key === 'KELUAR'
                    ? 'bg-danger text-white shadow-xs'
                    : 'bg-brand text-white shadow-xs';
              return (
                <button
                  key={f.key}
                  type="button"
                  role="tab"
                  aria-selected={filter === f.key}
                  onClick={() => setFilter(f.key)}
                  className={`min-h-9 rounded-full px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                    filter === f.key
                      ? activeClass
                      : 'bg-surface text-ink-secondary ring-1 ring-border/70 hover:text-ink'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredEntries.length === 0}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 text-xs font-semibold text-ink hover:border-brand-border hover:bg-brand-soft/40 disabled:opacity-40 cursor-pointer"
          >
            <DownloadSimple size={15} className="text-brand" aria-hidden="true" />
            Unduh Laporan (CSV)
          </button>
        </div>
      </div>

      {filteredEntries.length === 0 ? (
        <div className="rounded-2xl bg-surface-subtle p-8 text-center">
          <Receipt size={28} className="mx-auto text-ink-muted" aria-hidden="true" />
          <p className="mt-2 text-sm font-semibold text-ink">Belum ada transaksi pada kategori ini</p>
        </div>
      ) : (
        <ul className="divide-y divide-border/60 rounded-2xl bg-surface ring-1 ring-border/60 shadow-[var(--shadow-soft)]">
          {filteredEntries.map((entry) => {
            const isMasuk = entry.type === 'MASUK';
            return (
              <li
                key={entry.id}
                className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ${
                      isMasuk
                        ? 'bg-status-success-bg text-status-success-text ring-status-success-border'
                        : 'bg-danger-bg text-danger ring-danger-border'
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
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${
                          isMasuk
                            ? 'bg-status-success-bg text-status-success-text ring-status-success-border'
                            : 'bg-danger-bg text-danger ring-danger-border'
                        }`}
                      >
                        {isMasuk ? 'Dana Masuk' : 'Dana Keluar'}
                      </span>
                      <span className="text-xs text-ink-muted">
                        {formatDateID(entry.created_at)}
                      </span>
                    </div>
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
                  className={`font-display text-sm font-bold tabular-nums sm:text-right ${
                    isMasuk ? 'text-status-success-text' : 'text-danger'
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
          <div className="w-full max-w-2xl rounded-2xl bg-surface p-5 shadow-xl ring-1 ring-border/60">
            <div className="flex items-center justify-between border-b border-border/70 pb-3">
              <p className="text-sm font-bold text-ink">Bukti Belanja Pengadaan</p>
              <button
                type="button"
                onClick={() => setPreviewUrl(null)}
                aria-label="Tutup pratinjau bukti belanja"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink-muted hover:bg-surface-subtle cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <img
              src={previewUrl}
              alt="Foto nota pengeluaran aset wakaf"
              className="mt-4 max-h-[70vh] w-full rounded-xl object-contain bg-surface-subtle"
            />
          </div>
        </div>
      )}
    </div>
  );
}
