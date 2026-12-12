import { useCallback, useEffect, useState } from 'react';
import {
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
import { extractErrorMessage } from '../services/api.js';
import { CampaignFormModal } from '../components/nazhir/CampaignFormModal.jsx';
import { ExpenseFormModal } from '../components/nazhir/ExpenseFormModal.jsx';
import { MilestoneFormModal } from '../components/nazhir/MilestoneFormModal.jsx';
import { DeadlineActionModal } from '../components/nazhir/DeadlineActionModal.jsx';
import { AnalyticsCharts } from '../components/nazhir/AnalyticsCharts.jsx';
import { ConfirmModal } from '../components/common/ConfirmModal.jsx';
import { formatDateID, formatRupiah, hitungPersen, STATUS_META } from '../utils/formatters.js';
import { downloadCsv, makeCsvFilename } from '../utils/csvExport.js';

export function NazhirDashboardPage() {
  const { user } = useAuth();
  const [campaigns, setCampaigns] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const [campaignModalOpen, setCampaignModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [expenseTarget, setExpenseTarget] = useState(null);
  const [milestoneTarget, setMilestoneTarget] = useState(null);
  const [deadlineTarget, setDeadlineTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [resubmittingId, setResubmittingId] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');
  const [bannerMsg, setBannerMsg] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [list, summary] = await Promise.all([fetchMyCampaigns(), fetchAnalyticsSummary()]);
      setCampaigns(list);
      setAnalytics(summary);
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
              ? 'Draf program wakaf berhasil dikirim dan menunggu persetujuan tim pusat'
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
        text: `Program "${item.title}" berhasil diajukan ulang untuk persetujuan tim pusat`,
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
        { header: 'Unit Aset', accessor: 'unit_name' },
        { header: 'Harga Unit (Rp)', accessor: (c) => Number(c.unit_price || 0) },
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
        text: 'Progres milestone aset berhasil dipublikasikan ke Timeline',
      });
      await loadAll();
    } catch (err) {
      setModalError(extractErrorMessage(err, 'Gagal mempublikasikan milestone'));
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
      setBannerMsg({ type: 'success', text: 'Status / tenggat program berhasil diperbarui' });
      await loadAll();
    } catch (err) {
      setModalError(extractErrorMessage(err, 'Gagal memperbarui status program'));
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
              <h1 className="text-2xl font-bold tracking-tight text-ink">Panel Pengelola Nazhir</h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand border border-brand-border">
                <ShieldCheck size={14} weight="bold" aria-hidden="true" />
                Pengelola Nazhir
              </span>
            </div>
            <p className="mt-1 text-sm text-ink-secondary">
              Kelola program wakaf, Buku Kas, Timeline Aset, dan Analitik — masuk sebagai{' '}
              <strong>{user?.name}</strong>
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
            Unduh CSV
          </button>
        </div>

        {loading ? (
          <div className="mt-5 space-y-3">
            <div className="h-20 animate-pulse rounded-md bg-surface-muted" />
            <div className="h-20 animate-pulse rounded-md bg-surface-muted" />
          </div>
        ) : campaigns.length === 0 ? (
          <p className="mt-6 text-sm text-ink-muted">
            Belum ada program wakaf, klik <strong>Buat Program Wakaf</strong> untuk menambahkan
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
                      </div>
                      <p className="mt-1 font-semibold text-ink">{item.title}</p>
                    </div>
                  </div>

                  {item.status === 'MENUNGGU_PERSETUJUAN' && (
                    <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-status-amber-bg/50 px-3.5 py-2.5 text-xs text-status-amber-text">
                      <Clock size={15} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
                      <span>
                        Draf program ini sedang menunggu pemeriksaan dan persetujuan Super Admin
                        sebelum tayang di katalog publik
                      </span>
                    </div>
                  )}

                  {item.status === 'DITOLAK' && (
                    <div className="rounded-lg border border-red-200 bg-danger-bg/60 px-3.5 py-3 text-xs space-y-1.5">
                      <p className="font-bold text-danger">
                        Program Perlu Revisi Sebelum Dapat Ditayangkan
                      </p>
                      <p className="text-ink">
                        {item.review_note || 'Silakan perbaiki detail program lalu ajukan ulang'}
                      </p>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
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
                      disabled={isUnapproved}
                      title={
                        isUnapproved
                          ? 'Tersedia setelah program disetujui oleh pusat'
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
                          ? 'Tersedia setelah program disetujui oleh pusat'
                          : 'Publikasikan perkembangan aset'
                      }
                      onClick={() => {
                        setModalError('');
                        setMilestoneTarget(item);
                      }}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-semibold text-ink hover:bg-surface-subtle disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                    >
                      <FlagCheckered size={15} aria-hidden="true" />
                      Update Milestone
                    </button>

                    <button
                      type="button"
                      disabled={isUnapproved}
                      title={
                        isUnapproved
                          ? 'Tersedia setelah program disetujui oleh pusat'
                          : 'Perpanjang tenggat atau tutup program'
                      }
                      onClick={() => {
                        setModalError('');
                        setDeadlineTarget(item);
                      }}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-semibold text-ink hover:bg-surface-subtle disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                    >
                      <ClockCountdown size={15} aria-hidden="true" />
                      Tenggat / Tutup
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
                      Edit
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

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Program Wakaf"
        description={
          deleteTarget
            ? `Program "${deleteTarget.title}" akan dihapus permanen bila belum memiliki transaksi terverifikasi`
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
