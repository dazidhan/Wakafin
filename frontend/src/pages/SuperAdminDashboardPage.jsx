import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowsClockwise,
  Certificate,
  ChartLineUp,
  CheckCircle,
  ClipboardText,
  Crown,
  DownloadSimple,
  MagnifyingGlass,
  Prohibit,
  Receipt,
  ShieldCheck,
  UserPlus,
  UsersThree,
  WarningCircle,
} from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext.jsx';
import {
  fetchAdminUsers,
  createNazhirAccount,
  updateAdminUserRole,
  updateAdminUserStatus,
  fetchAdminDonations,
  fetchAuditLogs,
} from '../services/adminApi.js';
import { checkDonationStatus } from '../services/donationApi.js';
import { fetchAnalyticsSummary } from '../services/transparencyApi.js';
import { extractErrorMessage } from '../services/api.js';
import { CreateNazhirModal } from '../components/admin/CreateNazhirModal.jsx';
import { AnalyticsCharts } from '../components/analytics/AnalyticsCharts.jsx';
import { ConfirmModal } from '../components/common/ConfirmModal.jsx';
import { downloadCsv, makeCsvFilename } from '../utils/csvExport.js';
import {
  formatDateID,
  formatDateTimeID,
  formatRupiah,
  PAYMENT_STATUS_META,
  ROLE_LABEL,
} from '../utils/formatters.js';
import { formatWakafPortion } from '../utils/calculator.js';

const ADMIN_TABS = [
  { key: 'USERS', label: 'Pengguna & Nazhir', icon: UsersThree },
  { key: 'DONATIONS', label: 'Monitor Transaksi', icon: Receipt },
  { key: 'AUDIT', label: 'Log Audit', icon: ClipboardText },
  { key: 'ANALYTICS', label: 'Analitik Global', icon: ChartLineUp },
];

const AUDIT_ACTION_LABELS = {
  ALL: 'Semua Aktivitas',
  CREATE_NAZHIR_ACCOUNT: 'Buat Akun Nazhir',
  UPDATE_USER_ROLE: 'Ubah Role Pengguna',
  TOGGLE_USER_STATUS: 'Suspend / Aktifkan Akun',
  CREATE_CAMPAIGN: 'Buat Program Wakaf',
  DELETE_CAMPAIGN: 'Hapus Program Kosong',
  RECORD_EXPENSE: 'Catat Pengeluaran Kas',
  CHANGE_PASSWORD: 'Ubah Password Akun',
  CLOSE_CAMPAIGN: 'Tutup Program',
};

