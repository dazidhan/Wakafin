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
} from 'recharts';
import { formatRupiah } from '../../utils/formatters.js';

export function AnalyticsCharts({ analytics }) {
  const dailyTrend = analytics?.daily_trend || [];
  const topRegions = analytics?.top_regions || [];

  return (
    <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="rounded-lg border border-border bg-surface p-5">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-ink">Tren Dana Wakaf Masuk</h2>
            <p className="text-xs text-ink-muted">Hanya transaksi berstatus SETTLEMENT</p>
          </div>
          <span className="font-mono text-sm font-bold text-brand tabular-nums">
            {formatRupiah(analytics?.total_settled_amount || 0)}
          </span>
        </div>

        {dailyTrend.length === 0 ? (
          <div className="mt-6 flex h-56 items-center justify-center rounded-md border border-dashed border-border bg-surface-subtle text-xs text-ink-muted">
            Belum ada transaksi SETTLEMENT untuk ditampilkan.
          </div>
        ) : (
          <div className="mt-5 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyTrend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip formatter={(val) => formatRupiah(val)} />
                <Area
                  type="monotone"
                  dataKey="amount"
                  name="Dana Masuk"
                  stroke="#0f5132"
                  fill="#ecfdf5"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="rounded-lg border border-border bg-surface p-5">
        <div>
          <h2 className="text-base font-bold text-ink">Top-5 Sebaran Daerah Wakif</h2>
          <p className="text-xs text-ink-muted">Berdasarkan domisili profil Wakif terverifikasi</p>
        </div>

        {topRegions.length === 0 ? (
          <div className="mt-6 flex h-56 items-center justify-center rounded-md border border-dashed border-border bg-surface-subtle text-xs text-ink-muted">
            Belum ada data sebaran daerah Wakif.
          </div>
        ) : (
          <div className="mt-5 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topRegions}
                layout="vertical"
                margin={{ top: 8, right: 16, left: 12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <YAxis
                  type="category"
                  dataKey="region"
                  width={100}
                  tick={{ fontSize: 11, fill: '#0f172a' }}
                />
                <Tooltip formatter={(val) => formatRupiah(val)} />
                <Bar dataKey="total_amount" name="Total Wakaf" fill="#0f5132" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </section>
  );
}
