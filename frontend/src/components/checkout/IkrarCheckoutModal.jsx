import { useState } from 'react';
import { Bank, X, ShieldCheck, WarningCircle } from '@phosphor-icons/react';
import { formatRupiah } from '../../utils/formatters.js';
import { formatWakafPortion } from '../../utils/calculator.js';
import { ModalShell } from '../common/ModalShell.jsx';

export function IkrarCheckoutModal({
  isOpen,
  onClose,
  campaign,
  mode = 'PACKAGE',
  packageIndex = 0,
  packageLabel = null,
  packageQty,
  totalAmount,
  wakifName,
  onConfirmPay,
  submitting,
  error,
}) {
  const [ikrarAccepted, setIkrarAccepted] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [prayerNote, setPrayerNote] = useState('');

  if (!isOpen) return null;

  const resolvedUnitLabel = packageLabel || campaign.unit_name;
  const nazhirName = campaign.nazhir?.organization_name || 'Nazhir Amanah Nusantara';
  const portionSummary =
    mode === 'PACKAGE' && packageQty
      ? `${packageQty} × ${resolvedUnitLabel}`
      : formatWakafPortion({
          amount: totalAmount,
          packageQty: null,
          unitPrice: campaign.unit_price,
          unitName: campaign.unit_name,
        });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!ikrarAccepted || submitting) return;
    const trimmedPrayer = prayerNote.trim();
    const basePayload = {
      campaign_id: campaign.id,
      ikrar_accepted: true,
      is_anonymous: isAnonymous,
      ...(trimmedPrayer ? { prayer_note: trimmedPrayer } : {}),
    };
    const payload =
      mode === 'PACKAGE'
        ? { ...basePayload, package_index: packageIndex, package_qty: packageQty }
        : { ...basePayload, amount: totalAmount };
    onConfirmPay(payload);
  };

  return (
    <ModalShell
      open={isOpen}
      onClose={onClose}
      busy={submitting}
      maxWidthClass="max-w-lg"
      labelledBy="ikrar-modal-title"
    >
      <div className="flex shrink-0 items-center justify-between border-b border-border px-6 py-4">
        <div className="flex items-center gap-2">
          <ShieldCheck size={20} weight="bold" className="text-brand" aria-hidden="true" />
          <h2 id="ikrar-modal-title" className="text-base font-bold text-ink">
            Akad &amp; Ikrar Wakaf Digital
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          aria-label="Tutup dialog ikrar wakaf"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-ink-muted hover:bg-surface-subtle hover:text-ink cursor-pointer"
        >
          <X size={20} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div className="rounded-xl bg-surface-subtle p-4 text-sm">
            <p className="font-semibold text-ink">{campaign.title}</p>
            <div className="mt-2.5 flex items-baseline justify-between gap-3 border-t border-border/70 pt-2.5">
              <span className="text-xs text-ink-secondary">{portionSummary}</span>
              <span className="font-display text-lg font-bold text-brand tabular-nums shrink-0">
                {formatRupiah(totalAmount)}
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-brand-soft/60 p-4">
            <p className="text-xs font-semibold text-brand">
              Lafaz Ikrar Wakaf Melalui Uang
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink">
              &ldquo;Bismillahirrahmanirrahim, saya <strong>{wakifName}</strong> dengan ikhlas
              menyerahkan dana Wakaf Melalui Uang sebesar{' '}
              <strong className="font-display font-bold tabular-nums">
                {formatRupiah(totalAmount)}
              </strong>{' '}
              melalui Nazhir <strong>{nazhirName}</strong> untuk pengadaan aset pada program{' '}
              <strong>{campaign.title}</strong> karena Allah SWT&rdquo;
            </p>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl bg-surface-subtle px-3.5 py-3 text-xs leading-relaxed text-ink-secondary">
            <Bank size={17} weight="fill" className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
            <span>
              Dana wakaf disimpan aman di <strong>Rekening Penampung Resmi Wakafin</strong> dan
              hanya dicairkan ke rekening lembaga Nazhir setelah rencana pengadaan diverifikasi Tim
              Wakafin
            </span>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-danger-border bg-danger-bg px-3.5 py-2.5 text-xs text-danger"
            >
              <WarningCircle size={16} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-3 pt-1">
            <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-border p-3 hover:bg-surface-subtle transition-colors">
              <input
                type="checkbox"
                checked={ikrarAccepted}
                onChange={(e) => setIkrarAccepted(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 accent-brand"
              />
              <span className="text-sm leading-snug text-ink">
                Saya memahami dan menyetujui <strong>Lafaz Ikrar Wakaf Digital</strong> di atas
                sebagai akad wakaf (bukan sedekah atau infak biasa)
              </span>
            </label>

            <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-border p-3 hover:bg-surface-subtle transition-colors">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 accent-brand"
              />
              <span className="text-xs leading-relaxed text-ink-secondary">
                Sembunyikan nama saya di daftar publik (tampilkan sebagai{' '}
                <strong>Hamba Allah</strong>). Nama asli tetap tercetak pada Sertifikat Ikrar Wakaf
                Digital saya
              </span>
            </label>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="ikrar-prayer-note" className="text-xs font-semibold text-ink">
                  Doa atau Harapan Anda (Opsional)
                </label>
                <span className="text-[11px] text-ink-muted tabular-nums">
                  {prayerNote.length}/400
                </span>
              </div>
              <textarea
                id="ikrar-prayer-note"
                rows={3}
                maxLength={400}
                value={prayerNote}
                onChange={(e) => setPrayerNote(e.target.value)}
                placeholder="Contoh: Semoga menjadi amal jariyah yang tidak terputus bagi orang tua dan keluarga kami"
                className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
              <p className="text-[11px] text-ink-muted">
                Doa Anda akan tampil di halaman program dan beranda setelah pembayaran berhasil
              </p>
            </div>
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
            disabled={!ikrarAccepted || submitting}
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-hover active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 transition-all cursor-pointer"
          >
            {submitting ? 'Menyiapkan Pembayaran...' : 'Lanjutkan Pembayaran'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
