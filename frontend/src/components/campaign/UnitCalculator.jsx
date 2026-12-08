import { Minus, Plus, LockSimple, HandCoins } from '@phosphor-icons/react';
import { formatRupiah } from '../../utils/formatters.js';
import {
  calculateMaxPackages,
  clampPackageQty,
  calculateTotalAmount,
} from '../../utils/calculator.js';

export function UnitCalculator({
  campaign,
  qty,
  onChangeQty,
  onProceed,
  isAuthenticated,
}) {
  const sisaTarget =
    campaign.sisa_target !== undefined
      ? campaign.sisa_target
      : Math.max(0, Number(campaign.target_amount) - Number(campaign.collected_amount));
  const maxPackages = calculateMaxPackages(sisaTarget, campaign.unit_price);
  const isOpen = campaign.status === 'PENGGALANGAN' && maxPackages > 0;
  const safeQty = isOpen ? clampPackageQty(qty, maxPackages) : 0;
  const totalAmount = calculateTotalAmount(safeQty, campaign.unit_price);

  const handleStep = (delta) => {
    if (!isOpen) return;
    onChangeQty(clampPackageQty(safeQty + delta, maxPackages));
  };

  return (
    <div className="rounded-lg border border-border bg-surface p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-ink">Kalkulator Paket Wakaf</h2>
        <span className="font-mono text-xs font-medium text-ink-muted tabular-nums">
          Maks. {maxPackages} paket
        </span>
      </div>

      <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
        1 paket senilai{' '}
        <strong className="font-mono text-brand tabular-nums">
          {formatRupiah(campaign.unit_price)}
        </strong>{' '}
        setara <strong>{campaign.unit_name}</strong>.
      </p>

      {!isOpen ? (
        <div className="mt-4 flex items-start gap-2.5 rounded-md border border-border bg-surface-subtle p-3.5 text-xs text-ink-secondary">
          <LockSimple size={16} className="mt-0.5 shrink-0 text-ink-muted" aria-hidden="true" />
          <span>
            Penggalangan dana telah ditutup ({campaign.status}). Transaksi baru tidak dibuka untuk
            mencegah kelebihan target.
          </span>
        </div>
      ) : (
        <>
          <div className="mt-4">
            <label htmlFor="wakaf-qty-input" className="block text-xs font-semibold text-ink">
              Jumlah Paket Aset
            </label>
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                disabled={safeQty <= 1}
                aria-label="Kurangi jumlah paket"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border bg-surface text-ink hover:bg-surface-subtle disabled:opacity-40 cursor-pointer"
              >
                <Minus size={16} weight="bold" aria-hidden="true" />
              </button>

              <input
                id="wakaf-qty-input"
                type="number"
                min={1}
                max={maxPackages}
                value={safeQty}
                onChange={(e) => onChangeQty(clampPackageQty(e.target.value, maxPackages))}
                className="min-h-11 w-full rounded-md border border-border bg-surface px-3 text-center font-mono text-base font-semibold text-ink tabular-nums focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />

              <button
                type="button"
                onClick={() => handleStep(1)}
                disabled={safeQty >= maxPackages}
                aria-label="Tambah jumlah paket"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border bg-surface text-ink hover:bg-surface-subtle disabled:opacity-40 cursor-pointer"
              >
                <Plus size={16} weight="bold" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="mt-4 rounded-md border border-border bg-surface-subtle px-4 py-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium text-ink-muted">Total Wakaf Anda</span>
              <span className="font-mono text-xl font-bold text-brand tabular-nums">
                {formatRupiah(totalAmount)}
              </span>
            </div>
            <p className="mt-1 text-xs text-ink-secondary">
              Setara <strong>{safeQty} × {campaign.unit_name}</strong>
            </p>
          </div>

          <button
            type="button"
            onClick={() => onProceed({ packageQty: safeQty, totalAmount })}
            className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover active:scale-[0.98] transition-all cursor-pointer"
          >
            <HandCoins size={18} weight="bold" aria-hidden="true" />
            {isAuthenticated ? 'Lanjut ke Ikrar Wakaf' : 'Masuk untuk Berwakaf'}
          </button>
        </>
      )}
    </div>
  );
}
