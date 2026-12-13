import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowsClockwise,
  ArrowSquareOut,
  Bank,
  Check,
  Clock,
  Copy,
  FileText,
  MapPin,
  Phone,
  SealCheck,
  ShareNetwork,
  Users,
  WarningCircle,
  WhatsappLogo,
} from '@phosphor-icons/react';
import { fetchCampaignDetail } from '../services/campaignApi.js';
import { createDonationCheckout } from '../services/donationApi.js';
import { fetchCampaignAnalytics } from '../services/transparencyApi.js';
import { fetchCampaignDisbursements } from '../services/disbursementApi.js';
import { extractErrorMessage } from '../services/api.js';
import { openMidtransSnap } from '../utils/midtransSnap.js';
import { getSafeExternalUrl } from '../utils/safeUrl.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useLiveCampaignUpdates } from '../hooks/useLiveCampaignUpdates.js';
import { UnitCalculator } from '../components/campaign/UnitCalculator.jsx';
import { LiveSyncBadge } from '../components/campaign/LiveSyncBadge.jsx';
import { LedgerTab } from '../components/campaign/LedgerTab.jsx';
import { MilestoneTab } from '../components/campaign/MilestoneTab.jsx';
import { IkrarCheckoutModal } from '../components/checkout/IkrarCheckoutModal.jsx';
import {
  formatDateID,
  formatRupiah,
  hitungPersen,
  NAZHIR_ORG_TYPE_LABEL,
  STATUS_META,
} from '../utils/formatters.js';
import {
  MIN_WAKAF_AMOUNT,
  getCampaignPackages,
  formatWakafPortion,
  getEffectiveMinAmount,
} from '../utils/calculator.js';
import { buildGoogleMapsUrl } from '../utils/mapHelpers.js';

const CampaignAnalyticsTab = lazy(() =>
  import('../components/campaign/CampaignAnalyticsTab.jsx').then((m) => ({
    default: m.CampaignAnalyticsTab,
  }))
);

const DETAIL_TABS = [
  { key: 'OVERVIEW', label: 'Ringkasan' },
  { key: 'LEDGER', label: 'Laporan Kas' },
  { key: 'MILESTONES', label: 'Perkembangan Aset' },
  { key: 'ANALYTICS', label: 'Statistik Program' },
];

