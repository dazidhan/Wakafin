import { useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Wallet, ArrowsLeftRight, Coins, UsersThree } from '@phosphor-icons/react';
import { formatRupiah, formatRupiahCompact } from '../../utils/formatters.js';

const BREAKDOWN_COLORS = ['#78716c', '#166534', '#b91c1c', '#9a6b16'];

function truncateLabel(text, maxLen = 18) {
  const str = String(text || '');
  if (str.length <= maxLen) return str;
  return `${str.slice(0, maxLen - 1)}…`;
}

function RegionTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0]?.payload;
  return (
    <div className="rounded-xl border border-border bg-surface px-3.5 py-2.5 shadow-md text-xs">
      <p className="font-semibold text-ink">{item?.region}</p>
      <p className="mt-1 font-display text-sm font-bold text-brand tabular-nums">
        {formatRupiah(item?.total_amount || 0)}
      </p>
      {item?.wakif_transactions !== undefined && (
        <p className="mt-0.5 text-ink-muted">{item.wakif_transactions} transaksi terverifikasi</p>
      )}
    </div>
  );
}

function BreakdownTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0]?.payload;
  const label = String(item?.label || '').toLowerCase();
  const valueClass = label.includes('terkumpul')
    ? 'text-status-success-text'
    : label.includes('tersalurkan')
      ? 'text-danger'
      : label.includes('saldo')
        ? 'text-brand'
        : 'text-ink';
  return (
    <div className="rounded-xl border border-border bg-surface px-3.5 py-2.5 shadow-md text-xs">
      <p className="font-semibold text-ink">{item?.label}</p>
      <p className={`mt-1 font-display text-sm font-bold tabular-nums ${valueClass}`}>
        {formatRupiah(item?.amount || 0)}
      </p>
    </div>
  );
}

