import { useState } from 'react';
import { X, WarningCircle } from '@phosphor-icons/react';

const MAX_BYTES = 3 * 1024 * 1024;

export function ExpenseFormModal({ isOpen, onClose, campaign, onSubmit, submitting, error }) {
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState(null);
  const [localError, setLocalError] = useState('');

  if (!isOpen || !campaign) return null;

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    setLocalError('');
    if (!selected) {
      setFile(null);
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(selected.type)) {
      setLocalError('Format nota harus JPG, PNG, atau WEBP.');
      return;
    }
    if (selected.size > MAX_BYTES) {
      setLocalError('Ukuran foto nota maksimal 3 MB.');
      return;
    }
    setFile(selected);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalError('');
    if (!file) {
      setLocalError('Foto nota/kuitansi wajib dilampirkan.');
      return;
    }

    const fd = new FormData();
    fd.append('amount', amount);
    fd.append('description', description);
    fd.append('receipt', file);
    onSubmit(campaign.id, fd);
  };

  const displayError = localError || error;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-modal-title"
    >
      <div className="w-full max-w-lg rounded-lg border border-border bg-surface shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 id="expense-modal-title" className="text-base font-bold text-ink">
            Catat Pengeluaran Buku Kas
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form pengeluaran"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-ink-muted hover:bg-surface-subtle cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-xs text-ink-secondary">
            Program: <strong className="text-ink">{campaign.title}</strong>
          </p>

          {displayError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-red-200 bg-danger-bg px-3.5 py-2.5 text-xs text-danger"
            >
              <WarningCircle size={16} weight="fill" className="mt-0.5 shrink-0" />
              <span>{displayError}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="exp-amount" className="block text-sm font-semibold text-ink">
              Nominal Pengeluaran (Rp)
            </label>
            <input
              id="exp-amount"
              type="number"
              min={1000}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="min-h-11 w-full rounded-md border border-border px-3.5 font-mono text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="exp-desc" className="block text-sm font-semibold text-ink">
              Keterangan Belanja / Pengadaan
            </label>
            <textarea
              id="exp-desc"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contoh: Pembelian 20 sak semen dan pipa PVC 4 inch dari TB Sejahtera"
              className="w-full rounded-md border border-border px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="exp-receipt" className="block text-sm font-semibold text-ink">
              Foto Nota / Kuitansi (Wajib, JPG/PNG/WEBP ≤ 3 MB)
            </label>
            <input
              id="exp-receipt"
              type="file"
              required
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="block w-full text-sm text-ink-secondary file:mr-3 file:min-h-10 file:rounded-md file:border file:border-border file:bg-surface-subtle file:px-3.5 file:text-xs file:font-semibold file:text-ink"
            />
          </div>

          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-11 items-center justify-center rounded-md border border-border px-4 text-sm font-medium text-ink-secondary hover:bg-surface-subtle cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Pengeluaran'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
