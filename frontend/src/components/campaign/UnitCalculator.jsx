import {
  Minus,
  Plus,
  LockSimple,
  HandCoins,
  Coins,
  Package,
  WarningCircle,
} from '@phosphor-icons/react';
import { formatRupiah, STATUS_META } from '../../utils/formatters.js';
import {
  QUICK_WAKAF_AMOUNTS,
  getCampaignPackages,
  calculateMaxPackages,
  clampPackageQty,
  calculateTotalAmount,
  getEffectiveMinAmount,
  parseRupiahInput,
  formatNumberID,
  validateCustomAmount,
  calculateUnitEquivalence,
} from '../../utils/calculator.js';

export function UnitCalculator({
  campaign,
  mode = 'CUSTOM',
  onChangeMode,
  selectedPackageIndex = 0,
  onChangePackageIndex,
  qty,
  onChangeQty,
  customAmount,
  onChangeCustomAmount,
  onProceed,
  isAuthenticated,
}) {
  const sisaTarget =
    campaign.sisa_target !== undefined
      ? Number(campaign.sisa_target)
      : Math.max(0, Number(campaign.target_amount) - Number(campaign.collected_amount));
  const packages = getCampaignPackages(campaign);
  const safePackageIndex =
    selectedPackageIndex >= 0 && selectedPackageIndex < packages.length ? selectedPackageIndex : 0;
  const activePackage = packages[safePackageIndex] || packages[0];
  const unitPrice = Number(activePackage?.price || campaign.unit_price || 0);
  const activeUnitName = activePackage?.name || campaign.unit_name || 'Paket Wakaf';
  const lowestPackagePrice = Math.min(...packages.map((p) => Number(p.price || 0)).filter((p) => p > 0), unitPrice || 0);
  const maxPackages = calculateMaxPackages(sisaTarget, unitPrice);
  const isOpen = campaign.status === 'PENGGALANGAN' && sisaTarget > 0;

  const safeQty = isOpen && maxPackages > 0 ? clampPackageQty(qty, maxPackages) : 0;
  const packageTotal = calculateTotalAmount(safeQty, unitPrice);

  const effectiveMin = getEffectiveMinAmount(sisaTarget);
  const customCheck = validateCustomAmount(customAmount, sisaTarget);
  const activeTotal = mode === 'PACKAGE' ? packageTotal : Number(customAmount || 0);
  const equivalence = calculateUnitEquivalence(activeTotal, Number(packages[0]?.price || unitPrice));

  const canProceed =
    isOpen && (mode === 'PACKAGE' ? maxPackages > 0 && safeQty >= 1 : customCheck.valid);

  const availableChips = QUICK_WAKAF_AMOUNTS.filter((val) => val <= sisaTarget && val >= effectiveMin);
  const showFillRemainingChip =
    sisaTarget > 0 &&
    sisaTarget <= 500000 &&
    !availableChips.includes(sisaTarget);

  const handleStep = (delta) => {
    if (!isOpen || maxPackages <= 0) return;
    onChangeQty(clampPackageQty(safeQty + delta, maxPackages));
  };

  const handleProceedClick = () => {
    if (!canProceed) return;
    if (mode === 'PACKAGE') {
      onProceed({
        mode: 'PACKAGE',
        packageIndex: safePackageIndex,
        packageLabel: activeUnitName,
        packageQty: safeQty,
        totalAmount: packageTotal,
      });
    } else {
      onProceed({
        mode: 'CUSTOM',
        packageIndex: 0,
        packageLabel: null,
        packageQty: null,
        totalAmount: Number(customAmount),
      });
    }
  };

  return (
    <div className="rounded-2xl bg-surface p-6 ring-1 ring-border/60 shadow-[var(--shadow-soft)]">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-ink">Tentukan Nominal Wakaf</h2>
        {isOpen && (
          <span className="text-xs font-medium text-ink-muted tabular-nums">
            {mode === 'PACKAGE'
              ? `Maks. ${maxPackages} paket`
              : `Min. ${formatRupiah(effectiveMin)}`}
          </span>
        )}
      </div>

      <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
        {packages.length > 1 ? (
          <>
            Pilih dari <strong>{packages.length} paket wakaf</strong> mulai{' '}
            <strong className="font-semibold text-brand tabular-nums">
              {formatRupiah(lowestPackagePrice)}
            </strong>{' '}
            atau patungan mulai{' '}
            <strong className="font-semibold text-ink tabular-nums">
              {formatRupiah(effectiveMin || 10000)}
            </strong>
          </>
        ) : (
          <>
            1 paket senilai{' '}
            <strong className="font-semibold text-brand tabular-nums">
              {formatRupiah(unitPrice)}
            </strong>{' '}
            ({activeUnitName}) atau patungan mulai{' '}
            <strong className="font-semibold text-ink tabular-nums">
              {formatRupiah(effectiveMin || 10000)}
            </strong>
          </>
        )}
      </p>

      {!isOpen ? (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-surface-subtle p-4 text-xs text-ink-secondary">
          <LockSimple size={16} className="mt-0.5 shrink-0 text-ink-muted" aria-hidden="true" />
          <span>
            Penggalangan wakaf untuk program ini telah ditutup ({STATUS_META[campaign.status]?.label || campaign.status}).
            Transaksi baru tidak lagi dibuka karena kebutuhan dana sudah terpenuhi atau disesuaikan
          </span>
        </div>
      ) : (
        <>
          <div
            className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-surface-subtle p-1"
            role="tablist"
            aria-label="Mode Kalkulator Wakaf"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'CUSTOM'}
              onClick={() => onChangeMode?.('CUSTOM')}
              className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'CUSTOM'
                  ? 'bg-brand text-white shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <Coins size={15} weight="bold" aria-hidden="true" />
              Nominal Bebas
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === 'PACKAGE'}
              onClick={() => onChangeMode?.('PACKAGE')}
              className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'PACKAGE'
                  ? 'bg-brand text-white shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <Package size={15} weight="bold" aria-hidden="true" />
              Paket Aset
            </button>
          </div>

          {mode === 'CUSTOM' ? (
            <div className="mt-4 space-y-3.5">
              {availableChips.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-ink">Nominal Pilihan</p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {availableChips.map((preset) => {
                      const isSelected = Number(customAmount) === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => onChangeCustomAmount?.(preset)}
                          className={`min-h-11 rounded-xl border px-3 font-display text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                            isSelected
                              ? 'border-brand bg-brand-soft text-brand'
                              : 'border-border bg-surface text-ink hover:bg-surface-subtle'
                          }`}
                        >
                          {formatRupiah(preset)}
                        </button>
                      );
                    })}
                    {showFillRemainingChip && (
                      <button
                        type="button"
                        onClick={() => onChangeCustomAmount?.(sisaTarget)}
                        className={`col-span-2 min-h-11 rounded-xl border px-3 font-display text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                          Number(customAmount) === sisaTarget
                            ? 'border-brand bg-brand-soft text-brand'
                            : 'border-brand-border bg-brand-soft/40 text-brand hover:bg-brand-soft'
                        }`}
                      >
                        Penuhi Sisa Target ({formatRupiah(sisaTarget)})
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="wakaf-custom-amount" className="block text-xs font-semibold text-ink">
                  Atau Masukkan Nominal Wakaf
                </label>
                <div className="mt-1.5 flex items-center rounded-xl border border-border bg-surface focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20">
                  <span className="pl-3.5 pr-2 text-sm font-semibold text-ink-muted select-none">
                    Rp
                  </span>
                  <input
                    id="wakaf-custom-amount"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder={formatNumberID(effectiveMin)}
                    value={formatNumberID(customAmount)}
                    onChange={(e) => onChangeCustomAmount?.(parseRupiahInput(e.target.value))}
                    aria-invalid={!customCheck.valid}
                    aria-describedby="wakaf-custom-help"
                    className="min-h-11 w-full bg-transparent pr-3.5 font-display text-base font-bold text-ink tabular-nums focus:outline-none"
                  />
                </div>
                {!customCheck.valid ? (
                  <p
                    id="wakaf-custom-help"
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-xs text-danger"
                  >
                    <WarningCircle size={14} weight="fill" className="shrink-0" aria-hidden="true" />
                    <span>{customCheck.error}</span>
                  </p>
                ) : (
                  <p id="wakaf-custom-help" className="mt-1.5 text-[11px] text-ink-muted">
                    Minimal {formatRupiah(effectiveMin)}, maksimal {formatRupiah(sisaTarget)}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {packages.length > 1 && (
                <div>
                  <p className="text-xs font-semibold text-ink">Pilih Paket Wakaf</p>
                  <div className="mt-2 space-y-2" role="radiogroup" aria-label="Pilihan Paket Wakaf">
                    {packages.map((pkg, idx) => {
                      const isSelected = idx === safePackageIndex;
                      const pkgMax = calculateMaxPackages(sisaTarget, pkg.price);
                      const isAffordable = pkgMax >= 1;
                      return (
                        <button
                          key={pkg.id || idx}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() => {
                            onChangePackageIndex?.(idx);
                            if (pkgMax >= 1 && qty > pkgMax) {
                              onChangeQty?.(pkgMax);
                            } else if (pkgMax >= 1 && qty < 1) {
                              onChangeQty?.(1);
                            }
                          }}
                          className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                            isSelected
                              ? 'border-brand bg-brand-soft/70 ring-1 ring-brand/20'
                              : 'border-border bg-surface hover:bg-surface-subtle'
                          } ${!isAffordable ? 'opacity-65' : ''}`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-ink truncate">{pkg.name}</p>
                            <p className="text-[11px] text-ink-muted">
                              {isAffordable
                                ? `Tersedia hingga ${pkgMax} paket`
                                : 'Melebihi sisa kebutuhan dana'}
                            </p>
                          </div>
                          <span className="shrink-0 font-display text-xs font-bold text-brand tabular-nums">
                            {formatRupiah(pkg.price)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {maxPackages <= 0 ? (
                <div className="rounded-xl bg-surface-subtle p-4 text-xs text-ink-secondary space-y-2.5">
                  <p>
                    Sisa kebutuhan dana ({formatRupiah(sisaTarget)}) kini lebih kecil dari harga 1
                    paket <strong>{activeUnitName}</strong> ({formatRupiah(unitPrice)})
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onChangeCustomAmount?.(sisaTarget);
                      onChangeMode?.('CUSTOM');
                    }}
                    className="inline-flex min-h-10 items-center justify-center rounded-xl border border-brand bg-surface px-3.5 text-xs font-semibold text-brand hover:bg-brand-soft cursor-pointer"
                  >
                    Isi Nominal Bebas
                  </button>
                </div>
              ) : (
                <div>
                  <label htmlFor="wakaf-qty-input" className="block text-xs font-semibold text-ink">
                    Jumlah Paket ({activeUnitName})
                  </label>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleStep(-1)}
                      disabled={safeQty <= 1}
                      aria-label="Kurangi jumlah paket"
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-ink hover:bg-surface-subtle disabled:opacity-40 cursor-pointer"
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
                      className="min-h-11 w-full rounded-xl border border-border bg-surface px-3 text-center font-display text-base font-bold text-ink tabular-nums focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                    />

                    <button
                      type="button"
                      onClick={() => handleStep(1)}
                      disabled={safeQty >= maxPackages}
                      aria-label="Tambah jumlah paket"
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-ink hover:bg-surface-subtle disabled:opacity-40 cursor-pointer"
                    >
                      <Plus size={16} weight="bold" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="mt-5 rounded-xl bg-surface-subtle px-4 py-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium text-ink-muted">Total Wakaf Anda</span>
              <span className="font-display text-2xl font-bold text-brand tabular-nums">
                {formatRupiah(activeTotal)}
              </span>
            </div>
            <p className="mt-1 text-xs text-ink-secondary">
              {mode === 'PACKAGE' ? (
                <>
                  Setara <strong>{safeQty} × {activeUnitName}</strong>
                </>
              ) : activeTotal > 0 && Number(packages[0]?.price || unitPrice) > 0 ? (
                <>
                  Patungan setara{' '}
                  <strong className="font-semibold text-ink tabular-nums">
                    {equivalence.formattedRatio} paket
                  </strong>{' '}
                  ({equivalence.formattedPercent} dari{' '}
                  <strong>{packages[0]?.name || campaign.unit_name}</strong>)
                </>
              ) : (
                <>
                  Kontribusi patungan untuk{' '}
                  <strong>{packages[0]?.name || campaign.unit_name}</strong>
                </>
              )}
            </p>
          </div>

          <button
            type="button"
            disabled={!canProceed}
            onClick={handleProceedClick}
            className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 transition-all cursor-pointer shadow-xs"
          >
            <HandCoins size={18} weight="bold" aria-hidden="true" />
            {isAuthenticated ? 'Lanjut ke Ikrar Wakaf' : 'Masuk untuk Berwakaf'}
          </button>
        </>
      )}
    </div>
  );
}
