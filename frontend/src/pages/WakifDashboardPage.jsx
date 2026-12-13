import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  UserCircle,
  Receipt,
  ArrowsClockwise,
  Certificate,
  CheckCircle,
  WarningCircle,
  GearSix,
  CreditCard,
  ShieldCheck,
  ArrowRight,
  ArrowUpRight,
  SealCheck,
  XCircle,
} from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext.jsx';
import {
  fetchMyDonations,
  checkDonationStatus,
  cancelDonation,
} from '../services/donationApi.js';
import { extractErrorMessage } from '../services/api.js';
import { formatDateID, formatRupiah, PAYMENT_STATUS_META } from '../utils/formatters.js';
import { formatWakafPortion } from '../utils/calculator.js';
import { evaluatePendingPayment } from '../utils/paymentSession.js';
import { openMidtransSnap } from '../utils/midtransSnap.js';
import { ConfirmModal } from '../components/common/ConfirmModal.jsx';

const ProfileSettingsModal = lazy(() =>
  import('../components/profile/ProfileSettingsModal.jsx').then((m) => ({
    default: m.ProfileSettingsModal,
  }))
);

export function WakifDashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState({ total_settled_amount: 0, settled_count: 0, donations: [] });
  const [loading, setLoading] = useState(true);
  const [checkingOrderId, setCheckingOrderId] = useState(null);
  const [resumingOrderId, setResumingOrderId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [canceling, setCanceling] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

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
        text: res.awaiting_payment_selection
          ? res.message
          : `Status transaksi ${orderId}: ${statusLabel}${
              res.certificate?.certificate_code
                ? ` — Sertifikat ${res.certificate.certificate_code} telah terbit`
                : ''
            }`,
      });
      await loadDonations();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: extractErrorMessage(err, 'Gagal memeriksa status pembayaran. Silakan coba lagi'),
      });
    } finally {
      setCheckingOrderId(null);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCanceling(true);
    setFeedback(null);
    try {
      const res = await cancelDonation(cancelTarget.order_id);
      setFeedback({
        type: 'success',
        text:
          res.message ||
          (res.settled_instead_of_cancel
            ? `Pembayaran ${cancelTarget.order_id} ternyata sudah terverifikasi lunas dan sertifikat telah terbit`
            : `Transaksi ${cancelTarget.order_id} berhasil dibatalkan`),
      });
      setCancelTarget(null);
      await loadDonations();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: extractErrorMessage(err, 'Gagal membatalkan transaksi. Silakan coba lagi'),
      });
      setCancelTarget(null);
    } finally {
      setCanceling(false);
    }
  };

  const handleResumePayment = async (item) => {
    setFeedback(null);
    if (!item.snap_token || item.snap_token.startsWith('demo-snap-')) {
      setFeedback({
        type: 'error',
        text: `Sesi pembayaran untuk ${item.order_id} sudah tidak tersedia. Silakan buat ikrar wakaf baru melalui daftar program`,
      });
      return;
    }

    setResumingOrderId(item.order_id);
    try {
      await openMidtransSnap(item.snap_token, {
        onSuccess: () => {
          handleCheckStatus(item.order_id);
        },
        onPending: () => {
          setFeedback({
            type: 'success',
            text: `Instruksi pembayaran untuk ${item.order_id} telah dibuka. Setelah selesai membayar, klik Cek Status Pembayaran`,
          });
        },
        onError: () => {
          setFeedback({
            type: 'error',
            text: `Sesi pembayaran ${item.order_id} tidak dapat dibuka atau sudah kedaluwarsa. Klik Cek Status Pembayaran untuk memperbarui statusnya`,
          });
        },
        onClose: () => {
          setResumingOrderId(null);
        },
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: extractErrorMessage(
          err,
          'Jendela pembayaran belum dapat dibuka. Silakan coba lagi atau klik Cek Status Pembayaran'
        ),
      });
    } finally {
      setResumingOrderId(null);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <section className="rounded-2xl bg-surface p-6 ring-1 ring-border/60 shadow-[var(--shadow-soft)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand">
              <UserCircle size={28} weight="duotone" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink">
                Assalamu&apos;alaikum, {user?.name}
              </h1>
              <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-secondary">
                <MapPin size={15} aria-hidden="true" />
                {user?.city || user?.province
                  ? [user?.city, user?.province].filter(Boolean).join(', ')
                  : 'Domisili belum diatur'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setProfileModalOpen(true)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-surface px-4 text-xs font-semibold text-ink hover:border-brand-border hover:bg-brand-soft/40 transition-colors cursor-pointer"
            >
              <GearSix size={16} className="text-brand" aria-hidden="true" />
              Pengaturan Akun
            </button>
            <div className="rounded-xl bg-surface-subtle px-4 py-2.5">
              <p className="text-xs text-ink-muted">Total Wakaf Terverifikasi</p>
              <p className="font-display text-xl font-bold text-brand tabular-nums">
                {formatRupiah(summary.total_settled_amount)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {user?.role === 'WAKIF' && (
        <section className="rounded-2xl bg-surface-subtle p-5 ring-1 ring-border/60">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <ShieldCheck
                size={22}
                weight="duotone"
                className="mt-0.5 shrink-0 text-brand"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-sm font-bold text-ink">
                  Ingin mengelola program wakaf untuk masjid atau yayasan Anda?
                </h2>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">
                  Daftarkan lembaga Anda sebagai Nazhir resmi melalui verifikasi dokumen bersama
                  Tim Wakafin
                </p>
              </div>
            </div>
            <Link
              to="/ajukan-nazhir"
              className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-brand px-5 text-xs font-semibold text-white hover:bg-brand-hover transition-colors whitespace-nowrap shadow-xs"
            >
              Daftar Jadi Nazhir
              <ArrowRight size={14} weight="bold" aria-hidden="true" />
            </Link>
          </div>
        </section>
      )}

      {feedback && (
        <div
          role="status"
          className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-brand-border bg-brand-soft text-brand'
              : 'border-danger-border bg-danger-bg text-danger'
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

      <section className="rounded-2xl bg-surface p-6 ring-1 ring-border/60 shadow-[var(--shadow-soft)]">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-ink">Riwayat Transaksi Wakaf</h2>
          <Link to="/" className="text-sm font-semibold text-brand hover:underline">
            Cari Program Lain
          </Link>
        </div>

        {loading ? (
          <div className="mt-5 space-y-3">
            <div className="h-16 animate-pulse rounded-xl bg-surface-muted" />
            <div className="h-16 animate-pulse rounded-xl bg-surface-muted" />
          </div>
        ) : summary.donations.length === 0 ? (
          <div className="mt-6 rounded-2xl bg-surface-subtle p-10 text-center">
            <Receipt size={32} className="mx-auto text-ink-muted" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-ink">Belum ada transaksi wakaf</p>
            <p className="mt-1 text-xs text-ink-muted">
              Jelajahi program wakaf di halaman utama untuk menunaikan wakaf pertama Anda
            </p>
          </div>
        ) : (
          <div className="mt-5 divide-y divide-border/60">
            {summary.donations.map((item) => {
              const session = evaluatePendingPayment(item);
              const isBusy =
                resumingOrderId === item.order_id ||
                checkingOrderId === item.order_id ||
                (canceling && cancelTarget?.order_id === item.order_id);

              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-3.5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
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

                    {item.campaign_slug ? (
                      <Link
                        to={`/campaigns/${item.campaign_slug}`}
                        className="group mt-1 inline-flex items-center gap-1 font-semibold text-ink hover:text-brand transition-colors"
                      >
                        <span>{item.campaign_title || 'Program Wakaf'}</span>
                        <ArrowUpRight
                          size={14}
                          weight="bold"
                          className="shrink-0 text-ink-muted group-hover:text-brand transition-colors"
                          aria-hidden="true"
                        />
                      </Link>
                    ) : (
                      <p className="mt-1 font-semibold text-ink">
                        {item.campaign_title || 'Program Wakaf'}
                      </p>
                    )}

                    <p className="text-xs text-ink-secondary">
                      {formatWakafPortion({
                        amount: item.amount,
                        packageQty: item.package_qty,
                        unitPrice: item.unit_price,
                        unitName: item.unit_name,
                        compact: true,
                      })}{' '}
                      ·{' '}
                      <span className="font-display font-bold text-ink tabular-nums">
                        {formatRupiah(item.amount)}
                      </span>{' '}
                      · {formatDateID(item.created_at)}
                    </p>

                    {item.nazhir_name && (
                      <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-ink-muted">
                        <SealCheck
                          size={12}
                          weight="fill"
                          className="text-status-success-text shrink-0"
                          aria-hidden="true"
                        />
                        <span>Dikelola oleh {item.nazhir_name}</span>
                      </p>
                    )}

                    {item.prayer_note && (
                      <p className="mt-1.5 border-l-2 border-brand-border pl-2.5 text-xs italic text-ink-secondary">
                        &ldquo;{item.prayer_note}&rdquo;
                      </p>
                    )}

                    {session.notice && (
                      <p className="mt-1.5 text-xs text-ink-muted">{session.notice}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {item.payment_status === 'PENDING' && (
                      <>
                        {session.canResume && (
                          <button
                            type="button"
                            onClick={() => handleResumePayment(item)}
                            disabled={isBusy}
                            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-50 cursor-pointer"
                          >
                            <CreditCard size={15} weight="bold" aria-hidden="true" />
                            {resumingOrderId === item.order_id ? 'Membuka...' : 'Lanjutkan Bayar'}
                          </button>
                        )}

                        {session.canRepledge && item.campaign_slug && (
                          <Link
                            to={`/campaigns/${item.campaign_slug}`}
                            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-semibold text-white hover:bg-brand-hover transition-colors"
                          >
                            <CreditCard size={15} weight="bold" aria-hidden="true" />
                            Wakaf Ulang
                          </Link>
                        )}

                        {session.canCheckStatus && (
                          <button
                            type="button"
                            onClick={() => handleCheckStatus(item.order_id)}
                            disabled={isBusy}
                            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-brand bg-surface px-3.5 text-xs font-semibold text-brand hover:bg-brand-soft disabled:opacity-50 cursor-pointer"
                          >
                            <ArrowsClockwise size={15} aria-hidden="true" />
                            {checkingOrderId === item.order_id ? 'Memeriksa...' : 'Cek Status'}
                          </button>
                        )}

                        {session.canCancel && (
                          <button
                            type="button"
                            onClick={() => setCancelTarget(item)}
                            disabled={isBusy}
                            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-danger-border bg-surface px-3.5 text-xs font-semibold text-danger hover:bg-danger-bg disabled:opacity-50 cursor-pointer"
                          >
                            <XCircle size={15} aria-hidden="true" />
                            Batalkan
                          </button>
                        )}
                      </>
                    )}

                    {item.payment_status === 'SETTLEMENT' && item.certificate && (
                      <Link
                        to={`/certificates/${item.certificate.certificate_code}`}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-brand-soft px-4 text-xs font-semibold text-brand ring-1 ring-brand-border/70 hover:bg-brand hover:text-white transition-colors"
                      >
                        <Certificate size={15} weight="bold" aria-hidden="true" />
                        <span>Lihat Sertifikat</span>
                        <span className="font-mono">({item.certificate.certificate_code})</span>
                      </Link>
                    )}

                    {item.campaign_slug && !session.canRepledge && (
                      <Link
                        to={`/campaigns/${item.campaign_slug}`}
                        className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-border bg-surface px-3.5 text-xs font-semibold text-ink-secondary hover:border-brand-border hover:text-brand transition-colors"
                      >
                        <span>Lihat Program</span>
                        <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {profileModalOpen && (
        <Suspense fallback={null}>
          <ProfileSettingsModal
            open={profileModalOpen}
            onClose={() => setProfileModalOpen(false)}
          />
        </Suspense>
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        variant="danger"
        title="Batalkan Transaksi Wakaf?"
        description={
          cancelTarget
            ? `Transaksi ${cancelTarget.order_id} untuk "${cancelTarget.campaign_title || 'Program Wakaf'}" akan dibatalkan. Jika Anda sebenarnya sudah menyelesaikan pembayaran, sistem akan memeriksa Midtrans terlebih dahulu agar dana Anda tidak hilang`
            : ''
        }
        confirmLabel="Ya, Batalkan Transaksi"
        cancelLabel="Kembali"
        loading={canceling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </main>
  );
}
