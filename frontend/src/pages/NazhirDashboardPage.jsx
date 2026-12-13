import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowSquareOut,
  Bank,
  Plus,
  PencilSimple,
  Trash,
  ShieldCheck,
  WarningCircle,
  CheckCircle,
  Receipt,
  FlagCheckered,
  ClockCountdown,
  DownloadSimple,
  FileText,
  PaperPlaneTilt,
  Clock,
} from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext.jsx';
import {
  fetchMyCampaigns,
  createCampaign,
  updateCampaign,
  deleteCampaign,
  resubmitCampaign,
} from '../services/campaignApi.js';
import {
  createCampaignExpense,
  createCampaignMilestone,
  updateCampaignStatus,
  fetchAnalyticsSummary,
} from '../services/transparencyApi.js';
import {
  fetchMyDisbursements,
  requestCampaignDisbursement,
} from '../services/disbursementApi.js';
import { extractErrorMessage } from '../services/api.js';
import { CampaignFormModal } from '../components/nazhir/CampaignFormModal.jsx';
import { ExpenseFormModal } from '../components/nazhir/ExpenseFormModal.jsx';
import { MilestoneFormModal } from '../components/nazhir/MilestoneFormModal.jsx';
import { DeadlineActionModal } from '../components/nazhir/DeadlineActionModal.jsx';
import { DisbursementRequestModal } from '../components/nazhir/DisbursementRequestModal.jsx';
import { AnalyticsCharts } from '../components/nazhir/AnalyticsCharts.jsx';
import { ConfirmModal } from '../components/common/ConfirmModal.jsx';
import {
  DISBURSEMENT_STATUS_META,
  formatDateID,
  formatDateTimeID,
  formatRupiah,
  hitungPersen,
  ROLE_LABEL,
  STATUS_META,
} from '../utils/formatters.js';
import { downloadCsv, makeCsvFilename } from '../utils/csvExport.js';
import { getSafeExternalUrl } from '../utils/safeUrl.js';

