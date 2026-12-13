import { useEffect, useState } from 'react';
import { WarningCircle, X } from '@phosphor-icons/react';
import { ModalShell } from '../common/ModalShell.jsx';

export function RejectReasonModal({
  open,
  title,
  description,
  placeholder = 'Tuliskan alasan penolakan dan arahan revisi minimal 10 karakter',
  confirmLabel = 'Tolak & Kirim Catatan',
  loading = false,
  error = '',
  onConfirm,
  onCancel,
}) {
  const [reason, setReason] = useState('');
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (open) {
      setReason('');
      setLocalError('');
    }
  }, [open]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (trimmed.length < 10) {
      setLocalError('Catatan penolakan minimal 10 karakter agar pengaju memahami hal yang perlu diperbaiki');
      return;
    }
    setLocalError('');
    onConfirm?.(trimmed);
  };

  return (
    <ModalShell
      open={open}
      onClose={onCancel}
      busy={loading}
      maxWidthClass="max-w-lg"
      labelledBy="reject-modal-title"
    >
      <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border px-6 py-4">
        <div className="flex items-start gap-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger-bg text-danger">
            <WarningCircle size={22} weight="fill" aria-hidden="true" />
          </span>
          <div>
            <h2 id="reject-modal-title" className="text-base font-bold text-ink">
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{description}</p>
            )}
          </div>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={onCancel}
          aria-label="Tutup modal"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div>
            <label htmlFor="reject-reason-input" className="block text-xs font-semibold text-ink">
              Alasan Penolakan / Catatan Revisi
            </label>
            <textarea
              id="reject-reason-input"
              rows={4}
              required
              minLength={10}
              maxLength={1000}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (localError) setLocalError('');
              }}
              placeholder={placeholder}
              className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
            <p className="mt-1 text-[11px] text-ink-muted tabular-nums">
              {reason.trim().length} / 1000 karakter (minimal 10 karakter)
            </p>
          </div>

          {(localError || error) && (
            <div className="rounded-lg border border-red-200 bg-danger-bg px-3.5 py-2.5 text-xs text-danger">
              {localError || error}
            </div>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-border bg-surface px-6 py-4">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="min-h-10 rounded-lg border border-border bg-surface px-4 text-xs font-semibold text-ink hover:bg-surface-subtle cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={loading}
            className="min-h-10 rounded-lg bg-danger px-4 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Memproses...' : confirmLabel}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
