import { useState } from 'react';
import { X, WarningCircle } from '@phosphor-icons/react';
import { ModalShell } from '../common/ModalShell.jsx';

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
        setLocalError('Pilih tanggal tenggat baru terlebih dahulu');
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
        'Jika dana belum mencapai 100%, Anda wajib mengisi Catatan Penyesuaian Aset minimal 15 karakter'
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
    <ModalShell
      open={isOpen}
      onClose={onClose}
      busy={submitting}
      maxWidthClass="max-w-lg"
      labelledBy="deadline-modal-title"
    >
      <div className="flex shrink-0 items-center justify-between border-b border-border px-6 py-4">
        <h2 id="deadline-modal-title" className="text-base font-bold text-ink">
          Kelola Tenggat &amp; Penutupan Program
        </h2>
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          aria-label="Tutup dialog tenggat"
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

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setAction('EXTEND_DEADLINE')}
              className={`min-h-11 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                action === 'EXTEND_DEADLINE'
                  ? 'border-brand bg-brand-soft text-brand'
                  : 'border-border bg-surface text-ink-secondary hover:bg-surface-subtle'
              }`}
            >
              Perpanjang Tenggat
            </button>
            <button
              type="button"
              onClick={() => setAction('CLOSE_CAMPAIGN')}
              className={`min-h-11 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                action === 'CLOSE_CAMPAIGN'
                  ? 'border-brand bg-brand-soft text-brand'
                  : 'border-border bg-surface text-ink-secondary hover:bg-surface-subtle'
              }`}
            >
              Tutup Program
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
                className="min-h-11 w-full rounded-xl border border-border px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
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
                placeholder="Jelaskan penyesuaian pengadaan aset sesuai dana terkumpul atau pengalihan ke program sejenis. Catatan ini akan tampil terbuka di halaman program"
                className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>
          )}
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
            {submitting ? 'Memproses...' : 'Simpan Keputusan'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
