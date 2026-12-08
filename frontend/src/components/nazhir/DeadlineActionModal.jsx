import { useState } from 'react';
import { X, WarningCircle } from '@phosphor-icons/react';

export function DeadlineActionModal({ isOpen, onClose, campaign, onSubmit, submitting, error }) {
  const [action, setAction] = useState('EXTEND_DEADLINE');
  const [newDeadline, setNewDeadline] = useState('');
  const [closureNote, setClosureNote] = useState('');
  const [localError, setLocalError] = useState('');

  if (!isOpen || !campaign) return null;

  const isUnderTarget = Number(campaign.collected_amount) < Number(campaign.target_amount);

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalError('');

    if (action === 'EXTEND_DEADLINE') {
      if (!newDeadline) {
        setLocalError('Pilih tanggal tenggat baru terlebih dahulu.');
        return;
      }
      onSubmit(campaign.id, {
        action: 'EXTEND_DEADLINE',
        new_deadline: new Date(`${newDeadline}T23:59:59.000Z`).toISOString(),
      });
      return;
    }

    if (isUnderTarget && closureNote.trim().length < 15) {
      setLocalError(
        'Menutup kampanye sebelum 100% wajib mengisi Catatan Penyesuaian Aset minimal 15 karakter.'
      );
      return;
    }

    onSubmit(campaign.id, {
      action: 'CLOSE_CAMPAIGN',
      closure_note: closureNote.trim(),
    });
  };

  const displayError = localError || error;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="deadline-modal-title"
    >
      <div className="w-full max-w-lg rounded-lg border border-border bg-surface shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 id="deadline-modal-title" className="text-base font-bold text-ink">
            Kelola Tenggat &amp; Penutupan Program
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog tenggat"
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

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setAction('EXTEND_DEADLINE')}
              className={`min-h-11 rounded-md border text-xs font-semibold cursor-pointer ${
                action === 'EXTEND_DEADLINE'
                  ? 'border-brand bg-brand-soft text-brand'
                  : 'border-border bg-surface text-ink-secondary'
              }`}
            >
              Perpanjang Tenggat
            </button>
            <button
              type="button"
              onClick={() => setAction('CLOSE_CAMPAIGN')}
              className={`min-h-11 rounded-md border text-xs font-semibold cursor-pointer ${
                action === 'CLOSE_CAMPAIGN'
                  ? 'border-brand bg-brand-soft text-brand'
                  : 'border-border bg-surface text-ink-secondary'
              }`}
            >
              Tutup Kampanye
            </button>
          </div>

          {action === 'EXTEND_DEADLINE' ? (
            <div className="space-y-1.5">
              <label htmlFor="new-deadline" className="block text-sm font-semibold text-ink">
                Tanggal Tenggat Baru
              </label>
              <input
                id="new-deadline"
                type="date"
                required
                value={newDeadline}
                onChange={(e) => setNewDeadline(e.target.value)}
                className="min-h-11 w-full rounded-md border border-border px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>
          ) : (
            <div className="space-y-1.5">
              <label htmlFor="closure-note" className="block text-sm font-semibold text-ink">
                Catatan Penyesuaian Aset / Pengalihan Wakaf {isUnderTarget ? '(Wajib)' : '(Opsional)'}
              </label>
              <textarea
                id="closure-note"
                rows={4}
                required={isUnderTarget}
                value={closureNote}
                onChange={(e) => setClosureNote(e.target.value)}
                placeholder="Jelaskan penyesuaian spesifikasi aset sesuai dana terkumpul atau pengalihan ke aset sejenis sesuai kaidah wakaf. Catatan ini tampil terbuka di Timeline Audit."
                className="w-full rounded-md border border-border px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>
          )}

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
              {submitting ? 'Memproses...' : 'Simpan Keputusan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
