import { useState } from 'react';
import { X, WarningCircle } from '@phosphor-icons/react';
import { ModalShell } from '../common/ModalShell.jsx';

const MAX_BYTES = 3 * 1024 * 1024;

export function MilestoneFormModal({ isOpen, onClose, campaign, onSubmit, submitting, error }) {
  const [phase, setPhase] = useState('PENGADAAN');
  const [title, setTitle] = useState('');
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
      setLocalError('Format foto lapangan harus JPG, PNG, atau WEBP');
      return;
    }
    if (selected.size > MAX_BYTES) {
      setLocalError('Ukuran foto lapangan maksimal 3 MB');
      return;
    }
    setFile(selected);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalError('');

    const fd = new FormData();
    fd.append('phase', phase);
    fd.append('title', title);
    fd.append('description', description);
    if (file) fd.append('photo', file);
    onSubmit(campaign.id, fd);
  };

  const displayError = localError || error;

  return (
    <ModalShell
      open={isOpen}
      onClose={onClose}
      busy={submitting}
      maxWidthClass="max-w-lg"
      labelledBy="milestone-modal-title"
    >
      <div className="flex shrink-0 items-center justify-between border-b border-border px-6 py-4">
        <h2 id="milestone-modal-title" className="text-base font-bold text-ink">
          Bagikan Perkembangan Aset
        </h2>
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          aria-label="Tutup formulir perkembangan aset"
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
            <label htmlFor="ms-phase" className="block text-sm font-semibold text-ink">
              Tahap Perkembangan Aset
            </label>
            <select
              id="ms-phase"
              value={phase}
              onChange={(e) => setPhase(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            >
              <option value="PENGADAAN">Tahap Pengadaan / Pembangunan</option>
              <option value="AKTIF">Aset Beroperasi</option>
              <option value="PEMELIHARAAN">Perawatan &amp; Pemanfaatan Berkala</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ms-title" className="block text-sm font-semibold text-ink">
              Judul Laporan Progres
            </label>
            <input
              id="ms-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Pengeboran Mencapai Kedalaman 45 Meter"
              className="min-h-11 w-full rounded-xl border border-border px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ms-desc" className="block text-sm font-semibold text-ink">
              Detail Kondisi Lapangan
            </label>
            <textarea
              id="ms-desc"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ceritakan kondisi fisik aset di lapangan dan manfaat yang mulai dirasakan warga"
              className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ms-photo" className="block text-sm font-semibold text-ink">
              Foto Dokumentasi Lapangan (Opsional — JPG, PNG, WEBP, maks. 3 MB)
            </label>
            <input
              id="ms-photo"
              type="file"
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
            {submitting ? 'Menerbitkan...' : 'Terbitkan Laporan'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
