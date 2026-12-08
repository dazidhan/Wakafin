import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  UserCircle,
  Receipt,
  ArrowsClockwise,
  Certificate,
  CheckCircle,
  WarningCircle,
} from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext.jsx';
import { fetchMyDonations, checkDonationStatus } from '../services/donationApi.js';
import { extractErrorMessage } from '../services/api.js';
import { formatDateID, formatRupiah, PAYMENT_STATUS_META } from '../utils/formatters.js';
import { formatWakafPortion } from '../utils/calculator.js';

export function WakifDashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState({ total_settled_amount: 0, settled_count: 0, donations: [] });
  const [loading, setLoading] = useState(true);
  const [checkingOrderId, setCheckingOrderId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const loadDonations = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchMyDonations();
      setSummary(data);
    } catch (err) {
      setFeedback({ type: 'error', text: extractErrorMessage(err, 'Gagal memuat riwayat wakaf') });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDonations();
  }, [loadDonations]);

  const handleCheckStatus = async (orderId) => {
    setCheckingOrderId(orderId);
    setFeedback(null);
    try {
      const res = await checkDonationStatus(orderId);
      const statusLabel = PAYMENT_STATUS_META[res.payment_status]?.label || res.payment_status;
      setFeedback({
        type: 'success',
        text: `Status transaksi ${orderId}: ${statusLabel}${
          res.certificate?.certificate_code
            ? ` — Sertifikat ${res.certificate.certificate_code} telah terbit`
            : ''
        }`,
      });
      await loadDonations();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: extractErrorMessage(err, 'Gagal memeriksa status pembayaran, silakan coba lagi'),
      });
    } finally {
      setCheckingOrderId(null);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <section className="rounded-lg border border-border bg-surface p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand">
              <UserCircle size={28} weight="duotone" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-ink">
                Assalamu&apos;alaikum, {user?.name}
              </h1>
              <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-secondary">
                <MapPin size={15} aria-hidden="true" />
                {user?.city || 'Kota belum diisi'}, {user?.province || 'Provinsi belum diisi'}
              </p>
            </div>
          </div>

          <div className="rounded-md border border-border bg-surface-subtle px-4 py-2.5">
            <p className="text-xs text-ink-muted">Total Wakaf Terverifikasi</p>
            <p className="font-mono text-lg font-bold text-brand tabular-nums">
              {formatRupiah(summary.total_settled_amount)}
            </p>
          </div>
        </div>
      </section>

      {feedback && (
        <div
          role="status"
          className={`flex items-start gap-2.5 rounded-md border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-brand-border bg-brand-soft text-brand'
              : 'border-red-200 bg-danger-bg text-danger'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
          ) : (
            <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <section className="rounded-lg border border-border bg-surface p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-ink">Riwayat Transaksi Wakaf</h2>
          <Link to="/" className="text-sm font-semibold text-brand hover:underline">
            Cari Program Lain
          </Link>
        </div>

        {loading ? (
          <div className="mt-5 space-y-3">
            <div className="h-16 animate-pulse rounded-md bg-surface-muted" />
            <div className="h-16 animate-pulse rounded-md bg-surface-muted" />
          </div>
        ) : summary.donations.length === 0 ? (
          <div className="mt-6 rounded-lg border border-dashed border-border bg-surface-subtle p-10 text-center">
            <Receipt size={32} className="mx-auto text-ink-muted" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-ink">Belum ada transaksi wakaf</p>
            <p className="mt-1 text-xs text-ink-muted">
              Pilih program wakaf aset fisik di katalog untuk memulai ikrar wakaf pertama Anda
            </p>
          </div>
        ) : (
          <div className="mt-5 divide-y divide-border">
            {summary.donations.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-ink-muted">
                      {item.order_id}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        (PAYMENT_STATUS_META[item.payment_status] || PAYMENT_STATUS_META.PENDING)
                          .badgeClass
                      }`}
                    >
                      {(PAYMENT_STATUS_META[item.payment_status] || PAYMENT_STATUS_META.PENDING).label}
                    </span>
                  </div>
                  <p className="mt-1 font-semibold text-ink">
                    {item.campaign_title || 'Program Wakaf'}
                  </p>
                  <p className="text-xs text-ink-secondary">
                    {formatWakafPortion({
                      amount: item.amount,
                      packageQty: item.package_qty,
                      unitPrice: item.unit_price,
                      unitName: item.unit_name,
                      compact: true,
                    })}{' '}
                    ·{' '}
                    <span className="font-mono font-semibold text-ink tabular-nums">
                      {formatRupiah(item.amount)}
                    </span>{' '}
                    · {formatDateID(item.created_at)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {item.payment_status === 'PENDING' && (
                    <button
                      type="button"
                      onClick={() => handleCheckStatus(item.order_id)}
                      disabled={checkingOrderId === item.order_id}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-brand bg-surface px-3.5 text-xs font-semibold text-brand hover:bg-brand-soft disabled:opacity-50 cursor-pointer"
                    >
                      <ArrowsClockwise size={15} aria-hidden="true" />
                      {checkingOrderId === item.order_id ? 'Mengecek...' : 'Cek Status Pembayaran'}
                    </button>
                  )}

                  {item.payment_status === 'SETTLEMENT' && item.certificate && (
                    <Link
                      to={`/certificates/${item.certificate.certificate_code}`}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-md bg-brand-soft px-3.5 text-xs font-semibold text-brand border border-brand-border hover:bg-brand hover:text-white transition-colors"
                    >
                      <Certificate size={15} weight="bold" aria-hidden="true" />
                      <span>Cetak Sertifikat</span>
                      <span className="font-mono">({item.certificate.certificate_code})</span>
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
