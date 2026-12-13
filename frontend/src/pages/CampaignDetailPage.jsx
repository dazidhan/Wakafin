import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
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
import { MOCK_CAMPAIGNS } from '../mocks/mockData.js';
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

  useEffect(() => {
    let cancelled = false;
    setCampaignAnalytics(null);
    setEscrowData(null);
    setSelectedPackageIndex(0);
    setQty(1);
    async function load() {
      setLoading(true);
      try {
        const data = await fetchCampaignDetail(slug);
        if (!cancelled) {
          setCampaign(data);
          const rem =
            data.sisa_target !== undefined
              ? Number(data.sisa_target)
              : Math.max(0, Number(data.target_amount) - Number(data.collected_amount));
          setCustomAmount(Math.min(25000, rem) >= getEffectiveMinAmount(rem) ? Math.min(25000, rem) : getEffectiveMinAmount(rem));
        }
      } catch (err) {
        // Fallback mock hanya saat jaringan offline, bukan ketika server menolak 404/403
        const mock = !err?.response
          ? MOCK_CAMPAIGNS.find((item) => item.slug === slug || item.id === slug) || null
          : null;
        if (!cancelled) {
          setCampaign(mock);
          if (mock) {
            const rem = Number(mock.sisa_target ?? 0);
            setCustomAmount(Math.min(25000, rem) || MIN_WAKAF_AMOUNT);
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [slug]);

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
        <h1 className="text-2xl font-bold text-ink">Program Wakaf Tidak Ditemukan</h1>
        <Link
          to="/"
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-md bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover"
        >
          <ArrowLeft size={16} />
          Kembali ke Daftar Program
        </Link>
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
          className={`mt-4 flex items-start gap-3 rounded-xl border px-4 py-3.5 text-sm ${
            effectiveStatus === 'DITOLAK'
              ? 'border-red-200 bg-danger-bg/70 text-danger'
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
            className="aspect-[16/10] w-full rounded-lg border border-border object-cover"
          />

          <div>
            <div className="flex flex-wrap items-center gap-2">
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
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-subtle px-3 py-1 text-xs font-medium text-ink-secondary hover:border-brand-border hover:text-brand transition-colors"
                  >
                    <MapPin size={13} weight="fill" className="text-brand" aria-hidden="true" />
                    <span>{campaign.location_name}</span>
                    <ArrowSquareOut size={12} aria-hidden="true" />
                  </a>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-subtle px-3 py-1 text-xs font-medium text-ink-secondary">
                    <MapPin size={13} weight="fill" className="text-brand" aria-hidden="true" />
                    {campaign.location_name}
                  </span>
                ))}
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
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
              <span className="rounded-full border border-status-success-border bg-status-success-bg px-2 py-0.5 text-[11px] font-semibold text-status-success-text">
                Terverifikasi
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
            className="flex flex-wrap gap-2 border-b border-border pb-3"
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
                  className={`min-h-10 rounded-md px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-brand text-white'
                      : 'border border-border bg-surface text-ink-secondary hover:text-ink'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {activeTab === 'OVERVIEW' && (
            <div className="space-y-6">
              <p className="text-sm leading-relaxed text-ink-secondary">{campaign.description}</p>

              <div className="rounded-xl border border-brand-border bg-surface-subtle p-4 sm:p-5 text-sm text-ink-secondary space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <SealCheck
                      size={20}
                      weight="fill"
                      className="shrink-0 text-status-success-text"
                      aria-hidden="true"
                    />
                    <p className="font-bold text-ink">
                      {campaign.nazhir?.organization_name || 'Nazhir Amanah Nusantara'}
                    </p>
                  </div>
                  <span className="rounded-full border border-brand-border bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                    {NAZHIR_ORG_TYPE_LABEL[campaign.nazhir?.organization_type] || 'Lembaga Wakaf'}
                  </span>
                </div>
                <p className="text-xs text-ink-muted">
                  Nazhir resmi yang legalitas lembaganya telah diverifikasi oleh Tim Wakafin
                </p>
                <p className="inline-flex items-center gap-2 pt-1 text-xs font-medium text-ink">
                  <Phone size={15} className="text-brand shrink-0" aria-hidden="true" />
                  <span>{campaign.nazhir_contact}</span>
                </p>
              </div>

              {!isDraftPreview && (
                <section className="rounded-xl border border-border bg-surface p-5 space-y-4">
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
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      <div className="rounded-lg border border-border bg-surface-subtle px-3.5 py-2.5">
                        <p className="text-[11px] text-ink-muted">Dana Terkumpul</p>
                        <p className="mt-0.5 font-mono text-sm font-bold text-ink tabular-nums">
                          {formatRupiah(escrowData.summary.collected_amount)}
                        </p>
                      </div>
                      <div className="rounded-lg border border-status-success-border bg-status-success-bg/50 px-3.5 py-2.5">
                        <p className="text-[11px] text-status-success-text">Dicairkan ke Lembaga</p>
                        <p className="mt-0.5 font-mono text-sm font-bold text-status-success-text tabular-nums">
                          {formatRupiah(escrowData.summary.total_disbursed)}
                        </p>
                      </div>
                      <div className="rounded-lg border border-brand-border bg-brand-soft/40 px-3.5 py-2.5">
                        <p className="text-[11px] text-brand">Saldo Tersimpan Aman</p>
                        <p className="mt-0.5 font-mono text-sm font-bold text-brand tabular-nums">
                          {formatRupiah(escrowData.summary.available_escrow)}
                        </p>
                      </div>
                    </div>
                  )}

                  {verifiedDisbursements.length > 0 && (
                    <div className="border-t border-border pt-3 space-y-2.5">
                      <p className="text-xs font-semibold text-ink">
                        Riwayat Pencairan Terverifikasi ({verifiedDisbursements.length})
                      </p>
                      <ul className="space-y-2">
                        {verifiedDisbursements.map((d) => (
                          <li
                            key={d.id}
                            className="flex flex-col gap-2 rounded-lg border border-border bg-surface-subtle p-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="space-y-0.5">
                              <p className="font-semibold text-ink">{d.purpose}</p>
                              <p className="text-ink-muted">
                                {d.bank_name} ({d.bank_account_number}) a.n.{' '}
                                {d.bank_account_holder} · {formatDateID(d.reviewed_at || d.created_at)}
                              </p>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className="font-mono font-bold text-status-success-text tabular-nums">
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
                <section className="rounded-lg border border-border bg-surface p-5">
                  <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                    <Users size={18} className="text-brand" aria-hidden="true" />
                    Daftar Wakif Terverifikasi
                  </h2>
                  <ul className="mt-4 divide-y divide-border">
                    {campaign.recent_donors.map((donor) => (
                      <li
                        key={donor.id}
                        className="flex flex-col gap-2 py-3 text-sm sm:flex-row sm:items-start sm:justify-between"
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
                        <span className="shrink-0 font-mono font-semibold text-brand tabular-nums">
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
                  <div className="h-24 animate-pulse rounded-lg bg-surface-muted" />
                  <div className="h-64 animate-pulse rounded-lg bg-surface-muted" />
                </div>
              }
            >
              <CampaignAnalyticsTab analytics={campaignAnalytics} loading={analyticsLoading} />
            </Suspense>
          )}
        </div>

        <aside className="space-y-5 lg:col-span-5">
          <div className="rounded-lg border border-border bg-surface p-5">
            <p className="text-xs font-medium text-ink-muted">Dana Wakaf Terkumpul</p>
            <p className="mt-1 font-mono text-2xl font-bold text-ink tabular-nums">
              {formatRupiah(campaign.collected_amount)}
            </p>
            <p className="mt-1 font-mono text-xs text-ink-muted tabular-nums">
              dari target {formatRupiah(campaign.target_amount)} ({persen}%)
            </p>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-muted">
              <div className="h-full rounded-full bg-brand" style={{ width: `${persen}%` }} />
            </div>

            <div className="mt-4 flex items-center justify-between text-xs text-ink-secondary">
              <span>
                Sisa kebutuhan:{' '}
                <strong className="font-mono tabular-nums">{formatRupiah(sisaTarget)}</strong>
              </span>
              <span>Berakhir: {formatDateID(campaign.deadline)}</span>
            </div>

            <div className="mt-4 border-t border-border pt-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-secondary">
                <ShareNetwork size={14} className="text-brand" aria-hidden="true" />
                Bagikan Program Kebaikan Ini
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-md border border-border bg-surface-subtle px-3 text-xs font-semibold text-ink hover:border-brand-border hover:bg-brand-soft/40 transition-colors cursor-pointer"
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
                  className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-md border border-status-success-border bg-status-success-bg px-3 text-xs font-semibold text-status-success-text hover:opacity-90 transition-opacity"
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
