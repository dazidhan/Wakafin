import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Phone, Users } from '@phosphor-icons/react';
import { MOCK_CAMPAIGNS } from '../mocks/mockData.js';
import { fetchCampaignDetail } from '../services/campaignApi.js';
import { createDonationCheckout } from '../services/donationApi.js';
import { extractErrorMessage } from '../services/api.js';
import { openMidtransSnap } from '../utils/midtransSnap.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useLiveCampaignUpdates } from '../hooks/useLiveCampaignUpdates.js';
import { UnitCalculator } from '../components/campaign/UnitCalculator.jsx';
import { LiveSyncBadge } from '../components/campaign/LiveSyncBadge.jsx';
import { LedgerTab } from '../components/campaign/LedgerTab.jsx';
import { MilestoneTab } from '../components/campaign/MilestoneTab.jsx';
import { IkrarCheckoutModal } from '../components/checkout/IkrarCheckoutModal.jsx';
import { formatDateID, formatRupiah, hitungPersen, STATUS_META } from '../utils/formatters.js';

const DETAIL_TABS = [
  { key: 'OVERVIEW', label: 'Ringkasan & Wakif' },
  { key: 'LEDGER', label: 'Buku Kas Transparansi' },
  { key: 'MILESTONES', label: 'Timeline Siklus Aset' },
];

export function CampaignDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [campaign, setCampaign] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('OVERVIEW');
  const [qty, setQty] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [checkoutSubmitting, setCheckoutSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');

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
    async function load() {
      setLoading(true);
      try {
        const data = await fetchCampaignDetail(slug);
        if (!cancelled) setCampaign(data);
      } catch {
        const mock = MOCK_CAMPAIGNS.find((item) => item.slug === slug || item.id === slug) || null;
        if (!cancelled) setCampaign(mock);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [slug]);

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
          Kembali ke Katalog
        </Link>
      </main>
    );
  }

  const effectiveStatus = milestonesData.campaign_status || campaign.status;
  const persen = hitungPersen(campaign.collected_amount, campaign.target_amount);
  const sisaTarget =
    campaign.sisa_target !== undefined
      ? campaign.sisa_target
      : Math.max(0, Number(campaign.target_amount) - Number(campaign.collected_amount));
  const statusInfo = STATUS_META[effectiveStatus] || STATUS_META.PENGGALANGAN;
  const totalAmount = qty * Number(campaign.unit_price || 0);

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
      setCheckoutError(extractErrorMessage(err, 'Gagal memproses checkout wakaf.'));
    } finally {
      setCheckoutSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/"
        className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Kembali ke Program Wakaf
      </Link>

      <div className="mt-5 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <img
            src={campaign.banner_url}
            alt={campaign.title}
            className="aspect-[16/10] w-full rounded-lg border border-border object-cover"
          />

          <div>
            <span
              className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusInfo.badgeClass}`}
            >
              {statusInfo.label}
            </span>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {campaign.title}
            </h1>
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

              <div className="rounded-lg border border-border bg-surface-subtle p-4 text-sm text-ink-secondary">
                <p className="font-semibold text-ink">Informasi &amp; Kanal Kontak Resmi Nazhir</p>
                <p className="mt-1 inline-flex items-center gap-2">
                  <Phone size={15} className="text-brand" aria-hidden="true" />
                  {campaign.nazhir_contact}
                </p>
              </div>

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
                        className="flex items-center justify-between gap-3 py-3 text-sm"
                      >
                        <div>
                          <p className="font-semibold text-ink">{donor.display_name}</p>
                          <p className="text-xs text-ink-muted">
                            {donor.package_qty} paket · {formatDateID(donor.paid_at)}
                          </p>
                        </div>
                        <span className="font-mono font-semibold text-brand tabular-nums">
                          {formatRupiah(donor.amount)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}

          {activeTab === 'LEDGER' && <LedgerTab ledger={ledger} />}

          {activeTab === 'MILESTONES' && <MilestoneTab milestonesData={milestonesData} />}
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
              <span>Batas: {formatDateID(campaign.deadline)}</span>
            </div>
          </div>

          <UnitCalculator
            campaign={{ ...campaign, status: effectiveStatus }}
            qty={qty}
            onChangeQty={setQty}
            onProceed={handleProceed}
            isAuthenticated={isAuthenticated}
          />
        </aside>
      </div>

      <IkrarCheckoutModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        campaign={campaign}
        packageQty={qty}
        totalAmount={totalAmount}
        wakifName={user?.name || 'Wakif'}
        onConfirmPay={handleConfirmPay}
        submitting={checkoutSubmitting}
        error={checkoutError}
      />
    </main>
  );
}