export function CampaignAnalyticsTab({ analytics, loading = false }) {
  const [regionMode, setRegionMode] = useState('PROVINCE');

  if (loading) {
    return (
      <div className="space-y-4" aria-label="Memuat statistik program wakaf">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-surface-muted" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-2xl bg-surface-muted" />
        <div className="h-64 animate-pulse rounded-2xl bg-surface-muted" />
      </div>
    );
  }

  const kpi = analytics?.kpi || {
    total_settled_amount: 0,
    total_settled_transactions: 0,
    average_donation_amount: 0,
    total_disbursed_amount: 0,
    cash_balance: 0,
    unique_wakif_count: 0,
    target_amount: 0,
    remaining_amount: 0,
  };

  const progressPercent = analytics?.campaign?.progress_percent ?? 0;
  const disburseRatio =
    kpi.total_settled_amount > 0
      ? Math.round((kpi.total_disbursed_amount / kpi.total_settled_amount) * 100)
      : 0;

  const topProvinces = analytics?.top_provinces || [];
  const topCities = analytics?.top_cities || [];
  const activeRegions = regionMode === 'CITY' && topCities.length > 0 ? topCities : topProvinces;

  const fundBreakdown = analytics?.fund_breakdown || [];

  return (
    <div className="space-y-5" aria-label="Statistik Program Wakaf">
      {/* 4 Kartu KPI Program (Grid 2x2) */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div className="rounded-2xl bg-surface p-4.5 ring-1 ring-border/70 shadow-[var(--shadow-soft)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-ink-muted">Dana Masuk</span>
            <Wallet size={17} className="text-status-success-text shrink-0" aria-hidden="true" />
          </div>
          <p className="mt-1.5 font-display text-xl font-bold text-status-success-text tabular-nums">
            {formatRupiah(kpi.total_settled_amount)}
          </p>
          <p className="mt-0.5 text-xs text-ink-secondary">
            {progressPercent}% target · {kpi.total_settled_transactions} transaksi terverifikasi
          </p>
        </div>

        <div className="rounded-2xl bg-surface p-4.5 ring-1 ring-border/70 shadow-[var(--shadow-soft)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-ink-muted">Dana Tersalurkan</span>
            <ArrowsLeftRight size={17} className="text-danger shrink-0" aria-hidden="true" />
          </div>
          <p className="mt-1.5 font-display text-xl font-bold text-danger tabular-nums">
            {formatRupiah(kpi.total_disbursed_amount)}
          </p>
          <p className="mt-0.5 text-xs text-ink-secondary">
            {disburseRatio}% dari total dana masuk sesuai bukti belanja
          </p>
        </div>

        <div className="rounded-2xl bg-surface p-4.5 ring-1 ring-border/70 shadow-[var(--shadow-soft)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-ink-muted">Saldo Kas Program</span>
            <Coins size={17} className="text-brand shrink-0" aria-hidden="true" />
          </div>
          <p className="mt-1.5 font-display text-xl font-bold text-brand tabular-nums">
            {formatRupiah(kpi.cash_balance)}
          </p>
          <p className="mt-0.5 text-xs text-ink-secondary">Dana tersedia untuk pengadaan aset</p>
        </div>

        <div className="rounded-2xl bg-surface p-4.5 ring-1 ring-border/70 shadow-[var(--shadow-soft)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-ink-muted">Rata-Rata Wakaf</span>
            <UsersThree size={17} className="text-brand shrink-0" aria-hidden="true" />
          </div>
          <p className="mt-1.5 font-display text-xl font-bold text-ink tabular-nums">
            {formatRupiah(kpi.average_donation_amount)}
          </p>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Dari {kpi.unique_wakif_count} pewakif yang berpartisipasi
          </p>
        </div>
      </div>

      {/* Chart 1 (Utama): Ringkasan Penggunaan Dana */}
      {fundBreakdown.length > 0 && (
        <section className="rounded-2xl bg-surface p-5 sm:p-6 ring-1 ring-border/70 shadow-[var(--shadow-soft)]">
          <div>
            <h2 className="text-base font-bold text-ink">Ringkasan Penggunaan Dana</h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Perbandingan target, dana terkumpul, belanja aset, dan sisa kas program
            </p>
          </div>

          <div className="mt-5 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={fundBreakdown} margin={{ top: 8, right: 16, left: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e6dfd1" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#57534e' }} />
                <YAxis
                  width={68}
                  tick={{ fontSize: 11, fill: '#78716c' }}
                  tickFormatter={(v) => formatRupiahCompact(v)}
                />
                <Tooltip content={<BreakdownTooltip />} />
                <Bar dataKey="amount" name="Nominal" radius={[6, 6, 0, 0]}>
                  {fundBreakdown.map((entry, idx) => (
                    <Cell
                      key={entry.label}
                      fill={BREAKDOWN_COLORS[idx % BREAKDOWN_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Chart 2: Top-5 Sebaran Daerah Wakif (Provinsi / Kota) */}
      <section className="rounded-2xl bg-surface p-5 sm:p-6 ring-1 ring-border/70 shadow-[var(--shadow-soft)]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-ink">Asal Daerah Pewakif</h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Ringkasan asal daerah pewakif yang berpartisipasi tanpa menampilkan identitas pribadi
            </p>
          </div>

          <div
            className="inline-flex rounded-full border border-border/80 bg-surface-subtle p-1 self-start"
            role="tablist"
            aria-label="Tampilkan sebaran berdasarkan provinsi atau kota"
          >
            <button
              type="button"
              role="tab"
              aria-selected={regionMode === 'PROVINCE'}
              onClick={() => setRegionMode('PROVINCE')}
              className={`min-h-8 rounded-full px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                regionMode === 'PROVINCE'
                  ? 'bg-brand text-white'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              Provinsi
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={regionMode === 'CITY'}
              onClick={() => setRegionMode('CITY')}
              className={`min-h-8 rounded-full px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                regionMode === 'CITY'
                  ? 'bg-brand text-white'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              Kota
            </button>
          </div>
        </div>

        {activeRegions.length === 0 ? (
          <div className="mt-5 flex h-56 items-center justify-center rounded-xl border border-dashed border-border bg-surface-subtle px-4 text-center text-xs text-ink-muted">
            Belum ada data asal daerah pewakif untuk program ini
          </div>
        ) : (
          <div className="mt-5 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={activeRegions}
                layout="vertical"
                margin={{ top: 8, right: 16, left: 8, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e6dfd1" />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: '#78716c' }}
                  tickFormatter={(v) => formatRupiahCompact(v)}
                />
                <YAxis
                  type="category"
                  dataKey="region"
                  width={120}
                  tick={{ fontSize: 11, fill: '#1c1917' }}
                  tickFormatter={(v) => truncateLabel(v, 18)}
                />
                <Tooltip content={<RegionTooltip />} />
                <Bar
                  dataKey="total_amount"
                  name="Total Wakaf"
                  fill="#9a6b16"
                  radius={[0, 6, 6, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}