export function CampaignDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [campaign, setCampaign] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeTab, setActiveTab] = useState('OVERVIEW');
  const [calcMode, setCalcMode] = useState('CUSTOM');
  const [selectedPackageIndex, setSelectedPackageIndex] = useState(0);
  const [qty, setQty] = useState(1);
  const [customAmount, setCustomAmount] = useState(MIN_WAKAF_AMOUNT);
  const [modalOpen, setModalOpen] = useState(false);
  const [checkoutSubmitting, setCheckoutSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [campaignAnalytics, setCampaignAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [escrowData, setEscrowData] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Short Polling 15 detik + Page Visibility API (PRD 4.3 & T11)
  const {
    ledger,
    milestonesData,
    lastSyncedAt,
    isSyncing,
    hasNewUpdate,
    refreshNow,
    dismissUpdate,
  } = useLiveCampaignUpdates(campaign?.id || null);

  const loadCampaignDetail = useCallback(async () => {
    setCampaignAnalytics(null);
    setEscrowData(null);
    setSelectedPackageIndex(0);
    setQty(1);
    setLoading(true);
    setLoadError('');
    try {
      const data = await fetchCampaignDetail(slug);
      setCampaign(data);
      const rem =
        data.sisa_target !== undefined
          ? Number(data.sisa_target)
          : Math.max(0, Number(data.target_amount) - Number(data.collected_amount));
      setCustomAmount(
        Math.min(25000, rem) >= getEffectiveMinAmount(rem)
          ? Math.min(25000, rem)
          : getEffectiveMinAmount(rem)
      );
    } catch (err) {
      setCampaign(null);
      if (!err?.response || err.response.status >= 500) {
        setLoadError(
          extractErrorMessage(err, 'Gagal memuat detail program wakaf. Periksa koneksi Anda lalu coba lagi')
        );
      }
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadCampaignDetail();
  }, [loadCampaignDetail]);

  // Muat analitik spesifik program secara lazy saat tab Analitik Program dibuka
  // dan ikut sinkron ketika live polling menerima pembaruan data baru.
  useEffect(() => {
    if (activeTab !== 'ANALYTICS' || !campaign?.id) return undefined;
    let cancelled = false;
    async function loadAnalytics() {
      setAnalyticsLoading((prev) => (!campaignAnalytics ? true : prev));
      try {
        const res = await fetchCampaignAnalytics(campaign.id);
        if (!cancelled) setCampaignAnalytics(res);
      } catch {
        // Fallback aman: pertahankan data sebelumnya jika jaringan sementara terputus
      } finally {
        if (!cancelled) setAnalyticsLoading(false);
      }
    }
    loadAnalytics();
    return () => {
      cancelled = true;
    };
  }, [activeTab, campaign?.id, lastSyncedAt]);

  // Muat ringkasan penyimpanan & pencairan Escrow publik untuk program yang sudah disetujui
  useEffect(() => {
    if (
      !campaign?.id ||
      campaign.status === 'MENUNGGU_PERSETUJUAN' ||
      campaign.status === 'DITOLAK'
    ) {
      return undefined;
    }
    let cancelled = false;
    async function loadEscrow() {
      try {
        const res = await fetchCampaignDisbursements(campaign.id);
        if (!cancelled) setEscrowData(res);
      } catch {
        // Fallback aman: tampilkan kotak penjelasan Escrow tanpa riwayat
      }
    }
    loadEscrow();
    return () => {
      cancelled = true;
    };
  }, [campaign?.id, campaign?.status, lastSyncedAt]);

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-6 w-40 animate-pulse rounded bg-surface-muted" />
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="h-80 animate-pulse rounded-lg bg-surface-muted lg:col-span-7" />
          <div className="h-80 animate-pulse rounded-lg bg-surface-muted lg:col-span-5" />
        </div>
      </main>
    );
  }

  if (!campaign) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-ink">
          {loadError ? 'Gagal Memuat Program Wakaf' : 'Program Wakaf Tidak Ditemukan'}
        </h1>
        {loadError && <p className="mt-2 text-sm text-ink-secondary">{loadError}</p>}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {loadError && (
            <button
              type="button"
              onClick={loadCampaignDetail}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover cursor-pointer"
            >
              <ArrowsClockwise size={16} weight="bold" aria-hidden="true" />
              Coba Lagi
            </button>
          )}
          <Link
            to="/"
            className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors ${
              loadError
                ? 'border border-border bg-surface text-ink hover:bg-surface-subtle'
                : 'bg-brand text-white hover:bg-brand-hover'
            }`}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Kembali ke Daftar Program
          </Link>
        </div>
      </main>
    );
  }

  const effectiveStatus = milestonesData.campaign_status || campaign.status;
  const isDraftPreview =
    effectiveStatus === 'MENUNGGU_PERSETUJUAN' || effectiveStatus === 'DITOLAK';
  const persen = hitungPersen(campaign.collected_amount, campaign.target_amount);
  const sisaTarget =
    campaign.sisa_target !== undefined
      ? campaign.sisa_target
      : Math.max(0, Number(campaign.target_amount) - Number(campaign.collected_amount));
  const statusInfo = STATUS_META[effectiveStatus] || STATUS_META.PENGGALANGAN;
  const packages = getCampaignPackages(campaign);
  const activePackage = packages[selectedPackageIndex] || packages[0];
  const totalAmount =
    calcMode === 'PACKAGE'
      ? qty * Number(activePackage?.price || campaign.unit_price || 0)
      : Number(customAmount || 0);
  const verifiedDisbursements = (escrowData?.disbursements || []).filter(
    (d) => d.status === 'DISBURSED'
  );

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/campaigns/${campaign.slug}`
      : `/campaigns/${campaign.slug}`;

  const whatsappShareHref = `https://wa.me/?text=${encodeURIComponent(
    `Mari ikut berwakaf mulai Rp 10.000 untuk program "${campaign.title}"${
      campaign.location_name ? ` (${campaign.location_name})` : ''
    } di Wakafin: ${shareUrl}`
  )}`;

  const handleCopyShareLink = async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const input = document.createElement('input');
        input.value = shareUrl;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleProceed = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/campaigns/${campaign.slug}` } });
      return;
    }
    setCheckoutError('');
    setModalOpen(true);
  };

  const handleConfirmPay = async (payload) => {
    setCheckoutError('');
    setCheckoutSubmitting(true);
    try {
      const result = await createDonationCheckout(payload);
      setModalOpen(false);
      try {
        await openMidtransSnap(result.snap_token, {
          onSuccess: () => navigate('/dashboard'),
          onPending: () => navigate('/dashboard'),
          onError: () => navigate('/dashboard'),
          onClose: () => navigate('/dashboard'),
        });
      } catch {
        navigate('/dashboard');
      }
    } catch (err) {
      setCheckoutError(extractErrorMessage(err, 'Gagal menyiapkan pembayaran wakaf. Silakan coba lagi'));
    } finally {
      setCheckoutSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to={isDraftPreview ? (user?.role === 'SUPER_ADMIN' ? '/admin' : '/nazhir') : '/'}
        className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        {isDraftPreview
          ? user?.role === 'SUPER_ADMIN'
            ? 'Kembali ke Panel Admin'
            : 'Kembali ke Panel Nazhir'
          : 'Kembali ke Daftar Program'}
      </Link>

      {isDraftPreview && (
        <div
          role="status"
          className={`mt-4 flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-sm ${
            effectiveStatus === 'DITOLAK'
              ? 'border-danger-border bg-danger-bg/70 text-danger'
              : 'border-amber-200 bg-status-amber-bg/70 text-status-amber-text'
          }`}
        >
          {effectiveStatus === 'DITOLAK' ? (
            <WarningCircle size={20} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
          ) : (
            <Clock size={20} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
          )}
          <div className="space-y-1">
            <p className="font-bold">
              {effectiveStatus === 'DITOLAK'
                ? 'Pratinjau Program — Perlu Revisi'
                : 'Pratinjau Program — Menunggu Persetujuan Tim Wakafin'}
            </p>
            <p className="text-xs leading-relaxed text-ink-secondary">
              {effectiveStatus === 'DITOLAK'
                ? campaign.review_note ||
                  'Program belum tayang di halaman publik. Perbaiki detail program di Panel Nazhir lalu ajukan ulang'
                : 'Halaman ini hanya dapat dilihat oleh lembaga Nazhir pemilik program dan Tim Wakafin sebelum resmi ditayangkan ke publik'}
            </p>
          </div>
        </div>
      )}

      <div className="mt-5 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <img
            src={campaign.banner_url}
            alt={campaign.title}
            className="aspect-[16/10] w-full rounded-2xl object-cover ring-1 ring-border/60 shadow-[var(--shadow-soft)]"
          />

          <div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span
                className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusInfo.badgeClass}`}
              >
                {statusInfo.label}
              </span>
              {campaign.location_name &&
                (buildGoogleMapsUrl(campaign.latitude, campaign.longitude) ? (
                  <a
                    href={buildGoogleMapsUrl(campaign.latitude, campaign.longitude)}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Buka lokasi di Google Maps"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-brand transition-colors"
                  >
                    <MapPin size={14} weight="fill" className="text-brand shrink-0" aria-hidden="true" />
                    <span>{campaign.location_name}</span>
                    <ArrowSquareOut size={12} aria-hidden="true" />
                  </a>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary">
                    <MapPin size={14} weight="fill" className="text-brand shrink-0" aria-hidden="true" />
                    {campaign.location_name}
                  </span>
                ))}
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl leading-snug">
              {campaign.title}
            </h1>
            <p className="mt-2 inline-flex flex-wrap items-center gap-1.5 text-sm text-ink-secondary">
              <SealCheck
                size={17}
                weight="fill"
                className="shrink-0 text-status-success-text"
                aria-hidden="true"
              />
              <span>Dikelola oleh</span>
              <strong className="font-semibold text-ink">
                {campaign.nazhir?.organization_name || 'Nazhir Amanah Nusantara'}
              </strong>
              <span className="text-border" aria-hidden="true">
                ·
              </span>
              <span className="text-xs text-ink-muted">
                {NAZHIR_ORG_TYPE_LABEL[campaign.nazhir?.organization_type] || 'Lembaga Wakaf'}
              </span>
            </p>
          </div>

          <LiveSyncBadge
            lastSyncedAt={lastSyncedAt}
            isSyncing={isSyncing}
            hasNewUpdate={hasNewUpdate}
            onRefresh={refreshNow}
            onDismiss={dismissUpdate}
          />

          <div
            className="flex flex-wrap gap-2 border-b border-border/70 pb-3.5"
            role="tablist"
            aria-label="Detail Transparansi Program"
          >
            {DETAIL_TABS.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.key)}
                  className={`min-h-10 rounded-full px-4 text-xs font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-brand text-white shadow-xs'
                      : 'bg-surface text-ink-secondary ring-1 ring-border/70 hover:text-ink'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {activeTab === 'OVERVIEW' && (
            <div className="space-y-6">
              <p className="text-sm sm:text-[15px] leading-relaxed text-ink-secondary">
                {campaign.description}
              </p>

              <div className="flex flex-col gap-2 rounded-2xl bg-surface-subtle p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 text-xs">
                <div className="space-y-0.5">
                  <p className="font-semibold text-ink">Kontak &amp; Kanal Keberatan Nazhir</p>
                  <p className="text-ink-muted">
                    Legalitas lembaga telah diverifikasi oleh Tim Wakafin
                  </p>
                </div>
                <p className="inline-flex items-center gap-2 font-semibold text-brand shrink-0">
                  <Phone size={15} className="shrink-0" aria-hidden="true" />
                  <span>{campaign.nazhir_contact}</span>
                </p>
              </div>

              {!isDraftPreview && (
                <section className="rounded-2xl bg-surface p-5 sm:p-6 ring-1 ring-border/60 shadow-[var(--shadow-soft)] space-y-5">
                  <div className="flex items-start gap-2.5">
                    <Bank
                      size={20}
                      weight="fill"
                      className="mt-0.5 shrink-0 text-brand"
                      aria-hidden="true"
                    />
                    <div>
                      <h2 className="text-sm font-bold text-ink">
                        Keamanan &amp; Penyaluran Dana Wakaf
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                        Seluruh dana wakaf disimpan terpisah di Rekening Penampung Resmi Wakafin dan
                        hanya dicairkan ke rekening lembaga{' '}
                        <strong>
                          {campaign.nazhir?.organization_name || 'Nazhir Amanah Nusantara'}
                        </strong>{' '}
                        setelah rencana pengadaan diverifikasi Tim Wakafin
                      </p>
                    </div>
                  </div>

                  {escrowData?.summary && (
                    <div className="grid grid-cols-1 gap-3 rounded-xl bg-surface-subtle p-4 sm:grid-cols-3 sm:divide-x sm:divide-border/70">
                      <div>
                        <p className="text-[11px] text-ink-muted">Dana Terkumpul</p>
                        <p className="mt-1 font-display text-base font-bold text-ink tabular-nums">
                          {formatRupiah(escrowData.summary.collected_amount)}
                        </p>
                      </div>
                      <div className="pt-3 sm:pt-0 sm:pl-4">
                        <p className="text-[11px] text-status-success-text">Dicairkan ke Lembaga</p>
                        <p className="mt-1 font-display text-base font-bold text-status-success-text tabular-nums">
                          {formatRupiah(escrowData.summary.total_disbursed)}
                        </p>
                      </div>
                      <div className="pt-3 sm:pt-0 sm:pl-4">
                        <p className="text-[11px] text-brand">Saldo Tersimpan Aman</p>
                        <p className="mt-1 font-display text-base font-bold text-brand tabular-nums">
                          {formatRupiah(escrowData.summary.available_escrow)}
                        </p>
                      </div>
                    </div>
                  )}

                  {verifiedDisbursements.length > 0 && (
                    <div className="border-t border-border/70 pt-4 space-y-2">
                      <p className="text-xs font-semibold text-ink">
                        Riwayat Pencairan Terverifikasi ({verifiedDisbursements.length})
                      </p>
                      <ul className="divide-y divide-border/60">
                        {verifiedDisbursements.map((d) => (
                          <li
                            key={d.id}
                            className="flex flex-col gap-2 py-3 text-xs sm:flex-row sm:items-center sm:justify-between first:pt-1 last:pb-0"
                          >
                            <div className="space-y-0.5">
                              <p className="font-semibold text-ink">{d.purpose}</p>
                              <p className="text-ink-muted">
                                {d.bank_name} (
                                <span className="font-mono">{d.bank_account_number}</span>) a.n.{' '}
                                {d.bank_account_holder} · {formatDateID(d.reviewed_at || d.created_at)}
                              </p>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className="font-display text-sm font-bold text-status-success-text tabular-nums">
                                {formatRupiah(d.amount)}
                              </span>
                              {(() => {
                                const safeProofUrl = getSafeExternalUrl(d.transfer_proof_url);
                                return safeProofUrl ? (
                                  <a
                                    href={safeProofUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 font-semibold text-brand hover:underline"
                                  >
                                    <FileText size={14} aria-hidden="true" />
                                    Bukti Transfer
                                  </a>
                                ) : null;
                              })()}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </section>
              )}

              {Array.isArray(campaign.recent_donors) && campaign.recent_donors.length > 0 && (
                <section className="rounded-2xl bg-surface p-5 sm:p-6 ring-1 ring-border/60 shadow-[var(--shadow-soft)]">
                  <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                    <Users size={18} className="text-brand" aria-hidden="true" />
                    Daftar Wakif Terverifikasi
                  </h2>
                  <ul className="mt-4 divide-y divide-border/60">
                    {campaign.recent_donors.map((donor) => (
                      <li
                        key={donor.id}
                        className="flex flex-col gap-2 py-3.5 text-sm sm:flex-row sm:items-start sm:justify-between last:pb-0"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-ink">{donor.display_name}</p>
                          <p className="text-xs text-ink-muted">
                            {formatWakafPortion({
                              amount: donor.amount,
                              packageQty: donor.package_qty,
                              unitPrice: campaign.unit_price,
                              unitName: donor.package_label || campaign.unit_name,
                              compact: !donor.package_label,
                            })}{' '}
                            · {formatDateID(donor.paid_at)}
                          </p>
                          {donor.prayer_note && (
                            <p className="mt-2 border-l-2 border-brand-border pl-3 text-xs italic leading-relaxed text-ink-secondary">
                              &ldquo;{donor.prayer_note}&rdquo;
                            </p>
                          )}
                        </div>
                        <span className="shrink-0 font-display text-sm font-bold text-brand tabular-nums">
                          {formatRupiah(donor.amount)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}

          {activeTab === 'LEDGER' && (
            <LedgerTab ledger={ledger} campaignTitle={campaign.title} />
          )}

          {activeTab === 'MILESTONES' && <MilestoneTab milestonesData={milestonesData} />}

          {activeTab === 'ANALYTICS' && (
            <Suspense
              fallback={
                <div className="space-y-4">
                  <div className="h-24 animate-pulse rounded-2xl bg-surface-muted" />
                  <div className="h-64 animate-pulse rounded-2xl bg-surface-muted" />
                </div>
              }
            >
              <CampaignAnalyticsTab analytics={campaignAnalytics} loading={analyticsLoading} />
            </Suspense>
          )}
        </div>

        <aside className="space-y-5 lg:col-span-5">
          <div className="rounded-2xl bg-surface p-6 ring-1 ring-border/60 shadow-[var(--shadow-soft)]">
            <p className="text-xs font-medium text-ink-muted">Dana Wakaf Terkumpul</p>
            <p className="mt-1 font-display text-2xl sm:text-[28px] font-bold text-ink tabular-nums">
              {formatRupiah(campaign.collected_amount)}
            </p>
            <p className="mt-1 text-xs text-ink-muted tabular-nums">
              dari target <strong className="font-semibold text-ink">{formatRupiah(campaign.target_amount)}</strong>{' '}
              ({persen}%)
            </p>

            <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-surface-muted">
              <div className="h-full rounded-full bg-brand" style={{ width: `${persen}%` }} />
            </div>

            <div className="mt-4 flex items-center justify-between text-xs text-ink-secondary">
              <span>
                Sisa kebutuhan:{' '}
                <strong className="font-semibold text-ink tabular-nums">
                  {formatRupiah(sisaTarget)}
                </strong>
              </span>
              <span>Berakhir: {formatDateID(campaign.deadline)}</span>
            </div>

            <div className="mt-5 border-t border-border/70 pt-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-secondary">
                <ShareNetwork size={14} className="text-brand" aria-hidden="true" />
                Bagikan Program Kebaikan Ini
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-surface-subtle px-3 text-xs font-semibold text-ink ring-1 ring-border/70 hover:ring-brand-border hover:bg-brand-soft/40 transition-colors cursor-pointer"
                >
                  {copiedLink ? (
                    <>
                      <Check size={15} weight="bold" className="text-status-success-text" aria-hidden="true" />
                      <span className="text-status-success-text">Tautan Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy size={15} className="text-brand" aria-hidden="true" />
                      <span>Salin Tautan</span>
                    </>
                  )}
                </button>
                <a
                  href={whatsappShareHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-status-success-bg px-3 text-xs font-semibold text-status-success-text ring-1 ring-status-success-border hover:opacity-90 transition-opacity"
                >
                  <WhatsappLogo size={16} weight="fill" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          </div>

          <UnitCalculator
            campaign={{ ...campaign, status: effectiveStatus }}
            mode={calcMode}
            onChangeMode={setCalcMode}
            selectedPackageIndex={selectedPackageIndex}
            onChangePackageIndex={setSelectedPackageIndex}
            qty={qty}
            onChangeQty={setQty}
            customAmount={customAmount}
            onChangeCustomAmount={setCustomAmount}
            onProceed={handleProceed}
            isAuthenticated={isAuthenticated}
          />
        </aside>
      </div>

      <IkrarCheckoutModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        campaign={campaign}
        mode={calcMode}
        packageIndex={selectedPackageIndex}
        packageLabel={activePackage?.name || campaign.unit_name}
        packageQty={calcMode === 'PACKAGE' ? qty : null}
        totalAmount={totalAmount}
        wakifName={user?.name || 'Wakif'}
        onConfirmPay={handleConfirmPay}
        submitting={checkoutSubmitting}
        error={checkoutError}
      />
    </main>
  );
}