export function SuperAdminDashboardPage() {
  const { user: currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState('USERS');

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
  const [bannerMsg, setBannerMsg] = useState(null);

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
    let cancelled = false;
    async function loadTab() {
      setLoading(true);
      try {
        if (activeTab === 'USERS') await loadUsers();
        else if (activeTab === 'DONATIONS') await loadDonations();
        else if (activeTab === 'AUDIT') await loadAudit();
        else if (activeTab === 'ANALYTICS') await loadAnalytics();
      } catch (err) {
        if (!cancelled) {
          setBannerMsg({
            type: 'error',
            text: extractErrorMessage(err, 'Gagal memuat data Panel Super Admin'),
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
  }, [activeTab, loadUsers, loadDonations, loadAudit, loadAnalytics]);

  const handleCreateNazhir = async (form) => {
    setSubmittingModal(true);
    setModalError('');
    try {
      const created = await createNazhirAccount(form);
      setModalOpen(false);
      setBannerMsg({
        type: 'success',
        text: `Akun pengelola Nazhir untuk ${created.name} berhasil dibuat dan tercatat pada Log Audit`,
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
      title: 'Ubah Hak Akses Pengguna',
      description: `Role akun ${targetUser.name} (${targetUser.email}) akan diubah menjadi ${ROLE_LABEL[nextRole]} dan tercatat pada Log Audit`,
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
      title: nextActive ? 'Aktifkan Kembali Akun' : 'Nonaktifkan (Suspend) Akun',
      description: nextActive
        ? `Akun ${targetUser.name} (${targetUser.email}) akan kembali diizinkan masuk dan beraktivitas di Wakafin`
        : `Akun ${targetUser.name} (${targetUser.email}) akan dinonaktifkan segera dan seluruh sesi aktifnya dicabut otomatis`,
      confirmLabel: nextActive ? 'Aktifkan Akun' : 'Ya, Suspend Akun',
      variant: nextActive ? 'brand' : 'danger',
    });
  };

  const handleExecuteConfirm = async () => {
    if (!confirmState) return;
    const { type, targetUser, nextRole, nextActive } = confirmState;
    setBusyId(targetUser.id);
    setBannerMsg(null);
    try {
      if (type === 'ROLE') {
        await updateAdminUserRole(targetUser.id, nextRole);
        setBannerMsg({
          type: 'success',
          text: `Role ${targetUser.name} berhasil diubah menjadi ${ROLE_LABEL[nextRole]}`,
        });
      } else {
        await updateAdminUserStatus(targetUser.id, nextActive);
        setBannerMsg({
          type: 'success',
          text: nextActive
            ? `Akun ${targetUser.name} telah diaktifkan kembali`
            : `Akun ${targetUser.name} telah dinonaktifkan dan sesi aktifnya dicabut`,
        });
      }
      setConfirmState(null);
      await loadUsers();
    } catch (err) {
      setBannerMsg({
        type: 'error',
        text: extractErrorMessage(
          err,
          type === 'ROLE' ? 'Gagal memperbarui role pengguna' : 'Gagal mengubah status akun'
        ),
      });
      setConfirmState(null);
    } finally {
      setBusyId(null);
    }
  };

  const handleExportDonationsCsv = () => {
    if (donationsData.donations.length === 0) return;
    downloadCsv({
      filename: makeCsvFilename(`monitor-transaksi-${donationStatusFilter.toLowerCase()}`),
      columns: [
        { header: 'Order ID', accessor: 'order_id' },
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
        { header: 'Kode Sertifikat', accessor: (d) => d.certificate_code || '-' },
      ],
      rows: donationsData.donations,
    });
  };

  const handleExportAuditCsv = () => {
    if (auditData.logs.length === 0) return;
    downloadCsv({
      filename: makeCsvFilename(`log-audit-${auditActionFilter.toLowerCase()}`),
      columns: [
        { header: 'Waktu', accessor: (l) => formatDateTimeID(l.created_at) },
        { header: 'Aksi', accessor: (l) => AUDIT_ACTION_LABELS[l.action] || l.action },
        { header: 'Aktor', accessor: 'actor_name' },
        { header: 'Role', accessor: (l) => ROLE_LABEL[l.actor_role] || l.actor_role },
        { header: 'Target', accessor: 'target_type' },
        { header: 'Ringkasan', accessor: 'summary' },
      ],
      rows: auditData.logs,
    });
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
        text: extractErrorMessage(err, 'Gagal mengecek status pembayaran ke Midtrans'),
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      {/* Header Panel Super Admin */}
      <section className="rounded-xl border border-brand-border bg-surface-subtle p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold tracking-tight text-ink">
                Panel Super Admin
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full border border-brand-border bg-brand-soft px-3 py-0.5 text-xs font-semibold text-brand">
                <Crown size={14} weight="fill" aria-hidden="true" />
                Pengawas Platform
              </span>
            </div>
            <p className="mt-1 text-sm text-ink-secondary">
              Kelola akun Nazhir, awasi seluruh transaksi lintas program, dan pantau Log Audit —
              masuk sebagai <strong>{currentUser?.name}</strong>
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

      {/* Navigasi 4 Tab */}
      <div
        className="flex flex-wrap gap-2 border-b border-border pb-3"
        role="tablist"
        aria-label="Menu Panel Super Admin"
      >
        {ADMIN_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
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
              {tab.label}
            </button>
          );
        })}
      </div>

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
              <p className="text-xs text-ink-muted">Pengelola Nazhir</p>
              <p className="mt-1 font-mono text-2xl font-bold text-brand tabular-nums">
                {usersData.summary.nazhir}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4">
              <p className="text-xs text-ink-muted">Akun Nonaktif (Suspend)</p>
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
                  { key: 'SUPER_ADMIN', label: 'Super Admin' },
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
                            {u.is_active ? 'Aktif' : 'Nonaktif'}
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
                            {isSelf ? 'Akun Anda' : 'Super Admin Terlindungi'}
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
                                  Nonaktifkan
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
                Total terverifikasi lunas pada filter ini:{' '}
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
                Unduh CSV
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
                          {busyId === d.order_id ? 'Mengecek...' : 'Cek Status Midtrans'}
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
                Log Audit Aktivitas Sensitif ({auditData.total_count})
              </h2>
              <p className="text-xs text-ink-secondary">
                Rekam jejak otomatis untuk perubahan hak akses, pengeluaran kas, dan penutupan
                program
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter kategori log audit"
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
                Unduh CSV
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
              Belum ada catatan audit pada kategori ini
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
        loading={Boolean(confirmState && busyId === confirmState.targetUser?.id)}
        onConfirm={handleExecuteConfirm}
        onCancel={() => setConfirmState(null)}
      />
    </main>
  );
}
