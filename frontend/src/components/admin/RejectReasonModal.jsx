import { useEffect, useState } from 'react';
import { WarningCircle, X } from '@phosphor-icons/react';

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

  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape' && !loading) onCancel?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, loading, onCancel]);

  if (!open) return null;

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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reject-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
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

          <div className="flex flex-wrap justify-end gap-2 pt-1">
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
      </div>
    </div>
  );
}
