import { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { Wallet, ArrowsLeftRight, Coins, UsersThree } from '@phosphor-icons/react';
import {
  formatRupiah,
  formatRupiahCompact,
  formatShortDateID,
  STATUS_META,
} from '../../utils/formatters.js';

function truncateLabel(text, maxLen = 22) {
  const str = String(text || '');
  if (str.length <= maxLen) return str;
  return `${str.slice(0, maxLen - 1)}…`;
}

function TrendTooltip({ active, payload, label, mode }) {
  if (!active || !payload?.length) return null;
  const item = payload[0]?.payload;
  const displayLabel = mode === 'DAILY' ? formatShortDateID(label) : label;
  return (
    <div className="rounded-md border border-border bg-surface px-3.5 py-2.5 shadow-md text-xs">
      <p className="font-semibold text-ink">{displayLabel}</p>
      <p className="mt-1 font-mono text-sm font-bold text-brand tabular-nums">
        {formatRupiah(item?.amount || 0)}
      </p>
      {item?.transactions !== undefined && (
        <p className="mt-0.5 text-ink-muted">{item.transactions} transaksi terverifikasi</p>
      )}
    </div>
  );
}

function RegionTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0]?.payload;
  return (
    <div className="rounded-md border border-border bg-surface px-3.5 py-2.5 shadow-md text-xs">
      <p className="font-semibold text-ink">{item?.region}</p>
      <p className="mt-1 font-mono text-sm font-bold text-brand tabular-nums">
        {formatRupiah(item?.total_amount || 0)}
      </p>
      {item?.wakif_transactions !== undefined && (
        <p className="mt-0.5 text-ink-muted">{item.wakif_transactions} transaksi terverifikasi</p>
      )}
    </div>
  );
}

function ProgramTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0]?.payload;
  const statusLabel = STATUS_META[item?.status]?.label || item?.status;
  return (
    <div className="max-w-xs rounded-md border border-border bg-surface px-3.5 py-2.5 shadow-md text-xs">
      <p className="font-semibold text-ink leading-snug">{item?.title}</p>
      <p className="mt-0.5 text-[11px] text-ink-muted">
        Status: {statusLabel} · Progres {item?.progress_percent ?? 0}%
      </p>
      <div className="mt-2 space-y-1 border-t border-border pt-2 font-mono tabular-nums">
        <p className="flex items-center justify-between gap-4">
          <span className="font-sans text-ink-secondary">Terkumpul:</span>
          <strong className="text-brand">{formatRupiah(item?.collected_amount || 0)}</strong>
        </p>
        <p className="flex items-center justify-between gap-4">
          <span className="font-sans text-ink-secondary">Tersalurkan:</span>
          <strong className="text-teal-700">{formatRupiah(item?.disbursed_amount || 0)}</strong>
        </p>
        <p className="flex items-center justify-between gap-4">
          <span className="font-sans text-ink-secondary">Target:</span>
          <span className="text-ink">{formatRupiah(item?.target_amount || 0)}</span>
        </p>
      </div>
    </div>
  );
}

