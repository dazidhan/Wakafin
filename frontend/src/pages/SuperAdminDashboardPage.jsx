import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowsClockwise,
  ArrowSquareOut,
  Bank,
  Buildings,
  Certificate,
  ChartLineUp,
  CheckCircle,
  ClipboardText,
  Crown,
  DownloadSimple,
  FileText,
  FolderSimpleStar,
  MagnifyingGlass,
  MapPin,
  Prohibit,
  Receipt,
  SealCheck,
  ShieldCheck,
  UserPlus,
  UsersThree,
  WarningCircle,
  XCircle,
} from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext.jsx';
import {
  fetchAdminUsers,
  createNazhirAccount,
  updateAdminUserRole,
  updateAdminUserStatus,
  fetchAdminDonations,
  fetchAuditLogs,
  fetchAdminNazhirApplications,
  reviewAdminNazhirApplication,
  reviewAdminCampaign,
} from '../services/adminApi.js';
import { fetchMyCampaigns } from '../services/campaignApi.js';
import { checkDonationStatus } from '../services/donationApi.js';
import { fetchAnalyticsSummary } from '../services/transparencyApi.js';
import { fetchLegalDocumentSignedUrl } from '../services/nazhirApplicationApi.js';
import {
  fetchAdminDisbursements,
  reviewAdminDisbursement,
} from '../services/disbursementApi.js';
import { extractErrorMessage } from '../services/api.js';
import { CreateNazhirModal } from '../components/admin/CreateNazhirModal.jsx';
import { RejectReasonModal } from '../components/admin/RejectReasonModal.jsx';
import { ApproveDisbursementModal } from '../components/admin/ApproveDisbursementModal.jsx';
import { AnalyticsCharts } from '../components/analytics/AnalyticsCharts.jsx';
import { ConfirmModal } from '../components/common/ConfirmModal.jsx';
import { downloadCsv, makeCsvFilename } from '../utils/csvExport.js';
import { getSafeExternalUrl } from '../utils/safeUrl.js';
import {
  APPLICATION_STATUS_META,
  DISBURSEMENT_STATUS_META,
  formatDateID,
  formatDateTimeID,
  formatRupiah,
  NAZHIR_ORG_TYPE_LABEL,
  PAYMENT_STATUS_META,
  ROLE_LABEL,
  STATUS_META,
} from '../utils/formatters.js';
import { formatWakafPortion } from '../utils/calculator.js';

const ADMIN_TABS = [
  { key: 'NAZHIR_APPS', label: 'Pengajuan Nazhir', icon: Buildings },
  { key: 'CAMPAIGN_APPROVALS', label: 'Persetujuan Program', icon: FolderSimpleStar },
  { key: 'DISBURSEMENTS', label: 'Pencairan Dana', icon: Bank },
  { key: 'USERS', label: 'Pengguna & Nazhir', icon: UsersThree },
  { key: 'DONATIONS', label: 'Daftar Transaksi', icon: Receipt },
  { key: 'AUDIT', label: 'Riwayat Aktivitas', icon: ClipboardText },
  { key: 'ANALYTICS', label: 'Ringkasan Data', icon: ChartLineUp },
];

const AUDIT_ACTION_LABELS = {
  ALL: 'Semua Aktivitas',
  SUBMIT_NAZHIR_APPLICATION: 'Pengajuan Nazhir Baru',
  APPROVE_NAZHIR_APPLICATION: 'Setujui Pengajuan Nazhir',
  REJECT_NAZHIR_APPLICATION: 'Tolak Pengajuan Nazhir',
  APPROVE_CAMPAIGN: 'Setujui & Tayangkan Program',
  REJECT_CAMPAIGN: 'Tolak Program (Revisi)',
  RESUBMIT_CAMPAIGN: 'Ajukan Ulang Program',
  REQUEST_DISBURSEMENT: 'Ajukan Pencairan Dana',
  APPROVE_DISBURSEMENT: 'Cairkan Dana Wakaf',
  REJECT_DISBURSEMENT: 'Tolak Pencairan Dana',
  CREATE_NAZHIR_ACCOUNT: 'Buat Akun Nazhir',
  UPDATE_USER_ROLE: 'Ubah Peran Pengguna',
  TOGGLE_USER_STATUS: 'Bekukan / Aktifkan Akun',
  CREATE_CAMPAIGN: 'Buat Program Wakaf',
  DELETE_CAMPAIGN: 'Hapus Program Kosong',
  RECORD_EXPENSE: 'Catat Pengeluaran Kas',
  CHANGE_PASSWORD: 'Ubah Kata Sandi',
  CLOSE_CAMPAIGN: 'Tutup Program',
};

