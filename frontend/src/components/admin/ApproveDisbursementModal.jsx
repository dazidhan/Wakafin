import { useEffect, useState } from 'react';
import { Bank, CheckCircle, UploadSimple, WarningCircle, X } from '@phosphor-icons/react';
import { ModalShell } from '../common/ModalShell.jsx';
import { formatRupiah } from '../../utils/formatters.js';

const MAX_DOC_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);

export function ApproveDisbursementModal({
  open,
  disbursement,
  loading,
  error,
  onConfirm,
  onCancel,
}) {
  const [proofFile, setProofFile] = useState(null);
  const [reviewNote, setReviewNote] = useState('');
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (open) {
      setProofFile(null);
      setReviewNote('');
      setLocalError('');
    }
  }, [open, disbursement?.id]);

  if (!open || !disbursement) return null;

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    setLocalError('');
    if (!selected) {
      setProofFile(null);
      return;
    }
    if (!ALLOWED_MIMES.has(selected.type)) {
      setLocalError('Bukti transfer harus berformat JPG, PNG, WEBP, atau PDF');
      return;
    }
    if (selected.size > MAX_DOC_BYTES) {
      setLocalError('Ukuran berkas bukti transfer maksimal 5 MB');
      return;
    }
    setProofFile(selected);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalError('');
    if (!proofFile) {
      setLocalError('Unggah bukti transfer resmi terlebih dahulu sebelum mencairkan dana');
      return;
    }
    const fd = new FormData();
    fd.append('decision', 'DISBURSE');
    fd.append('transfer_proof', proofFile);
    if (reviewNote.trim()) {
      fd.append('review_note', reviewNote.trim());
    }
    onConfirm(disbursement.id, fd);
  };

  const displayError = localError || error;

  return (
    <ModalShell
      open={open}
      onClose={onCancel}
      busy={loading}
      maxWidthClass="max-w-lg"
      labelledBy="approve-disb-title"
    >
      <div className="flex shrink-0 items-center justify-between border-b border-border px-6 py-4">
        <div className="flex items-center gap-2">
          <Bank size={20} weight="bold" className="text-brand" aria-hidden="true" />
          <h2 id="approve-disb-title" className="text-base font-bold text-ink">
            Setujui &amp; Cairkan Dana
          </h2>
        </div>
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          aria-label="Tutup dialog persetujuan pencairan"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-ink-muted hover:bg-surface-subtle cursor-pointer"
        >
          <X size={20} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div className="rounded-xl bg-surface-subtle p-4 space-y-2.5 text-xs">
            <p className="text-sm font-bold text-ink">
              {disbursement.campaign?.title || 'Program Wakaf'}
            </p>
            <div className="flex items-baseline justify-between gap-2 border-t border-border/70 pt-2.5">
              <span className="text-ink-muted">Nominal Dicairkan</span>
              <span className="font-display text-base font-bold text-brand tabular-nums">
                {formatRupiah(disbursement.amount)}
              </span>
            </div>
            <div className="space-y-0.5 border-t border-border/70 pt-2.5 text-ink-secondary">
              <p>
                <strong>Bank Tujuan:</strong> {disbursement.bank_name}
              </p>
              <p>
                <strong>No. Rekening:</strong>{' '}
                <span className="font-mono font-semibold text-ink">
                  {disbursement.bank_account_number}
                </span>
              </p>
              <p>
                <strong>Atas Nama:</strong> {disbursement.bank_account_holder}
              </p>
              <p className="pt-1 text-ink-muted">
                <strong>Rencana Penggunaan:</strong> {disbursement.purpose}
              </p>
            </div>
          </div>

          {displayError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-danger-border bg-danger-bg px-3.5 py-2.5 text-xs text-danger"
            >
              <WarningCircle size={16} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{displayError}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="transfer-proof-file" className="block text-xs font-semibold text-ink">
              Bukti Transfer Resmi (Wajib)
            </label>
            <div className="rounded-xl border border-dashed border-brand-border bg-surface-subtle p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2 text-xs text-ink-secondary min-w-0">
                  <UploadSimple size={18} className="shrink-0 text-brand" aria-hidden="true" />
                  <span className="truncate">
                    {proofFile
                      ? `${proofFile.name} (${Math.round(proofFile.size / 1024)} KB)`
                      : 'Unggah bukti transfer dari rekening Wakafin (JPG, PNG, WEBP, atau PDF, maks. 5 MB)'}
                  </span>
                </div>
                <label
                  htmlFor="transfer-proof-file"
                  className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-xl border border-border bg-surface px-3.5 text-xs font-semibold text-ink hover:border-brand-border hover:bg-brand-soft/40 cursor-pointer"
                >
                  Pilih Berkas
                </label>
              </div>
              <input
                id="transfer-proof-file"
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={handleFileChange}
                className="sr-only"
              />
            </div>
            <p className="text-[11px] leading-relaxed text-ink-muted">
              Demi privasi, pastikan nomor rekening sumber internal sudah disensor sebelum diunggah
              karena bukti transfer ini tampil terbuka pada halaman program
            </p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="disb-review-note" className="block text-xs font-semibold text-ink">
              Catatan Pencairan / Referensi Transfer (Opsional)
            </label>
            <textarea
              id="disb-review-note"
              rows={2}
              maxLength={1000}
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
              placeholder="Contoh: Transfer BI-FAST Ref. 20261213-BSI-0041 telah berhasil dikirim ke rekening lembaga"
              className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-2.5 border-t border-border bg-surface px-6 py-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border px-4 text-sm font-medium text-ink-secondary hover:bg-surface-subtle cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={loading || !proofFile}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-50 cursor-pointer"
          >
            <CheckCircle size={16} weight="bold" aria-hidden="true" />
            {loading ? 'Memproses Pencairan...' : 'Setujui & Cairkan Dana'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
