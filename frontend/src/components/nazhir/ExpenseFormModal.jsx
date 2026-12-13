import { useState } from 'react';
import { X, WarningCircle } from '@phosphor-icons/react';
import { ModalShell } from '../common/ModalShell.jsx';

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
      setLocalError('Format nota harus JPG, PNG, atau WEBP');
      return;
    }
    if (selected.size > MAX_BYTES) {
      setLocalError('Ukuran foto nota maksimal 3 MB');
      return;
    }
    setFile(selected);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalError('');
    if (!file) {
      setLocalError('Foto nota/kuitansi wajib dilampirkan');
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
    <ModalShell
      open={isOpen}
      onClose={onClose}
      busy={submitting}
      maxWidthClass="max-w-lg"
      labelledBy="expense-modal-title"
    >
      <div className="flex shrink-0 items-center justify-between border-b border-border px-6 py-4">
        <h2 id="expense-modal-title" className="text-base font-bold text-ink">
          Catat Pengeluaran Buku Kas
        </h2>
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          aria-label="Tutup formulir pengeluaran"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-ink-muted hover:bg-surface-subtle cursor-pointer"
        >
          <X size={20} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <p className="text-xs text-ink-secondary">
            Program: <strong className="text-ink">{campaign.title}</strong>
          </p>

          {displayError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-danger-border bg-danger-bg px-3.5 py-2.5 text-xs text-danger"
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
              className="min-h-11 w-full rounded-xl border border-border px-3.5 text-sm text-ink tabular-nums focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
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
              placeholder="Contoh: Pembelian 20 sak semen dan pipa PVC 4 inci dari TB Sejahtera"
              className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="exp-receipt" className="block text-sm font-semibold text-ink">
              Foto Nota / Kuitansi (Wajib — JPG, PNG, WEBP, maks. 3 MB)
            </label>
            <input
              id="exp-receipt"
              type="file"
              required
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="block w-full text-sm text-ink-secondary file:mr-3 file:min-h-10 file:rounded-xl file:border file:border-border file:bg-surface-subtle file:px-3.5 file:text-xs file:font-semibold file:text-ink hover:file:bg-surface-muted"
            />
          </div>
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-2.5 border-t border-border bg-surface px-6 py-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border px-4 text-sm font-medium text-ink-secondary hover:bg-surface-subtle cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Menyimpan...' : 'Simpan Pengeluaran'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