export function AnalyticsCharts({ analytics, loading = false, compact = false }) {
  const [trendMode, setTrendMode] = useState('DAILY');
  const [regionMode, setRegionMode] = useState('PROVINCE');

  if (loading) {
    return (
      <section className="space-y-6" aria-label="Memuat analitik wakaf">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-lg bg-surface-muted" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-72 animate-pulse rounded-lg bg-surface-muted" />
          <div className="h-72 animate-pulse rounded-lg bg-surface-muted" />
        </div>
      </section>
    );
  }

  const dailyTrend = analytics?.daily_trend || [];
  const weeklyTrend = analytics?.weekly_trend || [];
  const activeTrend = trendMode === 'WEEKLY' && weeklyTrend.length > 0 ? weeklyTrend : dailyTrend;
  const effectiveTrendMode = trendMode === 'WEEKLY' && weeklyTrend.length > 0 ? 'WEEKLY' : 'DAILY';

  const topProvinces = analytics?.top_provinces || analytics?.top_regions || [];
  const topCities = analytics?.top_cities || [];
  const activeRegions = regionMode === 'CITY' && topCities.length > 0 ? topCities : topProvinces;

  const campaignPerformance = (analytics?.campaign_performance || []).map((c) => ({
    ...c,
    shortTitle: truncateLabel(c.title, 20),
  }));

  const kpi = analytics?.kpi || {
    total_settled_amount: analytics?.total_settled_amount || 0,
    total_settled_transactions: analytics?.total_settled_transactions || 0,
    average_donation_amount: 0,
    total_disbursed_amount: 0,
    cash_balance: analytics?.total_settled_amount || 0,
    unique_wakif_count: 0,
    total_campaigns: campaignPerformance.length,
  };

  const disburseRatio =
    kpi.total_settled_amount > 0
      ? Math.round((kpi.total_disbursed_amount / kpi.total_settled_amount) * 100)
      : 0;

  return (
    <section className="space-y-6" aria-label="Analisis & Visualisasi Data Wakaf">
      {/* 4 Kartu KPI Ringkas */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-border bg-surface p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-ink-muted">Total Dana Terhimpun</span>
            <Wallet size={18} className="text-brand shrink-0" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-ink tabular-nums">
            {formatRupiah(kpi.total_settled_amount)}
          </p>
          <p className="mt-1 text-xs text-ink-secondary">
            {kpi.total_settled_transactions} transaksi terverifikasi
          </p>
        </div>

        <div className="rounded-lg border border-border bg-surface p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-ink-muted">Tersalurkan ke Aset</span>
            <ArrowsLeftRight size={18} className="text-teal-700 shrink-0" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-ink tabular-nums">
            {formatRupiah(kpi.total_disbursed_amount)}
          </p>
          <p className="mt-1 text-xs text-ink-secondary">
            {disburseRatio}% direalisasikan berdasar nota kas
          </p>
        </div>

        <div className="rounded-lg border border-border bg-surface p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-ink-muted">Saldo Kas Siap Salur</span>
            <Coins size={18} className="text-brand shrink-0" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-brand tabular-nums">
            {formatRupiah(kpi.cash_balance)}
          </p>
          <p className="mt-1 text-xs text-ink-secondary">Tercatat terbuka pada Buku Kas</p>
        </div>

        <div className="rounded-lg border border-border bg-surface p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-ink-muted">Rata-Rata Wakaf</span>
            <UsersThree size={18} className="text-brand shrink-0" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-ink tabular-nums">
            {formatRupiah(kpi.average_donation_amount)}
          </p>
          <p className="mt-1 text-xs text-ink-secondary">
            {kpi.unique_wakif_count} wakif unik · {kpi.total_campaigns} program
          </p>
        </div>
      </div>

      {/* 2 Chart Inti: Tren Dana Masuk + Top-5 Sebaran Daerah */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-border bg-surface p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-ink">Tren Dana Wakaf Masuk</h2>
              <p className="text-xs text-ink-muted">
                Agregasi transaksi wakaf terverifikasi lunas
              </p>
            </div>

            <div
              className="inline-flex rounded-md border border-border bg-surface-subtle p-0.5 self-start"
              role="tablist"
              aria-label="Periode tren dana masuk"
            >
              <button
                type="button"
                role="tab"
                aria-selected={effectiveTrendMode === 'DAILY'}
                onClick={() => setTrendMode('DAILY')}
                className={`min-h-9 rounded px-3 text-xs font-semibold transition-colors cursor-pointer ${
                  effectiveTrendMode === 'DAILY'
                    ? 'bg-brand text-white'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                Harian
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={effectiveTrendMode === 'WEEKLY'}
                onClick={() => setTrendMode('WEEKLY')}
                className={`min-h-9 rounded px-3 text-xs font-semibold transition-colors cursor-pointer ${
                  effectiveTrendMode === 'WEEKLY'
                    ? 'bg-brand text-white'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                Mingguan
              </button>
            </div>
          </div>

          {activeTrend.length === 0 ? (
            <div className="mt-6 flex h-60 items-center justify-center rounded-md border border-dashed border-border bg-surface-subtle text-xs text-ink-muted">
              Belum ada transaksi terverifikasi untuk ditampilkan
            </div>
          ) : (
            <div className="mt-5 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={activeTrend} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e6dfd1" />
                  <XAxis
                    dataKey={effectiveTrendMode === 'WEEKLY' ? 'label' : 'date'}
                    tick={{ fontSize: 11, fill: '#78716c' }}
                    tickFormatter={(v) =>
                      effectiveTrendMode === 'DAILY' ? formatShortDateID(v) : v
                    }
                  />
                  <YAxis
                    width={68}
                    tick={{ fontSize: 11, fill: '#78716c' }}
                    tickFormatter={(v) => formatRupiahCompact(v)}
                  />
                  <Tooltip content={<TrendTooltip mode={effectiveTrendMode} />} />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    name="Dana Masuk"
                    stroke="#9a6b16"
                    fill="#fbf5e6"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-lg border border-border bg-surface p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-ink">Top-5 Sebaran Daerah Wakif</h2>
              <p className="text-xs text-ink-muted">
                Agregasi wilayah domisili tanpa menampilkan data pribadi
              </p>
            </div>

            <div
              className="inline-flex rounded-md border border-border bg-surface-subtle p-0.5 self-start"
              role="tablist"
              aria-label="Dimensi sebaran daerah wakif"
            >
              <button
                type="button"
                role="tab"
                aria-selected={regionMode === 'PROVINCE'}
                onClick={() => setRegionMode('PROVINCE')}
                className={`min-h-9 rounded px-3 text-xs font-semibold transition-colors cursor-pointer ${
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
                className={`min-h-9 rounded px-3 text-xs font-semibold transition-colors cursor-pointer ${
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
            <div className="mt-6 flex h-60 items-center justify-center rounded-md border border-dashed border-border bg-surface-subtle text-xs text-ink-muted">
              Belum ada data sebaran daerah Wakif
            </div>
          ) : (
            <div className="mt-5 h-64 w-full">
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
                    width={118}
                    tick={{ fontSize: 11, fill: '#1c1917' }}
                    tickFormatter={(v) => truncateLabel(v, 18)}
                  />
                  <Tooltip content={<RegionTooltip />} />
                  <Bar
                    dataKey="total_amount"
                    name="Total Wakaf"
                    fill="#9a6b16"
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Chart 3: Realisasi & Penyaluran Kas per Program (tampil penuh di /transparansi & /nazhir) */}
      {!compact && campaignPerformance.length > 0 && (
        <div className="rounded-lg border border-border bg-surface p-5">
          <div>
            <h2 className="text-base font-bold text-ink">
              Realisasi Penghimpunan &amp; Penyaluran per Program
            </h2>
            <p className="text-xs text-ink-muted">
              Perbandingan dana wakaf terhimpun terhadap belanja aset yang tercatat di Buku Kas
            </p>
          </div>

          <div className="mt-5 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={campaignPerformance}
                margin={{ top: 8, right: 16, left: 4, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e6dfd1" />
                <XAxis
                  dataKey="shortTitle"
                  tick={{ fontSize: 11, fill: '#57534e' }}
                  interval={0}
                />
                <YAxis
                  width={68}
                  tick={{ fontSize: 11, fill: '#78716c' }}
                  tickFormatter={(v) => formatRupiahCompact(v)}
                />
                <Tooltip content={<ProgramTooltip />} />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Bar
                  dataKey="collected_amount"
                  name="Dana Terkumpul"
                  fill="#9a6b16"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="disbursed_amount"
                  name="Tersalurkan ke Aset"
                  fill="#0f766e"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </section>
  );
}
