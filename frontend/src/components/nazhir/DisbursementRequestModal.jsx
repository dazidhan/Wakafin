import { useEffect, useState } from 'react';
import { Bank, WarningCircle, X } from '@phosphor-icons/react';
import { ModalShell } from '../common/ModalShell.jsx';
import { fetchCampaignDisbursements } from '../../services/disbursementApi.js';
import { formatRupiah } from '../../utils/formatters.js';

export function DisbursementRequestModal({
  isOpen,
  onClose,
  campaign,
  onSubmit,
  submitting,
  error,
}) {
  const [amount, setAmount] = useState('');
  const [purpose, setPurpose] = useState('');
  const [showCustomBank, setShowCustomBank] = useState(false);
  const [bankName, setBankName] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankAccountHolder, setBankAccountHolder] = useState('');
  const [escrowSummary, setEscrowSummary] = useState(null);
  const [loadingEscrow, setLoadingEscrow] = useState(false);
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (!isOpen || !campaign?.id) return undefined;
    let cancelled = false;
    setAmount('');
    setPurpose('');
    setShowCustomBank(false);
    setBankName('');
    setBankAccountNumber('');
    setBankAccountHolder('');
    setLocalError('');
    setLoadingEscrow(true);

    fetchCampaignDisbursements(campaign.id)
      .then((res) => {
        if (!cancelled) {
          setEscrowSummary(res.summary || null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setEscrowSummary({
            collected_amount: Number(campaign.collected_amount || 0),
            total_disbursed: 0,
            total_pending: 0,
            available_escrow: Number(campaign.collected_amount || 0),
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingEscrow(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, campaign]);

  if (!isOpen || !campaign) return null;

  const availableEscrow = escrowSummary
    ? Number(escrowSummary.available_escrow || 0)
    : Number(campaign.collected_amount || 0);

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalError('');

    const numAmount = Number(amount);
    if (!Number.isInteger(numAmount) || numAmount < 10000) {
      setLocalError('Nominal pengajuan pencairan minimal Rp 10.000');
      return;
    }
    if (numAmount > availableEscrow) {
      setLocalError(
        `Nominal pencairan (${formatRupiah(numAmount)}) melebihi saldo Escrow tersedia (${formatRupiah(availableEscrow)})`
      );
      return;
    }
    if (purpose.trim().length < 15) {
      setLocalError('Rencana penggunaan dana minimal 15 karakter');
      return;
    }

    const payload = {
      amount: numAmount,
      purpose: purpose.trim(),
    };
    if (showCustomBank) {
      if (
        bankName.trim().length < 3 ||
        bankAccountNumber.trim().length < 6 ||
        bankAccountHolder.trim().length < 3
      ) {
        setLocalError('Lengkapi Nama Bank, No. Rekening, dan Atas Nama Lembaga yang valid');
        return;
      }
      payload.bank_name = bankName.trim();
      payload.bank_account_number = bankAccountNumber.trim();
      payload.bank_account_holder = bankAccountHolder.trim();
    }

    onSubmit(campaign.id, payload);
  };

  const displayError = localError || error;

  return (
    <ModalShell
      open={isOpen}
      onClose={onClose}
      busy={submitting}
      maxWidthClass="max-w-lg"
      labelledBy="disbursement-modal-title"
    >
      <div className="flex shrink-0 items-center justify-between border-b border-border px-6 py-4">
        <div className="flex items-center gap-2">
          <Bank size={20} weight="bold" className="text-brand" aria-hidden="true" />
          <h2 id="disbursement-modal-title" className="text-base font-bold text-ink">
            Ajukan Pencairan Dana Escrow
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          aria-label="Tutup dialog pengajuan pencairan"
          className="inline-flex h-10 w-10 items-center justify-center rounded-md text-ink-muted hover:bg-surface-subtle cursor-pointer"
        >
          <X size={20} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div className="rounded-xl border border-border bg-surface-subtle p-4 space-y-2.5">
            <p className="text-sm font-bold text-ink">{campaign.title}</p>
            {loadingEscrow ? (
              <div className="h-12 animate-pulse rounded-lg bg-surface-muted" />
            ) : (
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-lg border border-border bg-surface px-3 py-2">
                  <p className="text-ink-muted">Saldo Escrow Tersedia</p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-brand tabular-nums">
                    {formatRupiah(availableEscrow)}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-surface px-3 py-2">
                  <p className="text-ink-muted">Sudah Dicairkan / Pending</p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-ink tabular-nums">
                    {formatRupiah(
                      Number(escrowSummary?.total_disbursed || 0) +
                        Number(escrowSummary?.total_pending || 0)
                    )}
                  </p>
                </div>
              </div>
            )}
          </div>

          {displayError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-red-200 bg-danger-bg px-3.5 py-2.5 text-xs text-danger"
            >
              <WarningCircle size={16} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{displayError}</span>
            </div>
          )}

          {!loadingEscrow && availableEscrow < 10000 ? (
            <div className="rounded-lg border border-amber-200 bg-status-amber-bg/60 p-4 text-xs text-status-amber-text">
              Saldo Escrow tersedia pada program ini saat ini kurang dari Rp 10.000 atau seluruh
              dana terkumpul sedang dalam antrean pencairan
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="disb-amount" className="block text-sm font-semibold text-ink">
                    Nominal Pencairan (Rp)
                  </label>
                  {availableEscrow >= 10000 && (
                    <button
                      type="button"
                      onClick={() => setAmount(String(availableEscrow))}
                      className="text-xs font-semibold text-brand hover:underline cursor-pointer"
                    >
                      Gunakan Saldo Tersedia ({formatRupiah(availableEscrow)})
                    </button>
                  )}
                </div>
                <input
                  id="disb-amount"
                  type="number"
                  min={10000}
                  max={availableEscrow}
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Contoh: 2500000"
                  className="min-h-11 w-full rounded-md border border-border px-3.5 font-mono text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="disb-purpose" className="block text-sm font-semibold text-ink">
                  Rencana Penggunaan Dana / RAB Pengadaan
                </label>
                <textarea
                  id="disb-purpose"
                  rows={3}
                  required
                  minLength={15}
                  maxLength={1000}
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="Contoh: Pembelian 40 gulung karpet saf kualitas masjid dan perangkat amplifier di toko penyedia resmi"
                  className="w-full rounded-md border border-border px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </div>

              <div className="rounded-xl border border-border bg-surface-subtle p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-ink">Rekening Tujuan Resmi Lembaga</p>
                  <button
                    type="button"
                    onClick={() => setShowCustomBank((prev) => !prev)}
                    className="text-xs font-semibold text-brand hover:underline cursor-pointer"
                  >
                    {showCustomBank ? 'Pakai Rekening Terdaftar' : 'Isi Rekening Manual'}
                  </button>
                </div>

                {!showCustomBank ? (
                  <p className="text-xs leading-relaxed text-ink-secondary">
                    Dana akan otomatis ditransfer ke <strong>rekening resmi lembaga Nazhir</strong>{' '}
                    yang telah diverifikasi saat pendaftaran lembaga
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2 space-y-1">
                      <label htmlFor="disb-bank-name" className="block text-xs font-semibold text-ink-secondary">
                        Nama Bank
                      </label>
                      <input
                        id="disb-bank-name"
                        type="text"
                        required
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        placeholder="Contoh: Bank Syariah Indonesia (BSI)"
                        className="min-h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="disb-bank-num" className="block text-xs font-semibold text-ink-secondary">
                        Nomor Rekening
                      </label>
                      <input
                        id="disb-bank-num"
                        type="text"
                        required
                        value={bankAccountNumber}
                        onChange={(e) => setBankAccountNumber(e.target.value)}
                        placeholder="7189004412"
                        className="min-h-10 w-full rounded-md border border-border bg-surface px-3 font-mono text-sm text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="disb-bank-holder" className="block text-xs font-semibold text-ink-secondary">
                        Atas Nama Lembaga
                      </label>
                      <input
                        id="disb-bank-holder"
                        type="text"
                        required
                        value={bankAccountHolder}
                        onChange={(e) => setBankAccountHolder(e.target.value)}
                        placeholder="Yayasan / DKM Resmi"
                        className="min-h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-2.5 border-t border-border bg-surface px-6 py-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="inline-flex min-h-11 items-center justify-center rounded-md border border-border px-4 text-sm font-medium text-ink-secondary hover:bg-surface-subtle cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting || loadingEscrow || availableEscrow < 10000}
            className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Mengirim Pengajuan...' : 'Kirim Pengajuan Pencairan'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