export function SuperAdminDashboardPage() {
  const { user: currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState('NAZHIR_APPS');

  // Pending badges count
  const [pendingBadges, setPendingBadges] = useState({
    nazhirApps: 0,
    campaigns: 0,
    disbursements: 0,
  });

  // Disbursements tab state
  const [disbursementsData, setDisbursementsData] = useState({
    summary: { total: 0, pending: 0, disbursed: 0, rejected: 0, total_disbursed_amount: 0 },
    disbursements: [],
  });
  const [disbursementStatusFilter, setDisbursementStatusFilter] = useState('ALL');
  const [approveDisbTarget, setApproveDisbTarget] = useState(null);
  const [approveDisbError, setApproveDisbError] = useState('');

  // Nazhir applications tab state
  const [appsData, setAppsData] = useState({
    summary: { total: 0, pending: 0, approved: 0, rejected: 0 },
    applications: [],
  });
  const [appStatusFilter, setAppStatusFilter] = useState('ALL');

  // Campaign approval tab state
  const [reviewCampaigns, setReviewCampaigns] = useState([]);
  const [campaignStatusFilter, setCampaignStatusFilter] = useState('MENUNGGU_PERSETUJUAN');

  // Users tab state
  const [usersData, setUsersData] = useState({
    summary: { total: 0, wakif: 0, nazhir: 0, super_admin: 0, suspended: 0 },
    users: [],
  });
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Donations tab state
  const [donationsData, setDonationsData] = useState({
    total_count: 0,
    settled_amount: 0,
    donations: [],
  });
  const [donationStatusFilter, setDonationStatusFilter] = useState('ALL');

  // Audit tab state
  const [auditData, setAuditData] = useState({ total_count: 0, logs: [] });
  const [auditActionFilter, setAuditActionFilter] = useState('ALL');

  // Analytics tab state
  const [analytics, setAnalytics] = useState(null);

  // Shared UI states
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalError, setModalError] = useState('');
  const [submittingModal, setSubmittingModal] = useState(false);
  const [confirmState, setConfirmState] = useState(null);
  const [rejectState, setRejectState] = useState(null);
  const [rejectError, setRejectError] = useState('');
  const [bannerMsg, setBannerMsg] = useState(null);

  const loadPendingCounts = useCallback(async () => {
    try {
      const [appsRes, pendingCamps, disbRes] = await Promise.all([
        fetchAdminNazhirApplications({ status: 'PENDING' }),
        fetchMyCampaigns('MENUNGGU_PERSETUJUAN'),
        fetchAdminDisbursements({ status: 'PENDING' }),
      ]);
      setPendingBadges({
        nazhirApps: appsRes.summary?.pending ?? appsRes.applications?.length ?? 0,
        campaigns: Array.isArray(pendingCamps) ? pendingCamps.length : 0,
        disbursements: disbRes.summary?.pending ?? disbRes.disbursements?.length ?? 0,
      });
    } catch {
      // Abaikan diam-diam agar tidak mengganggu tab utama
    }
  }, []);

  const loadDisbursements = useCallback(async () => {
    const data = await fetchAdminDisbursements({ status: disbursementStatusFilter });
    setDisbursementsData(data);
    setPendingBadges((prev) => ({ ...prev, disbursements: data.summary?.pending ?? 0 }));
  }, [disbursementStatusFilter]);

  const loadNazhirApps = useCallback(async () => {
    const data = await fetchAdminNazhirApplications({ status: appStatusFilter });
    setAppsData(data);
    setPendingBadges((prev) => ({ ...prev, nazhirApps: data.summary?.pending ?? 0 }));
  }, [appStatusFilter]);

  const loadReviewCampaigns = useCallback(async () => {
    const [filtered, pendingOnly] = await Promise.all([
      fetchMyCampaigns(campaignStatusFilter),
      campaignStatusFilter === 'MENUNGGU_PERSETUJUAN'
        ? Promise.resolve(null)
        : fetchMyCampaigns('MENUNGGU_PERSETUJUAN'),
    ]);
    setReviewCampaigns(filtered);
    setPendingBadges((prev) => ({
      ...prev,
      campaigns:
        campaignStatusFilter === 'MENUNGGU_PERSETUJUAN'
          ? filtered.length
          : (pendingOnly?.length ?? prev.campaigns),
    }));
  }, [campaignStatusFilter]);

  const loadUsers = useCallback(async () => {
    const data = await fetchAdminUsers({ role: roleFilter, search: searchQuery });
    setUsersData(data);
  }, [roleFilter, searchQuery]);

  const loadDonations = useCallback(async () => {
    const data = await fetchAdminDonations({ status: donationStatusFilter });
    setDonationsData(data);
  }, [donationStatusFilter]);

  const loadAudit = useCallback(async () => {
    const data = await fetchAuditLogs({ action: auditActionFilter });
    setAuditData(data);
  }, [auditActionFilter]);

  const loadAnalytics = useCallback(async () => {
    const data = await fetchAnalyticsSummary();
    setAnalytics(data);
  }, []);

  useEffect(() => {
    loadPendingCounts();
  }, [loadPendingCounts]);

  useEffect(() => {
    let cancelled = false;
    async function loadTab() {
      setLoading(true);
      try {
        if (activeTab === 'NAZHIR_APPS') await loadNazhirApps();
        else if (activeTab === 'CAMPAIGN_APPROVALS') await loadReviewCampaigns();
        else if (activeTab === 'DISBURSEMENTS') await loadDisbursements();
        else if (activeTab === 'USERS') await loadUsers();
        else if (activeTab === 'DONATIONS') await loadDonations();
        else if (activeTab === 'AUDIT') await loadAudit();
        else if (activeTab === 'ANALYTICS') await loadAnalytics();
      } catch (err) {
        if (!cancelled) {
          setBannerMsg({
            type: 'error',
            text: extractErrorMessage(err, 'Gagal memuat data Panel Admin'),
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadTab();
    return () => {
      cancelled = true;
    };
  }, [
    activeTab,
    loadNazhirApps,
    loadReviewCampaigns,
    loadDisbursements,
    loadUsers,
    loadDonations,
    loadAudit,
    loadAnalytics,
  ]);

  const handleCreateNazhir = async (form) => {
    setSubmittingModal(true);
    setModalError('');
    try {
      const created = await createNazhirAccount(form);
      setModalOpen(false);
      setBannerMsg({
        type: 'success',
        text: `Akun Nazhir untuk ${created.name} berhasil dibuat dan tercatat di Riwayat Aktivitas`,
      });
      await loadUsers();
      return true;
    } catch (err) {
      setModalError(extractErrorMessage(err, 'Gagal membuat akun Nazhir'));
      return false;
    } finally {
      setSubmittingModal(false);
    }
  };

  const handleToggleRole = (targetUser) => {
    const nextRole = targetUser.role === 'NAZHIR' ? 'WAKIF' : 'NAZHIR';
    setConfirmState({
      type: 'ROLE',
      targetUser,
      nextRole,
      title: 'Ubah Peran Pengguna',
      description: `Peran akun ${targetUser.name} (${targetUser.email}) akan diubah menjadi ${ROLE_LABEL[nextRole]} dan tercatat di Riwayat Aktivitas`,
      confirmLabel: `Ubah ke ${ROLE_LABEL[nextRole]}`,
      variant: 'warning',
    });
  };

  const handleToggleStatus = (targetUser) => {
    const nextActive = !targetUser.is_active;
    setConfirmState({
      type: 'STATUS',
      targetUser,
      nextActive,
      title: nextActive ? 'Aktifkan Kembali Akun' : 'Bekukan Akun',
      description: nextActive
        ? `Akun ${targetUser.name} (${targetUser.email}) akan kembali diizinkan masuk dan beraktivitas di Wakafin`
        : `Akun ${targetUser.name} (${targetUser.email}) akan segera dibekukan dan seluruh sesi aktifnya akan dikeluarkan`,
      confirmLabel: nextActive ? 'Aktifkan Akun' : 'Ya, Bekukan Akun',
      variant: nextActive ? 'brand' : 'danger',
    });
  };

  const handleApproveNazhirApp = (app) => {
    setConfirmState({
      type: 'APPROVE_NAZHIR_APP',
      targetId: app.id,
      app,
      title: 'Setujui & Angkat Lembaga Nazhir',
      description: `Pengajuan "${app.organization_name}" akan disetujui dan akun ${app.applicant?.name || ''} (${app.applicant?.email || ''}) otomatis diangkat menjadi Nazhir`,
      confirmLabel: 'Ya, Setujui & Angkat Nazhir',
      variant: 'brand',
    });
  };

  const handleApproveCampaign = (camp) => {
    setConfirmState({
      type: 'APPROVE_CAMPAIGN',
      targetId: camp.id,
      campaign: camp,
      title: 'Setujui & Tayangkan Program Wakaf',
      description: `Program "${camp.title}" oleh ${camp.nazhir?.organization_name || 'Nazhir'} akan mulai berjalan dan langsung tayang di halaman program wakaf`,
      confirmLabel: 'Ya, Tayangkan ke Publik',
      variant: 'brand',
    });
  };

  const handleExecuteReject = async (reviewNote) => {
    if (!rejectState) return;
    setBusyId(rejectState.targetId);
    setRejectError('');
    setBannerMsg(null);
    try {
      if (rejectState.type === 'REJECT_NAZHIR_APP') {
        await reviewAdminNazhirApplication(rejectState.targetId, {
          decision: 'REJECT',
          review_note: reviewNote,
        });
        setBannerMsg({
          type: 'success',
          text: `Pengajuan Nazhir "${rejectState.label}" ditolak dengan catatan revisi`,
        });
        setRejectState(null);
        await loadNazhirApps();
      } else if (rejectState.type === 'REJECT_CAMPAIGN') {
        await reviewAdminCampaign(rejectState.targetId, {
          decision: 'REJECT',
          review_note: reviewNote,
        });
        setBannerMsg({
          type: 'success',
          text: `Program "${rejectState.label}" ditolak dan dikembalikan ke Nazhir untuk revisi`,
        });
        setRejectState(null);
        await loadReviewCampaigns();
      } else if (rejectState.type === 'REJECT_DISBURSEMENT') {
        await reviewAdminDisbursement(rejectState.targetId, {
          decision: 'REJECT',
          review_note: reviewNote,
        });
        setBannerMsg({
          type: 'success',
          text: `Pengajuan pencairan "${rejectState.label}" ditolak dan dana siap cair kembali tersedia`,
        });
        setRejectState(null);
        await loadDisbursements();
      }
    } catch (err) {
      setRejectError(extractErrorMessage(err, 'Gagal mengirim keputusan penolakan'));
    } finally {
      setBusyId(null);
    }
  };

  const handleApproveDisbursement = async (disbId, formData) => {
    setBusyId(disbId);
    setApproveDisbError('');
    setBannerMsg(null);
    try {
      await reviewAdminDisbursement(disbId, formData);
      setApproveDisbTarget(null);
      setBannerMsg({
        type: 'success',
        text: 'Dana wakaf berhasil dicairkan beserta bukti transfer resmi dan tercatat di Riwayat Aktivitas',
      });
      await loadDisbursements();
    } catch (err) {
      setApproveDisbError(extractErrorMessage(err, 'Gagal memproses pencairan dana wakaf'));
    } finally {
      setBusyId(null);
    }
  };

  const handleExecuteConfirm = async () => {
    if (!confirmState) return;
    const { type, targetUser, nextRole, nextActive, app, campaign, targetId } = confirmState;
    setBusyId(targetId || targetUser?.id);
    setBannerMsg(null);
    try {
      if (type === 'APPROVE_NAZHIR_APP') {
        await reviewAdminNazhirApplication(app.id, { decision: 'APPROVE' });
        setBannerMsg({
          type: 'success',
          text: `Pengajuan "${app.organization_name}" disetujui dan akun resmi diangkat sebagai Nazhir`,
        });
        setConfirmState(null);
        await loadNazhirApps();
      } else if (type === 'APPROVE_CAMPAIGN') {
        await reviewAdminCampaign(campaign.id, { decision: 'APPROVE' });
        setBannerMsg({
          type: 'success',
          text: `Program "${campaign.title}" telah disetujui dan resmi tayang untuk umum`,
        });
        setConfirmState(null);
        await loadReviewCampaigns();
      } else if (type === 'ROLE') {
        await updateAdminUserRole(targetUser.id, nextRole);
        setBannerMsg({
          type: 'success',
          text: `Peran ${targetUser.name} berhasil diubah menjadi ${ROLE_LABEL[nextRole]}`,
        });
        setConfirmState(null);
        await loadUsers();
      } else {
        await updateAdminUserStatus(targetUser.id, nextActive);
        setBannerMsg({
          type: 'success',
          text: nextActive
            ? `Akun ${targetUser.name} telah diaktifkan kembali`
            : `Akun ${targetUser.name} telah dibekukan dan sesi aktifnya telah dikeluarkan`,
        });
        setConfirmState(null);
        await loadUsers();
      }
    } catch (err) {
      setBannerMsg({
        type: 'error',
        text: extractErrorMessage(err, 'Gagal memproses keputusan Admin Pusat'),
      });
      setConfirmState(null);
    } finally {
      setBusyId(null);
    }
  };

  const handleExportDonationsCsv = () => {
    if (donationsData.donations.length === 0) return;
    downloadCsv({
      filename: makeCsvFilename(`daftar-transaksi-${donationStatusFilter.toLowerCase()}`),
      columns: [
        { header: 'Kode Transaksi', accessor: 'order_id' },
        { header: 'Tanggal', accessor: (d) => formatDateTimeID(d.created_at) },
        { header: 'Nama Wakif', accessor: 'wakif_name' },
        { header: 'Email Wakif', accessor: 'wakif_email' },
        { header: 'Program Wakaf', accessor: 'campaign_title' },
        { header: 'Nominal (Rp)', accessor: (d) => Number(d.amount || 0) },
        {
          header: 'Status',
          accessor: (d) => PAYMENT_STATUS_META[d.payment_status]?.label || d.payment_status,
        },
        { header: 'Anonim Publik', accessor: (d) => (d.is_anonymous ? 'Ya' : 'Tidak') },
        { header: 'Nomor Sertifikat', accessor: (d) => d.certificate_code || '-' },
      ],
      rows: donationsData.donations,
    });
  };

  const handleExportAuditCsv = () => {
    if (auditData.logs.length === 0) return;
    downloadCsv({
      filename: makeCsvFilename(`riwayat-aktivitas-${auditActionFilter.toLowerCase()}`),
      columns: [
        { header: 'Waktu', accessor: (l) => formatDateTimeID(l.created_at) },
        { header: 'Aktivitas', accessor: (l) => AUDIT_ACTION_LABELS[l.action] || l.action },
        { header: 'Pelaku', accessor: 'actor_name' },
        { header: 'Peran', accessor: (l) => ROLE_LABEL[l.actor_role] || l.actor_role },
        { header: 'Kategori', accessor: 'target_type' },
        { header: 'Ringkasan', accessor: 'summary' },
      ],
      rows: auditData.logs,
    });
  };

  const handleOpenLegalDoc = async (applicationId) => {
    const busyKey = `doc-${applicationId}`;
    setBusyId(busyKey);
    setBannerMsg(null);
    try {
      const data = await fetchLegalDocumentSignedUrl(applicationId);
      const safeUrl = getSafeExternalUrl(data?.url);
      if (!safeUrl) {
        throw new Error('Tautan dokumen tidak valid');
      }
      window.open(safeUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setBannerMsg({
        type: 'error',
        text: extractErrorMessage(err, 'Gagal membuka dokumen legalitas lembaga'),
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleCheckDonation = async (orderId) => {
    setBusyId(orderId);
    setBannerMsg(null);
    try {
      const res = await checkDonationStatus(orderId);
      const label = PAYMENT_STATUS_META[res.payment_status]?.label || res.payment_status;
      setBannerMsg({
        type: 'success',
        text: `Status transaksi ${orderId} diperbarui: ${label}`,
      });
      await loadDonations();
    } catch (err) {
      setBannerMsg({
        type: 'error',
        text: extractErrorMessage(err, 'Gagal memeriksa status pembayaran saat ini'),
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      {/* Header Panel Admin */}
      <section className="rounded-xl border border-brand-border bg-surface-subtle p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold tracking-tight text-ink">
                Panel Admin
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full border border-brand-border bg-brand-soft px-3 py-0.5 text-xs font-semibold text-brand">
                <Crown size={14} weight="fill" aria-hidden="true" />
                Admin Pusat
              </span>
            </div>
            <p className="mt-1 text-sm text-ink-secondary">
              Kelola akun Nazhir, tinjau program serta pencairan dana, dan pantau aktivitas penting
              — masuk sebagai <strong>{currentUser?.name}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/nazhir"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-surface px-4 text-sm font-semibold text-ink hover:bg-surface-muted/60 transition-colors whitespace-nowrap"
            >
              <ShieldCheck size={17} className="text-brand" aria-hidden="true" />
              Buka Panel Nazhir
            </Link>
            <button
              type="button"
              onClick={() => {
                setModalError('');
                setModalOpen(true);
              }}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              <UserPlus size={17} weight="bold" aria-hidden="true" />
              Tambah Akun Nazhir
            </button>
          </div>
        </div>
      </section>

      {bannerMsg && (
        <div
          role="status"
          className={`flex items-start gap-2.5 rounded-lg border px-4 py-3 text-sm ${
            bannerMsg.type === 'success'
              ? 'border-status-success-border bg-status-success-bg text-status-success-text'
              : 'border-red-200 bg-danger-bg text-danger'
          }`}
        >
          {bannerMsg.type === 'success' ? (
            <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
          ) : (
            <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
          )}
          <span>{bannerMsg.text}</span>
        </div>
      )}

      {/* Navigasi Tab Panel Admin */}
      <div
        className="flex flex-wrap gap-2 border-b border-border pb-3"
        role="tablist"
        aria-label="Menu Panel Admin"
      >
        {ADMIN_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          const badgeCount =
            tab.key === 'NAZHIR_APPS'
              ? pendingBadges.nazhirApps
              : tab.key === 'CAMPAIGN_APPROVALS'
                ? pendingBadges.campaigns
                : tab.key === 'DISBURSEMENTS'
                  ? pendingBadges.disbursements
                  : 0;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-4 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-brand text-white'
                  : 'border border-border bg-surface text-ink-secondary hover:text-ink'
              }`}
            >
              <Icon size={16} weight="bold" aria-hidden="true" />
              <span>{tab.label}</span>
              {badgeCount > 0 && (
                <span
                  className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
                    active ? 'bg-white text-brand' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB BARU 1: PENGAJUAN NAZHIR */}
      {activeTab === 'NAZHIR_APPS' && (
        <section className="space-y-5">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-xl border border-border bg-surface p-4">
              <p className="text-xs text-ink-muted">Total Pengajuan</p>
              <p className="mt-1 font-mono text-2xl font-bold text-ink tabular-nums">
                {appsData.summary.total}
              </p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-status-amber-bg/40 p-4">
              <p className="text-xs text-status-amber-text">Menunggu Verifikasi</p>
              <p className="mt-1 font-mono text-2xl font-bold text-status-amber-text tabular-nums">
                {appsData.summary.pending}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4">
              <p className="text-xs text-ink-muted">Disetujui (Nazhir)</p>
              <p className="mt-1 font-mono text-2xl font-bold text-status-success-text tabular-nums">
                {appsData.summary.approved}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4">
              <p className="text-xs text-ink-muted">Perlu Revisi</p>
              <p className="mt-1 font-mono text-2xl font-bold text-danger tabular-nums">
                {appsData.summary.rejected}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-surface p-5 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-bold text-ink">
                  Antrean Verifikasi Lembaga Nazhir
                </h2>
                <p className="text-xs text-ink-secondary">
                  Periksa legalitas lembaga dan dokumen SK/Akta sebelum mengangkat akun menjadi
                  Nazhir
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { key: 'ALL', label: 'Semua' },
                  { key: 'PENDING', label: 'Menunggu' },
                  { key: 'APPROVED', label: 'Disetujui' },
                  { key: 'REJECTED', label: 'Perlu Revisi' },
                ].map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setAppStatusFilter(f.key)}
                    className={`min-h-10 rounded-lg px-3 text-xs font-semibold cursor-pointer ${
                      appStatusFilter === f.key
                        ? 'bg-brand text-white'
                        : 'border border-border bg-surface-subtle text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="space-y-3">
                <div className="h-28 animate-pulse rounded-xl bg-surface-muted" />
                <div className="h-28 animate-pulse rounded-xl bg-surface-muted" />
              </div>
            ) : appsData.applications.length === 0 ? (
              <p className="py-8 text-center text-sm text-ink-muted">
                Tidak ada pengajuan Nazhir pada filter status ini
              </p>
            ) : (
              <div className="divide-y divide-border">
                {appsData.applications.map((app) => {
                  const statusMeta =
                    APPLICATION_STATUS_META[app.status] || APPLICATION_STATUS_META.PENDING;
                  const isBusy = busyId === app.id;
                  return (
                    <article key={app.id} className="py-5 space-y-3">
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.badgeClass}`}
                            >
                              {statusMeta.label}
                            </span>
                            <span className="rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-[11px] font-semibold text-ink-secondary">
                              {NAZHIR_ORG_TYPE_LABEL[app.organization_type] || app.organization_type}
                            </span>
                            <span className="font-mono text-xs text-ink-muted">
                              {app.legal_number}
                            </span>
                          </div>

                          <h3 className="text-base font-bold text-ink">{app.organization_name}</h3>

                          <p className="text-xs text-ink-secondary">
                            Pengaju: <strong>{app.applicant?.name || '-'}</strong> (
                            {app.applicant?.email || '-'}) · {app.city}, {app.province} · Telp/WA{' '}
                            {app.phone}
                          </p>
                          <p className="text-xs text-ink-muted">Alamat: {app.address}</p>
                          {app.bank_name && (
                            <p className="text-xs text-ink-secondary">
                              Rekening Lembaga: <strong>{app.bank_name}</strong> ·{' '}
                              <span className="font-mono font-semibold">
                                {app.bank_account_number}
                              </span>{' '}
                              a.n. {app.bank_account_holder}
                            </p>
                          )}
                          <p className="max-w-3xl text-sm leading-relaxed text-ink-secondary">
                            {app.profile_summary}
                          </p>
                          {app.review_note && (
                            <p className="rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs text-ink-secondary">
                              <strong>Catatan Peninjauan:</strong> {app.review_note}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {app.has_legal_document && (
                            <button
                              type="button"
                              disabled={busyId === `doc-${app.id}`}
                              onClick={() => handleOpenLegalDoc(app.id)}
                              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-brand-border bg-brand-soft px-3.5 text-xs font-semibold text-brand hover:bg-brand hover:text-white transition-colors disabled:opacity-50 cursor-pointer"
                            >
                              <FileText size={15} weight="bold" aria-hidden="true" />
                              {busyId === `doc-${app.id}`
                                ? 'Membuka Dokumen...'
                                : 'Lihat Dokumen Legalitas'}
                            </button>
                          )}

                          {app.status === 'PENDING' && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleApproveNazhirApp(app)}
                                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-brand px-3.5 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-50 cursor-pointer"
                              >
                                <CheckCircle size={15} weight="bold" aria-hidden="true" />
                                Setujui &amp; Angkat Nazhir
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setRejectError('');
                                  setRejectState({
                                    type: 'REJECT_NAZHIR_APP',
                                    targetId: app.id,
                                    label: app.organization_name,
                                    title: 'Tolak Pengajuan Nazhir',
                                    description: `Tuliskan catatan perbaikan untuk ${app.organization_name} agar pemohon dapat melengkapi dokumen legalitasnya`,
                                  });
                                }}
                                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-red-200 px-3.5 text-xs font-semibold text-danger hover:bg-danger-bg disabled:opacity-50 cursor-pointer"
                              >
                                <XCircle size={15} weight="bold" aria-hidden="true" />
                                Tolak
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB BARU 2: PERSETUJUAN PROGRAM WAKAF */}
      {activeTab === 'CAMPAIGN_APPROVALS' && (
        <section className="rounded-xl border border-border bg-surface p-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-ink">
                Persetujuan Program Wakaf
              </h2>
              <p className="text-xs text-ink-secondary">
                Setiap draf program dari Nazhir wajib disetujui Tim Wakafin terlebih dahulu sebelum
                tampil dan menerima wakaf dari masyarakat
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: 'MENUNGGU_PERSETUJUAN', label: 'Menunggu Persetujuan' },
                { key: 'DITOLAK', label: 'Perlu Revisi' },
                { key: 'ALL', label: 'Semua Program' },
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setCampaignStatusFilter(f.key)}
                  className={`min-h-10 rounded-lg px-3 text-xs font-semibold cursor-pointer ${
                    campaignStatusFilter === f.key
                      ? 'bg-brand text-white'
                      : 'border border-border bg-surface-subtle text-ink-secondary hover:text-ink'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="space-y-3">
              <div className="h-28 animate-pulse rounded-xl bg-surface-muted" />
              <div className="h-28 animate-pulse rounded-xl bg-surface-muted" />
            </div>
          ) : reviewCampaigns.length === 0 ? (
            <p className="py-8 text-center text-sm text-ink-muted">
              Tidak ada program wakaf pada filter antrean ini
            </p>
          ) : (
            <div className="divide-y divide-border">
              {reviewCampaigns.map((camp) => {
                const statusInfo = STATUS_META[camp.status] || STATUS_META.PENGGALANGAN;
                const isBusy = busyId === camp.id;
                return (
                  <article key={camp.id} className="py-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="flex flex-col gap-4 sm:flex-row">
                        <img
                          src={camp.banner_url}
                          alt={camp.title}
                          className="h-28 w-full shrink-0 rounded-xl border border-border object-cover sm:w-44"
                        />
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusInfo.badgeClass}`}
                            >
                              {statusInfo.label}
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand">
                              <SealCheck size={14} weight="fill" aria-hidden="true" />
                              {camp.nazhir?.organization_name || 'Nazhir Wakafin'}
                            </span>
                          </div>

                          <h3 className="text-base font-bold text-ink">{camp.title}</h3>

                          <p className="text-xs text-ink-secondary">
                            Target{' '}
                            <strong className="font-mono text-ink tabular-nums">
                              {formatRupiah(camp.target_amount)}
                            </strong>{' '}
                            · Paket utama: {camp.unit_name} ({formatRupiah(camp.unit_price)}) · Tenggat{' '}
                            {formatDateID(camp.deadline)}
                          </p>

                          {camp.location_name && (
                            <p className="inline-flex items-center gap-1 text-xs text-ink-muted">
                              <MapPin size={13} className="text-brand" aria-hidden="true" />
                              {camp.location_name}
                            </p>
                          )}

                          <p className="max-w-2xl text-xs leading-relaxed text-ink-secondary line-clamp-2">
                            {camp.description}
                          </p>

                          {camp.review_note && (
                            <p className="rounded-lg border border-red-200 bg-danger-bg/60 px-3 py-2 text-xs text-danger">
                              <strong>Catatan Revisi:</strong> {camp.review_note}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Link
                          to={`/campaigns/${camp.slug}`}
                          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 text-xs font-semibold text-ink hover:bg-surface-subtle"
                        >
                          <ArrowSquareOut size={15} className="text-brand" aria-hidden="true" />
                          Pratinjau
                        </Link>

                        {camp.status === 'MENUNGGU_PERSETUJUAN' && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleApproveCampaign(camp)}
                              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-brand px-3.5 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-50 cursor-pointer"
                            >
                              <CheckCircle size={15} weight="bold" aria-hidden="true" />
                              Setujui &amp; Tayangkan
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setRejectError('');
                                setRejectState({
                                  type: 'REJECT_CAMPAIGN',
                                  targetId: camp.id,
                                  label: camp.title,
                                  title: 'Tolak Tayang Program Wakaf',
                                  description: `Berikan catatan revisi yang jelas untuk program "${camp.title}" agar Nazhir dapat memperbaikinya lalu mengajukan ulang`,
                                });
                              }}
                              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-red-200 px-3.5 text-xs font-semibold text-danger hover:bg-danger-bg disabled:opacity-50 cursor-pointer"
                            >
                              <XCircle size={15} weight="bold" aria-hidden="true" />
                              Tolak
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB BARU 3: PENCAIRAN DANA ESCROW */}
      {activeTab === 'DISBURSEMENTS' && (
        <section className="space-y-5">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-xl border border-border bg-surface p-4">
              <p className="text-xs text-ink-muted">Total Pengajuan</p>
              <p className="mt-1 font-mono text-2xl font-bold text-ink tabular-nums">
                {disbursementsData.summary.total}
              </p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-status-amber-bg/40 p-4">
              <p className="text-xs text-status-amber-text">Menunggu Pencairan</p>
              <p className="mt-1 font-mono text-2xl font-bold text-status-amber-text tabular-nums">
                {disbursementsData.summary.pending}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4">
              <p className="text-xs text-ink-muted">Berhasil Dicairkan</p>
              <p className="mt-1 font-mono text-2xl font-bold text-status-success-text tabular-nums">
                {disbursementsData.summary.disbursed}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4">
              <p className="text-xs text-ink-muted">Total Nominal Dicairkan</p>
              <p className="mt-1 font-mono text-xl font-bold text-brand tabular-nums">
                {formatRupiah(disbursementsData.summary.total_disbursed_amount)}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-surface p-5 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-bold text-ink">
                  Antrean Pencairan Dana Wakaf
                </h2>
                <p className="text-xs text-ink-secondary">
                  Periksa rencana pengadaan dan rekening resmi lembaga sebelum mencairkan dana dari
                  Rekening Penampung Resmi beserta bukti transfer
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { key: 'ALL', label: 'Semua' },
                  { key: 'PENDING', label: 'Menunggu' },
                  { key: 'DISBURSED', label: 'Dicairkan' },
                  { key: 'REJECTED', label: 'Perlu Revisi' },
                ].map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setDisbursementStatusFilter(f.key)}
                    className={`min-h-10 rounded-lg px-3 text-xs font-semibold cursor-pointer ${
                      disbursementStatusFilter === f.key
                        ? 'bg-brand text-white'
                        : 'border border-border bg-surface-subtle text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="space-y-3">
                <div className="h-28 animate-pulse rounded-xl bg-surface-muted" />
                <div className="h-28 animate-pulse rounded-xl bg-surface-muted" />
              </div>
            ) : disbursementsData.disbursements.length === 0 ? (
              <p className="py-8 text-center text-sm text-ink-muted">
                Tidak ada pengajuan pencairan dana pada filter status ini
              </p>
            ) : (
              <div className="divide-y divide-border">
                {disbursementsData.disbursements.map((d) => {
                  const statusMeta =
                    DISBURSEMENT_STATUS_META[d.status] || DISBURSEMENT_STATUS_META.PENDING;
                  const isBusy = busyId === d.id;
                  return (
                    <article key={d.id} className="py-5 space-y-3">
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.badgeClass}`}
                            >
                              {statusMeta.label}
                            </span>
                            <span className="font-mono text-sm font-bold text-brand tabular-nums">
                              {formatRupiah(d.amount)}
                            </span>
                            <span className="text-xs text-ink-muted">
                              · {formatDateTimeID(d.created_at)}
                            </span>
                          </div>

                          <h3 className="text-base font-bold text-ink">
                            {d.campaign?.title || 'Program Wakaf'}
                          </h3>

                          <p className="text-xs text-ink-secondary">
                            Pemohon: <strong>{d.requested_by?.name || '-'}</strong> · Bank:{' '}
                            <strong>{d.bank_name}</strong> · Rekening:{' '}
                            <span className="font-mono font-semibold text-ink">
                              {d.bank_account_number}
                            </span>{' '}
                            a.n. {d.bank_account_holder}
                          </p>
                          <p className="max-w-3xl text-sm leading-relaxed text-ink-secondary">
                            {d.purpose}
                          </p>
                          {d.review_note && (
                            <p className="rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs text-ink-secondary">
                              <strong>Catatan Peninjauan:</strong> {d.review_note}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {d.campaign?.slug && (
                            <Link
                              to={`/campaigns/${d.campaign.slug}`}
                              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 text-xs font-semibold text-ink hover:bg-surface-subtle"
                            >
                              <ArrowSquareOut size={15} className="text-brand" aria-hidden="true" />
                              Lihat Program
                            </Link>
                          )}

                          {(() => {
                            const safeProofUrl = getSafeExternalUrl(d.transfer_proof_url);
                            return safeProofUrl ? (
                              <a
                                href={safeProofUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-brand-border bg-brand-soft px-3.5 text-xs font-semibold text-brand hover:bg-brand hover:text-white transition-colors"
                              >
                                <FileText size={15} weight="bold" aria-hidden="true" />
                                Lihat Bukti Transfer
                              </a>
                            ) : null;
                          })()}

                          {d.status === 'PENDING' && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setApproveDisbError('');
                                  setApproveDisbTarget(d);
                                }}
                                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-brand px-3.5 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-50 cursor-pointer"
                              >
                                <CheckCircle size={15} weight="bold" aria-hidden="true" />
                                Setujui &amp; Unggah Bukti
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setRejectError('');
                                  setRejectState({
                                    type: 'REJECT_DISBURSEMENT',
                                    targetId: d.id,
                                    label: d.campaign?.title || 'Program Wakaf',
                                    title: 'Tolak Pengajuan Pencairan Dana',
                                    description: `Tuliskan alasan penolakan pencairan ${formatRupiah(d.amount)} agar lembaga Nazhir dapat melengkapi RAB atau rincian pengadaan`,
                                  });
                                }}
                                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-red-200 px-3.5 text-xs font-semibold text-danger hover:bg-danger-bg disabled:opacity-50 cursor-pointer"
                              >
                                <XCircle size={15} weight="bold" aria-hidden="true" />
                                Tolak
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 1: PENGGUNA & NAZHIR */}
      {activeTab === 'USERS' && (
        <section className="space-y-5">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-xl border border-border bg-surface p-4">
              <p className="text-xs text-ink-muted">Total Pengguna</p>
              <p className="mt-1 font-mono text-2xl font-bold text-ink tabular-nums">
                {usersData.summary.total}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4">
              <p className="text-xs text-ink-muted">Akun Wakif</p>
              <p className="mt-1 font-mono text-2xl font-bold text-ink tabular-nums">
                {usersData.summary.wakif}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4">
              <p className="text-xs text-ink-muted">Akun Nazhir</p>
              <p className="mt-1 font-mono text-2xl font-bold text-brand tabular-nums">
                {usersData.summary.nazhir}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4">
              <p className="text-xs text-ink-muted">Akun Dibekukan</p>
              <p className="mt-1 font-mono text-2xl font-bold text-danger tabular-nums">
                {usersData.summary.suspended}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-surface p-5 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 max-w-md">
                <MagnifyingGlass
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama atau email pengguna"
                  aria-label="Cari nama atau email pengguna"
                  className="min-h-11 w-full rounded-lg border border-border bg-surface pl-10 pr-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  { key: 'ALL', label: 'Semua' },
                  { key: 'WAKIF', label: 'Wakif' },
                  { key: 'NAZHIR', label: 'Nazhir' },
                  { key: 'SUPER_ADMIN', label: 'Admin Pusat' },
                ].map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setRoleFilter(f.key)}
                    className={`min-h-10 rounded-lg px-3 text-xs font-semibold cursor-pointer ${
                      roleFilter === f.key
                        ? 'bg-brand text-white'
                        : 'border border-border bg-surface-subtle text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="space-y-3">
                <div className="h-16 animate-pulse rounded-lg bg-surface-muted" />
                <div className="h-16 animate-pulse rounded-lg bg-surface-muted" />
              </div>
            ) : usersData.users.length === 0 ? (
              <p className="py-8 text-center text-sm text-ink-muted">
                Tidak ada pengguna yang cocok dengan filter pencarian ini
              </p>
            ) : (
              <div className="divide-y divide-border">
                {usersData.users.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  const isProtected = isSelf || u.role === 'SUPER_ADMIN';
                  const isBusy = busyId === u.id;

                  return (
                    <div
                      key={u.id}
                      className="flex flex-col gap-3 py-4 lg:flex-row lg:items-center lg:justify-between"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold text-ink">{u.name}</p>
                          <span className="rounded-full border border-brand-border bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                            {ROLE_LABEL[u.role] || u.role}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              u.is_active
                                ? 'border border-status-success-border bg-status-success-bg text-status-success-text'
                                : 'border border-red-200 bg-danger-bg text-danger'
                            }`}
                          >
                            {u.is_active ? 'Aktif' : 'Dibekukan'}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-ink-secondary">
                          {u.email} · {u.city || '-'}, {u.province || '-'} · {u.donations_count}{' '}
                          transaksi
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {isProtected ? (
                          <span className="rounded-md border border-border bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink-muted">
                            {isSelf ? 'Akun Anda' : 'Admin Pusat Terlindungi'}
                          </span>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleToggleRole(u)}
                              className="inline-flex min-h-10 items-center rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-ink hover:bg-surface-subtle disabled:opacity-50 cursor-pointer"
                            >
                              {u.role === 'NAZHIR' ? 'Ubah ke Wakif' : 'Angkat Nazhir'}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleToggleStatus(u)}
                              className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold disabled:opacity-50 cursor-pointer ${
                                u.is_active
                                  ? 'border-red-200 text-danger hover:bg-danger-bg'
                                  : 'border-status-success-border bg-status-success-bg text-status-success-text hover:opacity-90'
                              }`}
                            >
                              {u.is_active ? (
                                <>
                                  <Prohibit size={14} weight="bold" aria-hidden="true" />
                                  Bekukan Akun
                                </>
                              ) : (
                                <>
                                  <CheckCircle size={14} weight="bold" aria-hidden="true" />
                                  Aktifkan Akun
                                </>
                              )}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 2: MONITOR SELURUH TRANSAKSI */}
      {activeTab === 'DONATIONS' && (
        <section className="rounded-xl border border-border bg-surface p-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-ink">
                Seluruh Transaksi Lintas Program ({donationsData.total_count})
              </h2>
              <p className="text-xs text-ink-secondary">
                Total wakaf terverifikasi:{' '}
                <strong className="font-mono text-brand tabular-nums">
                  {formatRupiah(donationsData.settled_amount)}
                </strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { key: 'ALL', label: 'Semua' },
                  { key: 'SETTLEMENT', label: 'Terverifikasi' },
                  { key: 'PENDING', label: 'Menunggu' },
                  { key: 'EXPIRED', label: 'Kedaluwarsa' },
                  { key: 'FAILED', label: 'Dibatalkan' },
                ].map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setDonationStatusFilter(f.key)}
                    className={`min-h-10 rounded-lg px-3 text-xs font-semibold cursor-pointer ${
                      donationStatusFilter === f.key
                        ? 'bg-brand text-white'
                        : 'border border-border bg-surface-subtle text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleExportDonationsCsv}
                disabled={donationsData.donations.length === 0}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-ink hover:border-brand-border hover:bg-brand-soft/40 disabled:opacity-40 cursor-pointer"
              >
                <DownloadSimple size={15} className="text-brand" aria-hidden="true" />
                Unduh Laporan (CSV)
              </button>
            </div>
          </div>

          {loading ? (
            <div className="space-y-3">
              <div className="h-16 animate-pulse rounded-lg bg-surface-muted" />
              <div className="h-16 animate-pulse rounded-lg bg-surface-muted" />
            </div>
          ) : donationsData.donations.length === 0 ? (
            <p className="py-8 text-center text-sm text-ink-muted">
              Belum ada transaksi pada filter status ini
            </p>
          ) : (
            <div className="divide-y divide-border">
              {donationsData.donations.map((d) => {
                const statusMeta =
                  PAYMENT_STATUS_META[d.payment_status] || PAYMENT_STATUS_META.PENDING;
                return (
                  <div
                    key={d.id}
                    className="flex flex-col gap-3 py-4 lg:flex-row lg:items-center lg:justify-between"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-ink-muted">
                          {d.order_id}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.label}
                        </span>
                        {d.is_anonymous && (
                          <span className="rounded-full border border-border bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink-muted">
                            Anonim di publik
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm font-bold text-ink">
                        {d.wakif_name}{' '}
                        <span className="font-normal text-ink-muted">({d.wakif_email})</span>
                      </p>
                      <p className="text-xs text-ink-secondary">
                        {d.campaign_title} ·{' '}
                        {formatWakafPortion({
                          amount: d.amount,
                          packageQty: d.package_qty,
                          unitPrice: d.unit_price,
                          unitName: d.unit_name,
                          compact: true,
                        })}{' '}
                        ·{' '}
                        <strong className="font-mono text-brand tabular-nums">
                          {formatRupiah(d.amount)}
                        </strong>{' '}
                        · {formatDateID(d.created_at)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {d.payment_status === 'PENDING' && (
                        <button
                          type="button"
                          disabled={busyId === d.order_id}
                          onClick={() => handleCheckDonation(d.order_id)}
                          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-brand bg-surface px-3.5 text-xs font-semibold text-brand hover:bg-brand-soft disabled:opacity-50 cursor-pointer"
                        >
                          <ArrowsClockwise size={15} aria-hidden="true" />
                          {busyId === d.order_id ? 'Memeriksa...' : 'Periksa Status Pembayaran'}
                        </button>
                      )}
                      {d.certificate_code && (
                        <Link
                          to={`/certificates/${d.certificate_code}`}
                          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-brand-border bg-brand-soft px-3.5 text-xs font-semibold text-brand hover:bg-brand hover:text-white transition-colors"
                        >
                          <Certificate size={15} weight="bold" aria-hidden="true" />
                          <span>Sertifikat</span>
                          <span className="font-mono">({d.certificate_code})</span>
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: LOG AUDIT AKTIVITAS SENSITIF */}
      {activeTab === 'AUDIT' && (
        <section className="rounded-xl border border-border bg-surface p-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-ink">
                Riwayat Aktivitas Penting ({auditData.total_count})
              </h2>
              <p className="text-xs text-ink-secondary">
                Rekam jejak otomatis untuk perubahan peran, persetujuan program, pencairan dana,
                dan pengeluaran kas
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter kategori riwayat aktivitas"
                value={auditActionFilter}
                onChange={(e) => setAuditActionFilter(e.target.value)}
                className="min-h-10 rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-ink focus:border-brand focus:outline-none"
              >
                {Object.entries(AUDIT_ACTION_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleExportAuditCsv}
                disabled={auditData.logs.length === 0}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-ink hover:border-brand-border hover:bg-brand-soft/40 disabled:opacity-40 cursor-pointer"
              >
                <DownloadSimple size={15} className="text-brand" aria-hidden="true" />
                Unduh Laporan (CSV)
              </button>
            </div>
          </div>

          {loading ? (
            <div className="space-y-3">
              <div className="h-16 animate-pulse rounded-lg bg-surface-muted" />
              <div className="h-16 animate-pulse rounded-lg bg-surface-muted" />
            </div>
          ) : auditData.logs.length === 0 ? (
            <p className="py-8 text-center text-sm text-ink-muted">
              Belum ada riwayat aktivitas pada kategori ini
            </p>
          ) : (
            <ol className="divide-y divide-border">
              {auditData.logs.map((log) => (
                <li key={log.id} className="py-4 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md border border-brand-border bg-brand-soft px-2.5 py-0.5 font-mono text-[11px] font-semibold text-brand">
                        {AUDIT_ACTION_LABELS[log.action] || log.action}
                      </span>
                      <span className="text-xs font-semibold text-ink">{log.actor_name}</span>
                      <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
                        {ROLE_LABEL[log.actor_role] || log.actor_role}
                      </span>
                    </div>
                    <time className="font-mono text-xs text-ink-muted tabular-nums">
                      {formatDateTimeID(log.created_at)}
                    </time>
                  </div>
                  <p className="text-sm leading-relaxed text-ink-secondary">{log.summary}</p>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}

      {/* TAB 4: ANALITIK GLOBAL */}
      {activeTab === 'ANALYTICS' && <AnalyticsCharts analytics={analytics} loading={loading} />}

      <CreateNazhirModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreateNazhir}
        submitting={submittingModal}
        error={modalError}
      />

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.confirmLabel || 'Ya, Lanjutkan'}
        variant={confirmState?.variant || 'warning'}
        loading={Boolean(
          confirmState && busyId === (confirmState.targetId || confirmState.targetUser?.id)
        )}
        onConfirm={handleExecuteConfirm}
        onCancel={() => setConfirmState(null)}
      />

      <RejectReasonModal
        open={Boolean(rejectState)}
        title={rejectState?.title || ''}
        description={rejectState?.description || ''}
        loading={Boolean(rejectState && busyId === rejectState.targetId)}
        error={rejectError}
        onConfirm={handleExecuteReject}
        onCancel={() => {
          setRejectState(null);
          setRejectError('');
        }}
      />

      <ApproveDisbursementModal
        open={Boolean(approveDisbTarget)}
        disbursement={approveDisbTarget}
        loading={Boolean(approveDisbTarget && busyId === approveDisbTarget.id)}
        error={approveDisbError}
        onConfirm={handleApproveDisbursement}
        onCancel={() => {
          setApproveDisbTarget(null);
          setApproveDisbError('');
        }}
      />
    </main>
  );
}
