import { useEffect } from 'react';
import { ShieldWarning, WarningCircle, X } from '@phosphor-icons/react';

const VARIANT_STYLES = {
  danger: {
    iconBg: 'bg-danger-bg text-danger',
    confirmBtn: 'bg-danger text-white hover:opacity-90',
    Icon: WarningCircle,
  },
  warning: {
    iconBg: 'bg-status-amber-bg text-status-amber-text',
    confirmBtn: 'bg-brand text-white hover:bg-brand-hover',
    Icon: ShieldWarning,
  },
  brand: {
    iconBg: 'bg-brand-soft text-brand',
    confirmBtn: 'bg-brand text-white hover:bg-brand-hover',
    Icon: ShieldWarning,
  },
};

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Ya, Lanjutkan',
  cancelLabel = 'Batal',
  variant = 'warning',
  loading = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !loading) onCancel();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, loading, onCancel]);

  if (!open) return null;

  const style = VARIANT_STYLES[variant] || VARIANT_STYLES.warning;
  const Icon = style.Icon;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      aria-describedby="confirm-modal-desc"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onCancel();
      }}
    >
      <div className="w-full max-w-md rounded-xl border border-border bg-surface p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${style.iconBg}`}
            >
              <Icon size={22} weight="fill" aria-hidden="true" />
            </span>
            <div>
              <h2 id="confirm-modal-title" className="text-base font-bold text-ink">
                {title}
              </h2>
              <p
                id="confirm-modal-desc"
                className="mt-1.5 text-sm leading-relaxed text-ink-secondary"
              >
                {description}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            aria-label="Tutup dialog konfirmasi"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-surface-subtle hover:text-ink cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-medium text-ink-secondary hover:bg-surface-subtle disabled:opacity-50 cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`inline-flex min-h-11 items-center justify-center rounded-lg px-5 text-sm font-semibold transition-all disabled:opacity-60 cursor-pointer ${style.confirmBtn}`}
          >
            {loading ? 'Memproses...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