export function NazhirDashboardPage() {
  const { user } = useAuth();
  const [campaigns, setCampaigns] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [disbursementsData, setDisbursementsData] = useState({
    summary: { total: 0, pending: 0, disbursed: 0, rejected: 0, total_disbursed_amount: 0 },
    disbursements: [],
  });
  const [loading, setLoading] = useState(true);

  const [campaignModalOpen, setCampaignModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [expenseTarget, setExpenseTarget] = useState(null);
  const [milestoneTarget, setMilestoneTarget] = useState(null);
  const [deadlineTarget, setDeadlineTarget] = useState(null);
  const [disbursementTarget, setDisbursementTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [resubmittingId, setResubmittingId] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');
  const [bannerMsg, setBannerMsg] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [list, summary, disbData] = await Promise.all([
        fetchMyCampaigns(),
        fetchAnalyticsSummary(),
        fetchMyDisbursements().catch(() => ({
          summary: { total: 0, pending: 0, disbursed: 0, rejected: 0, total_disbursed_amount: 0 },
          disbursements: [],
        })),
      ]);
      setCampaigns(list);
      setAnalytics(summary);
      setDisbursementsData(disbData);
    } catch (err) {
      setBannerMsg({
        type: 'error',
        text: extractErrorMessage(err, 'Gagal memuat data Panel Nazhir'),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSubmitCampaign = async (formData) => {
    setSubmitting(true);
    setModalError('');
    try {
      if (editing) {
        await updateCampaign(editing.id, formData);
        setBannerMsg({ type: 'success', text: 'Program wakaf berhasil diperbarui' });
      } else {
        const created = await createCampaign(formData);
        setBannerMsg({
          type: 'success',
          text:
            created?.status === 'MENUNGGU_PERSETUJUAN'
              ? 'Draf program wakaf berhasil dikirim dan menunggu persetujuan Tim Wakafin'
              : 'Program wakaf baru berhasil dibuat dan langsung ditayangkan',
        });
      }
      setCampaignModalOpen(false);
      await loadAll();
    } catch (err) {
      setModalError(extractErrorMessage(err, 'Gagal menyimpan program wakaf'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResubmitCampaign = async (item) => {
    setResubmittingId(item.id);
    setBannerMsg(null);
    try {
      await resubmitCampaign(item.id);
      setBannerMsg({
        type: 'success',
        text: `Program "${item.title}" berhasil diajukan ulang untuk persetujuan Tim Wakafin`,
      });
      await loadAll();
    } catch (err) {
      setBannerMsg({
        type: 'error',
        text: extractErrorMessage(err, 'Gagal mengajukan ulang program wakaf'),
      });
    } finally {
      setResubmittingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setBannerMsg(null);
    try {
      await deleteCampaign(deleteTarget.id);
      setBannerMsg({ type: 'success', text: `Program "${deleteTarget.title}" berhasil dihapus` });
      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      setBannerMsg({
        type: 'error',
        text: extractErrorMessage(err, 'Gagal menghapus program wakaf'),
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCampaignsCsv = () => {
    if (campaigns.length === 0) return;
    downloadCsv({
      filename: makeCsvFilename('daftar-program-wakafin'),
      columns: [
        { header: 'Judul Program', accessor: 'title' },
        { header: 'Lokasi', accessor: (c) => c.location_name || '-' },
        { header: 'Status', accessor: (c) => STATUS_META[c.status]?.label || c.status },
        { header: 'Terkumpul (Rp)', accessor: (c) => Number(c.collected_amount || 0) },
        { header: 'Target (Rp)', accessor: (c) => Number(c.target_amount || 0) },
        { header: 'Progres (%)', accessor: (c) => hitungPersen(c.collected_amount, c.target_amount) },
        { header: 'Paket Utama', accessor: 'unit_name' },
        { header: 'Harga Paket (Rp)', accessor: (c) => Number(c.unit_price || 0) },
        { header: 'Tenggat', accessor: (c) => formatDateID(c.deadline) },
      ],
      rows: campaigns,
    });
  };

  const handleSubmitExpense = async (campaignId, formData) => {
    setSubmitting(true);
    setModalError('');
    try {
      await createCampaignExpense(campaignId, formData);
      setExpenseTarget(null);
      setBannerMsg({
        type: 'success',
        text: 'Pengeluaran & nota berhasil dicatat ke Buku Kas Transparansi',
      });
      await loadAll();
    } catch (err) {
      setModalError(extractErrorMessage(err, 'Gagal mencatat pengeluaran'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitMilestone = async (campaignId, formData) => {
    setSubmitting(true);
    setModalError('');
    try {
      await createCampaignMilestone(campaignId, formData);
      setMilestoneTarget(null);
      setBannerMsg({
        type: 'success',
        text: 'Laporan perkembangan aset berhasil diterbitkan',
      });
      await loadAll();
    } catch (err) {
      setModalError(extractErrorMessage(err, 'Gagal menerbitkan laporan perkembangan aset'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitDeadline = async (campaignId, payload) => {
    setSubmitting(true);
    setModalError('');
    try {
      await updateCampaignStatus(campaignId, payload);
      setDeadlineTarget(null);
      setBannerMsg({ type: 'success', text: 'Status dan batas waktu program berhasil diperbarui' });
      await loadAll();
    } catch (err) {
      setModalError(extractErrorMessage(err, 'Gagal memperbarui status program'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitDisbursement = async (campaignId, payload) => {
    setSubmitting(true);
    setModalError('');
    try {
      await requestCampaignDisbursement(campaignId, payload);
      setDisbursementTarget(null);
      setBannerMsg({
        type: 'success',
        text: 'Pengajuan pencairan dana berhasil dikirim dan menunggu persetujuan Tim Wakafin',
      });
      await loadAll();
    } catch (err) {
      setModalError(extractErrorMessage(err, 'Gagal mengirim pengajuan pencairan dana'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <section className="rounded-lg border border-border bg-surface p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-ink">Panel Nazhir</h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand border border-brand-border">
                <ShieldCheck size={14} weight="bold" aria-hidden="true" />
                {ROLE_LABEL[user?.role] || 'Nazhir'}
              </span>
            </div>
            <p className="mt-1 text-sm text-ink-secondary">
              Kelola program wakaf, Buku Kas, laporan perkembangan aset, dan pencairan dana — masuk
              sebagai <strong>{user?.name}</strong>
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setModalError('');
              setCampaignModalOpen(true);
            }}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            <Plus size={18} weight="bold" aria-hidden="true" />
            Buat Program Wakaf
          </button>
        </div>
      </section>

      {bannerMsg && (
        <div
          role="status"
          className={`flex items-start gap-2.5 rounded-md border px-4 py-3 text-sm ${
            bannerMsg.type === 'success'
              ? 'border-brand-border bg-brand-soft text-brand'
              : 'border-red-200 bg-danger-bg text-danger'
          }`}
        >
          {bannerMsg.type === 'success' ? (
            <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
          ) : (
            <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
          )}
          <span>{bannerMsg.text}</span>
        </div>
      )}

      {!loading && <AnalyticsCharts analytics={analytics} />}

      <section className="rounded-lg border border-border bg-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-ink">Daftar Program Wakaf ({campaigns.length})</h2>
          <button
            type="button"
            onClick={handleExportCampaignsCsv}
            disabled={campaigns.length === 0}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border bg-surface px-3.5 text-xs font-semibold text-ink hover:border-brand-border hover:bg-brand-soft/40 disabled:opacity-40 cursor-pointer"
          >
            <DownloadSimple size={15} className="text-brand" aria-hidden="true" />
            Unduh Laporan (CSV)
          </button>
        </div>

        {loading ? (
          <div className="mt-5 space-y-3">
            <div className="h-20 animate-pulse rounded-md bg-surface-muted" />
            <div className="h-20 animate-pulse rounded-md bg-surface-muted" />
          </div>
        ) : campaigns.length === 0 ? (
          <p className="mt-6 text-sm text-ink-muted">
            Belum ada program wakaf. Klik <strong>Buat Program Wakaf</strong> untuk mulai membuat
          </p>
        ) : (
          <div className="mt-5 divide-y divide-border">
            {campaigns.map((item) => {
              const statusInfo = STATUS_META[item.status] || STATUS_META.PENGGALANGAN;
              const persen = hitungPersen(item.collected_amount, item.target_amount);
              const isUnapproved =
                item.status === 'MENUNGGU_PERSETUJUAN' || item.status === 'DITOLAK';

              return (
                <div key={item.id} className="flex flex-col gap-4 py-5">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusInfo.badgeClass}`}
                        >
                          {statusInfo.label}
                        </span>
                        <span className="font-mono text-xs text-ink-muted tabular-nums">
                          {persen}% · {formatRupiah(item.collected_amount)} /{' '}
                          {formatRupiah(item.target_amount)}
                        </span>
                        {Array.isArray(item.unit_packages) && item.unit_packages.length > 1 && (
                          <span className="rounded-full border border-border bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
                            {item.unit_packages.length} opsi paket
                          </span>
                        )}
                      </div>
                      <Link
                        to={`/campaigns/${item.slug}`}
                        className="mt-1 inline-flex items-center gap-1.5 font-semibold text-ink hover:text-brand hover:underline transition-colors"
                      >
                        <span>{item.title}</span>
                        <ArrowSquareOut size={14} className="shrink-0 text-brand" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>

                  {item.status === 'MENUNGGU_PERSETUJUAN' && (
                    <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-status-amber-bg/50 px-3.5 py-2.5 text-xs text-status-amber-text">
                      <Clock size={15} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
                      <span>
                        Program ini sedang ditinjau oleh Tim Wakafin sebelum tayang di halaman publik
                      </span>
                    </div>
                  )}

                  {item.status === 'DITOLAK' && (
                    <div className="rounded-lg border border-red-200 bg-danger-bg/60 px-3.5 py-3 text-xs space-y-1.5">
                      <p className="font-bold text-danger">
                        Program Perlu Revisi Sebelum Dapat Ditayangkan
                      </p>
                      <p className="text-ink">
                        {item.review_note || 'Perbaiki detail program lalu ajukan ulang'}
                      </p>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/campaigns/${item.slug}`}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-semibold text-ink hover:border-brand-border hover:text-brand transition-colors"
                    >
                      <ArrowSquareOut size={15} className="text-brand" aria-hidden="true" />
                      {isUnapproved ? 'Pratinjau Draf' : 'Lihat Detail'}
                    </Link>

                    {item.status === 'DITOLAK' && (
                      <button
                        type="button"
                        disabled={resubmittingId === item.id}
                        onClick={() => handleResubmitCampaign(item)}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-md bg-brand px-3.5 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-50 cursor-pointer"
                      >
                        <PaperPlaneTilt size={15} weight="bold" aria-hidden="true" />
                        {resubmittingId === item.id ? 'Mengajukan...' : 'Ajukan Ulang'}
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isUnapproved || Number(item.collected_amount || 0) < 10000}
                      title={
                        isUnapproved
                          ? 'Tersedia setelah program disetujui Tim Wakafin'
                          : Number(item.collected_amount || 0) < 10000
                            ? 'Belum ada dana wakaf terkumpul untuk dicairkan'
                            : 'Ajukan pencairan dana wakaf ke rekening lembaga'
                      }
                      onClick={() => {
                        setModalError('');
                        setDisbursementTarget(item);
                      }}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-status-success-border bg-status-success-bg/70 px-3 text-xs font-semibold text-status-success-text hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                    >
                      <Bank size={15} weight="bold" aria-hidden="true" />
                      Ajukan Pencairan
                    </button>

                    <button
                      type="button"
                      disabled={isUnapproved}
                      title={
                        isUnapproved
                          ? 'Tersedia setelah program disetujui Tim Wakafin'
                          : 'Catat pengeluaran dana wakaf'
                      }
                      onClick={() => {
                        setModalError('');
                        setExpenseTarget(item);
                      }}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-brand bg-brand-soft/60 px-3 text-xs font-semibold text-brand hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                    >
                      <Receipt size={15} aria-hidden="true" />
                      Catat Pengeluaran
                    </button>

                    <button
                      type="button"
                      disabled={isUnapproved}
                      title={
                        isUnapproved
                          ? 'Tersedia setelah program disetujui Tim Wakafin'
                          : 'Bagikan perkembangan aset di lapangan'
                      }
                      onClick={() => {
                        setModalError('');
                        setMilestoneTarget(item);
                      }}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-semibold text-ink hover:bg-surface-subtle disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                    >
                      <FlagCheckered size={15} aria-hidden="true" />
                      Laporkan Progres
                    </button>

                    <button
                      type="button"
                      disabled={isUnapproved}
                      title={
                        isUnapproved
                          ? 'Tersedia setelah program disetujui Tim Wakafin'
                          : 'Perpanjang batas waktu atau tutup program'
                      }
                      onClick={() => {
                        setModalError('');
                        setDeadlineTarget(item);
                      }}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-semibold text-ink hover:bg-surface-subtle disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                    >
                      <ClockCountdown size={15} aria-hidden="true" />
                      Atur Tenggat
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEditing(item);
                        setModalError('');
                        setCampaignModalOpen(true);
                      }}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-semibold text-ink-secondary hover:text-ink cursor-pointer"
                    >
                      <PencilSimple size={15} aria-hidden="true" />
                      Ubah
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-red-200 px-3 text-xs font-semibold text-danger hover:bg-danger-bg cursor-pointer"
                    >
                      <Trash size={15} aria-hidden="true" />
                      Hapus
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-lg border border-border bg-surface p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
              <Bank size={20} className="text-brand" aria-hidden="true" />
              Riwayat Pencairan Dana ({disbursementsData.disbursements.length})
            </h2>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Total telah dicairkan ke rekening resmi lembaga:{' '}
              <strong className="font-mono text-status-success-text tabular-nums">
                {formatRupiah(disbursementsData.summary?.total_disbursed_amount || 0)}
              </strong>{' '}
              · Menunggu persetujuan:{' '}
              <strong className="font-mono text-ink tabular-nums">
                {disbursementsData.summary?.pending || 0}
              </strong>
            </p>
          </div>
        </div>

        {loading ? (
          <div className="h-20 animate-pulse rounded-md bg-surface-muted" />
        ) : disbursementsData.disbursements.length === 0 ? (
          <p className="text-sm text-ink-muted">
            Belum ada pengajuan pencairan dana. Klik <strong>Ajukan Pencairan</strong> pada program
            yang sudah menghimpun dana
          </p>
        ) : (
          <div className="divide-y divide-border">
            {disbursementsData.disbursements.map((d) => {
              const statusMeta =
                DISBURSEMENT_STATUS_META[d.status] || DISBURSEMENT_STATUS_META.PENDING;
              return (
                <article
                  key={d.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="space-y-1">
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
                    <p className="text-sm font-semibold text-ink">
                      {d.campaign?.title || 'Program Wakaf'}
                    </p>
                    <p className="text-xs text-ink-secondary">{d.purpose}</p>
                    <p className="text-xs text-ink-muted">
                      Rekening tujuan: {d.bank_name} ·{' '}
                      <span className="font-mono">{d.bank_account_number}</span> a.n.{' '}
                      {d.bank_account_holder}
                    </p>
                    {d.review_note && (
                      <p
                        className={`rounded-md border px-3 py-2 text-xs ${
                          d.status === 'REJECTED'
                            ? 'border-red-200 bg-danger-bg/60 text-danger'
                            : 'border-border bg-surface-subtle text-ink-secondary'
                        }`}
                      >
                        <strong>Catatan Tim Wakafin:</strong> {d.review_note}
                      </p>
                    )}
                  </div>

                  {(() => {
                    const safeProofUrl = getSafeExternalUrl(d.transfer_proof_url);
                    return safeProofUrl ? (
                      <a
                        href={safeProofUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-md border border-brand-border bg-brand-soft px-3.5 text-xs font-semibold text-brand hover:bg-brand hover:text-white transition-colors"
                      >
                        <FileText size={15} weight="bold" aria-hidden="true" />
                        Lihat Bukti Transfer
                      </a>
                    ) : null;
                  })()}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <CampaignFormModal
        isOpen={campaignModalOpen}
        onClose={() => setCampaignModalOpen(false)}
        initialData={editing}
        onSubmit={handleSubmitCampaign}
        submitting={submitting}
        error={modalError}
      />

      <ExpenseFormModal
        isOpen={Boolean(expenseTarget)}
        onClose={() => setExpenseTarget(null)}
        campaign={expenseTarget}
        onSubmit={handleSubmitExpense}
        submitting={submitting}
        error={modalError}
      />

      <MilestoneFormModal
        isOpen={Boolean(milestoneTarget)}
        onClose={() => setMilestoneTarget(null)}
        campaign={milestoneTarget}
        onSubmit={handleSubmitMilestone}
        submitting={submitting}
        error={modalError}
      />

      <DeadlineActionModal
        isOpen={Boolean(deadlineTarget)}
        onClose={() => setDeadlineTarget(null)}
        campaign={deadlineTarget}
        onSubmit={handleSubmitDeadline}
        submitting={submitting}
        error={modalError}
      />

      <DisbursementRequestModal
        isOpen={Boolean(disbursementTarget)}
        onClose={() => setDisbursementTarget(null)}
        campaign={disbursementTarget}
        onSubmit={handleSubmitDisbursement}
        submitting={submitting}
        error={modalError}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Program Wakaf"
        description={
          deleteTarget
            ? `Program "${deleteTarget.title}" akan dihapus secara permanen. Program yang sudah memiliki wakaf masuk tidak dapat dihapus`
            : ''
        }
        confirmLabel="Ya, Hapus Program"
        variant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </main>
  );
}
