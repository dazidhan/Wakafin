import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bank,
  Buildings,
  CheckCircle,
  Clock,
  FileText,
  SealCheck,
  ShieldCheck,
  UploadSimple,
  WarningCircle,
} from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext.jsx';
import {
  fetchMyNazhirApplications,
  submitNazhirApplication,
  fetchLegalDocumentSignedUrl,
} from '../services/nazhirApplicationApi.js';
import { extractErrorMessage } from '../services/api.js';
import {
  APPLICATION_STATUS_META,
  formatDateTimeID,
  NAZHIR_ORG_TYPE_LABEL,
} from '../utils/formatters.js';
import { INDONESIA_PROVINCES } from '../utils/provinces.js';
import { getSafeExternalUrl } from '../utils/safeUrl.js';

const INITIAL_FORM = {
  organization_name: '',
  organization_type: 'DKM_MASJID',
  legal_number: '',
  province: 'DKI Jakarta',
  city: '',
  address: '',
  phone: '',
  profile_summary: '',
  bank_name: '',
  bank_account_number: '',
  bank_account_holder: '',
  integrity_accepted: false,
};

export function NazhirApplicationPage() {
  const { user, refreshMe } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({ latest: null, applications: [] });
  const [form, setForm] = useState(INITIAL_FORM);
  const [docFile, setDocFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [openingDoc, setOpeningDoc] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const isAlreadyManager = user?.role === 'NAZHIR' || user?.role === 'SUPER_ADMIN';

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchMyNazhirApplications();
      setData(res);
      if (res.latest?.status === 'APPROVED' && user?.role === 'WAKIF') {
        await refreshMe();
      }
      if (res.latest?.status === 'REJECTED') {
        setForm({
          organization_name: res.latest.organization_name || '',
          organization_type: res.latest.organization_type || 'DKM_MASJID',
          legal_number: res.latest.legal_number || '',
          province: res.latest.province || 'DKI Jakarta',
          city: res.latest.city || '',
          address: res.latest.address || '',
          phone: res.latest.phone || '',
          profile_summary: res.latest.profile_summary || '',
          bank_name: res.latest.bank_name || '',
          bank_account_number: res.latest.bank_account_number || '',
          bank_account_holder: res.latest.bank_account_holder || '',
          integrity_accepted: false,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: extractErrorMessage(err, 'Gagal memuat riwayat pengajuan Nazhir'),
      });
    } finally {
      setLoading(false);
    }
  }, [refreshMe, user?.role]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleOpenLegalDoc = async (applicationId) => {
    setOpeningDoc(true);
    setFeedback(null);
    try {
      const docData = await fetchLegalDocumentSignedUrl(applicationId);
      const safeUrl = getSafeExternalUrl(docData?.url);
      if (!safeUrl) {
        throw new Error('Tautan dokumen tidak valid');
      }
      window.open(safeUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: extractErrorMessage(err, 'Gagal membuka dokumen legalitas terunggah'),
      });
    } finally {
      setOpeningDoc(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);

    if (!docFile) {
      setFeedback({
        type: 'error',
        text: 'Unggah dokumen legalitas lembaga terlebih dahulu (format JPG, PNG, WEBP, atau PDF)',
      });
      return;
    }

    if (!form.integrity_accepted) {
      setFeedback({
        type: 'error',
        text: 'Anda wajib menyetujui Komitmen Amanah Nazhir sebelum mengirim pengajuan',
      });
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('organization_name', form.organization_name.trim());
      fd.append('organization_type', form.organization_type);
      fd.append('legal_number', form.legal_number.trim());
      fd.append('province', form.province);
      fd.append('city', form.city.trim());
      fd.append('address', form.address.trim());
      fd.append('phone', form.phone.trim());
      fd.append('profile_summary', form.profile_summary.trim());
      fd.append('bank_name', form.bank_name.trim());
      fd.append('bank_account_number', form.bank_account_number.trim());
      fd.append('bank_account_holder', form.bank_account_holder.trim());
      fd.append('integrity_accepted', 'true');
      fd.append('legal_document', docFile);

      await submitNazhirApplication(fd);
      setDocFile(null);
      setFeedback({
        type: 'success',
        text: 'Pengajuan lembaga Anda telah dikirim dan sedang menunggu verifikasi Tim Wakafin',
      });
      await loadHistory();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: extractErrorMessage(err, 'Gagal mengirim pengajuan Nazhir'),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const latest = data.latest;
  const hasPending = latest?.status === 'PENDING';

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <Link
        to="/dashboard"
        className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Kembali ke Wakaf Saya
      </Link>

      {/* Header */}
      <section className="rounded-2xl border border-brand-border bg-surface-subtle p-6 sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-3 py-1 text-xs font-semibold text-brand">
          <ShieldCheck size={14} weight="bold" aria-hidden="true" />
          Pendaftaran Lembaga Nazhir
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
          Ajukan Lembaga Menjadi Nazhir Terverifikasi
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-secondary">
          Kami memverifikasi legalitas setiap masjid dan yayasan demi menjaga amanah dana wakaf—tanpa
          meminta KTP pribadi
        </p>
      </section>

      {feedback && (
        <div
          role="status"
          className={`flex items-start gap-2.5 rounded-xl border px-4 py-3.5 text-sm ${
            feedback.type === 'success'
              ? 'border-status-success-border bg-status-success-bg text-status-success-text'
              : 'border-red-200 bg-danger-bg text-danger'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
          ) : (
            <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-4 rounded-2xl border border-border bg-surface p-6">
          <div className="h-6 w-56 animate-pulse rounded bg-surface-muted" />
          <div className="h-40 w-full animate-pulse rounded-xl bg-surface-muted" />
        </div>
      ) : isAlreadyManager ? (
        <section className="rounded-2xl border border-status-success-border bg-surface p-6 sm:p-8 space-y-4">
          <div className="flex items-start gap-3">
            <SealCheck
              size={30}
              weight="fill"
              className="shrink-0 text-status-success-text"
              aria-hidden="true"
            />
            <div>
              <span className="inline-flex rounded-full border border-status-success-border bg-status-success-bg px-3 py-0.5 text-xs font-semibold text-status-success-text">
                Akun Nazhir Aktif
              </span>
              <h2 className="mt-2 text-xl font-bold text-ink">
                Akun Anda Sudah Terdaftar sebagai Nazhir
              </h2>
              <p className="mt-1 text-sm text-ink-secondary">
                Anda kini dapat membuat program wakaf, mencatat Buku Kas, dan membagikan perkembangan
                lapangan melalui Panel Nazhir
              </p>
            </div>
          </div>

          <div className="pt-2">
            <Link
              to="/nazhir"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover transition-colors"
            >
              Buka Panel Nazhir
              <ArrowRight size={16} weight="bold" aria-hidden="true" />
            </Link>
          </div>
        </section>
      ) : (
        <>
          {/* Status Pengajuan Terkini */}
          {latest && (
            <section
              className={`rounded-2xl border p-6 space-y-3 ${
                latest.status === 'PENDING'
                  ? 'border-amber-200 bg-status-amber-bg/60'
                  : latest.status === 'REJECTED'
                    ? 'border-red-200 bg-danger-bg/60'
                    : 'border-status-success-border bg-status-success-bg/60'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {latest.status === 'PENDING' ? (
                    <Clock size={20} weight="fill" className="text-status-amber-text" aria-hidden="true" />
                  ) : (
                    <WarningCircle size={20} weight="fill" className="text-danger" aria-hidden="true" />
                  )}
                  <h2 className="text-base font-bold text-ink">
                    Status Pengajuan Terkini: {latest.organization_name}
                  </h2>
                </div>
                <span
                  className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                    (APPLICATION_STATUS_META[latest.status] || APPLICATION_STATUS_META.PENDING)
                      .badgeClass
                  }`}
                >
                  {(APPLICATION_STATUS_META[latest.status] || APPLICATION_STATUS_META.PENDING).label}
                </span>
              </div>

              <p className="text-xs text-ink-secondary">
                {NAZHIR_ORG_TYPE_LABEL[latest.organization_type] || latest.organization_type} · No.
                Legalitas <span className="font-mono font-semibold">{latest.legal_number}</span> ·
                Dikirim {formatDateTimeID(latest.created_at)}
              </p>

              {latest.bank_name && (
                <p className="inline-flex items-center gap-1.5 text-xs text-ink-secondary">
                  <Bank size={14} className="shrink-0 text-brand" aria-hidden="true" />
                  <span>
                    Rekening Lembaga: <strong>{latest.bank_name}</strong> ·{' '}
                    <span className="font-mono font-semibold">{latest.bank_account_number}</span>{' '}
                    a.n. {latest.bank_account_holder}
                  </span>
                </p>
              )}

              {latest.status === 'PENDING' && (
                <p className="text-sm text-ink-secondary">
                  Tim Wakafin sedang memeriksa dokumen legalitas lembaga Anda. Setelah disetujui,
                  akun Anda otomatis aktif sebagai Nazhir
                </p>
              )}

              {latest.status === 'REJECTED' && (
                <div className="rounded-xl border border-red-200 bg-surface p-4 text-sm">
                  <p className="text-xs font-bold uppercase tracking-wider text-danger">
                    Catatan Revisi dari Tim Wakafin
                  </p>
                  <p className="mt-1 text-ink">{latest.review_note}</p>
                  <p className="mt-2 text-xs text-ink-muted">
                    Perbaiki data atau unggah ulang dokumen legalitas pada formulir di bawah
                  </p>
                </div>
              )}

              {latest.has_legal_document && (
                <div>
                  <button
                    type="button"
                    disabled={openingDoc}
                    onClick={() => handleOpenLegalDoc(latest.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline disabled:opacity-50 cursor-pointer"
                  >
                    <FileText size={15} aria-hidden="true" />
                    {openingDoc ? 'Membuka Dokumen...' : 'Lihat Dokumen Legalitas Terunggah'}
                  </button>
                </div>
              )}
            </section>
          )}

          {/* Form Pengajuan (tampil jika belum ada pengajuan PENDING) */}
          {!hasPending && (
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-border bg-surface p-6 sm:p-8 space-y-5"
            >
              <div className="flex items-center gap-2 border-b border-border pb-4">
                <Buildings size={20} className="text-brand" aria-hidden="true" />
                <h2 className="text-lg font-bold text-ink">
                  {latest?.status === 'REJECTED'
                    ? 'Formulir Pengajuan Ulang Lembaga Nazhir'
                    : 'Formulir Pendaftaran Lembaga Nazhir'}
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="org-name"
                    className="block text-xs font-semibold text-ink-secondary"
                  >
                    Nama Lembaga / DKM / Yayasan
                  </label>
                  <input
                    id="org-name"
                    type="text"
                    required
                    minLength={3}
                    maxLength={160}
                    value={form.organization_name}
                    onChange={(e) => setForm((p) => ({ ...p, organization_name: e.target.value }))}
                    placeholder="Contoh: DKM Masjid Al-Hidayah Sleman"
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="org-type"
                    className="block text-xs font-semibold text-ink-secondary"
                  >
                    Kategori Lembaga
                  </label>
                  <select
                    id="org-type"
                    value={form.organization_type}
                    onChange={(e) => setForm((p) => ({ ...p, organization_type: e.target.value }))}
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                  >
                    <option value="DKM_MASJID">DKM / Masjid</option>
                    <option value="YAYASAN">Yayasan Sosial / Pendidikan</option>
                    <option value="LEMBAGA_WAKAF">Lembaga Wakaf Terdaftar</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="legal-number"
                    className="block text-xs font-semibold text-ink-secondary"
                  >
                    Nomor SK / Akta / Legalitas Lembaga
                  </label>
                  <input
                    id="legal-number"
                    type="text"
                    required
                    minLength={4}
                    maxLength={120}
                    value={form.legal_number}
                    onChange={(e) => setForm((p) => ({ ...p, legal_number: e.target.value }))}
                    placeholder="Contoh: SK-DKM/042/KUA-SLM/XI/2026"
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-surface px-3.5 font-mono text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="org-province"
                    className="block text-xs font-semibold text-ink-secondary"
                  >
                    Provinsi
                  </label>
                  <select
                    id="org-province"
                    value={form.province}
                    onChange={(e) => setForm((p) => ({ ...p, province: e.target.value }))}
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                  >
                    {INDONESIA_PROVINCES.map((prov) => (
                      <option key={prov} value={prov}>
                        {prov}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="org-city"
                    className="block text-xs font-semibold text-ink-secondary"
                  >
                    Kota / Kabupaten
                  </label>
                  <input
                    id="org-city"
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={form.city}
                    onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                    placeholder="Contoh: Kabupaten Sleman"
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="org-phone"
                    className="block text-xs font-semibold text-ink-secondary"
                  >
                    Nomor Telepon / WhatsApp Resmi Lembaga
                  </label>
                  <input
                    id="org-phone"
                    type="tel"
                    required
                    minLength={8}
                    maxLength={40}
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="Contoh: 0812-3456-7890"
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="org-address"
                    className="block text-xs font-semibold text-ink-secondary"
                  >
                    Alamat Lengkap Sekretariat / Masjid
                  </label>
                  <textarea
                    id="org-address"
                    rows={2}
                    required
                    minLength={10}
                    maxLength={500}
                    value={form.address}
                    onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                    placeholder="Tuliskan alamat lengkap sekretariat atau lokasi fasilitas lembaga Anda"
                    className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="org-summary"
                    className="block text-xs font-semibold text-ink-secondary"
                  >
                    Profil Singkat &amp; Fokus Pengelolaan Wakaf
                  </label>
                  <textarea
                    id="org-summary"
                    rows={3}
                    required
                    minLength={20}
                    maxLength={1000}
                    value={form.profile_summary}
                    onChange={(e) => setForm((p) => ({ ...p, profile_summary: e.target.value }))}
                    placeholder="Jelaskan profil singkat lembaga, jamaah atau penerima manfaat yang didampingi, serta jenis aset wakaf yang direncanakan"
                    className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                  />
                </div>

                <div className="sm:col-span-2 rounded-xl border border-border bg-surface-subtle p-4 space-y-3">
                  <div className="flex items-start gap-2">
                    <Bank size={18} weight="bold" className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-bold text-ink">
                        Rekening Resmi Lembaga (Tujuan Pencairan Dana Wakaf)
                      </p>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        Gunakan rekening atas nama lembaga/masjid/yayasan resmi, bukan rekening
                        pribadi
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="org-bank-name"
                        className="block text-xs font-semibold text-ink-secondary"
                      >
                        Nama Bank
                      </label>
                      <input
                        id="org-bank-name"
                        type="text"
                        required
                        minLength={3}
                        maxLength={100}
                        value={form.bank_name}
                        onChange={(e) => setForm((p) => ({ ...p, bank_name: e.target.value }))}
                        placeholder="Contoh: Bank Syariah Indonesia (BSI)"
                        className="mt-1 min-h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="org-bank-num"
                        className="block text-xs font-semibold text-ink-secondary"
                      >
                        Nomor Rekening Lembaga
                      </label>
                      <input
                        id="org-bank-num"
                        type="text"
                        required
                        minLength={6}
                        maxLength={60}
                        value={form.bank_account_number}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, bank_account_number: e.target.value }))
                        }
                        placeholder="Contoh: 7189004412"
                        className="mt-1 min-h-11 w-full rounded-xl border border-border bg-surface px-3.5 font-mono text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="org-bank-holder"
                        className="block text-xs font-semibold text-ink-secondary"
                      >
                        Nama Pemilik Rekening (Atas Nama Lembaga)
                      </label>
                      <input
                        id="org-bank-holder"
                        type="text"
                        required
                        minLength={3}
                        maxLength={160}
                        value={form.bank_account_holder}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, bank_account_holder: e.target.value }))
                        }
                        placeholder="Contoh: DKM Masjid Al-Hidayah Sleman"
                        className="mt-1 min-h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                      />
                    </div>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="legal-doc-file"
                    className="block text-xs font-semibold text-ink-secondary"
                  >
                    Dokumen Legalitas Lembaga (SK DKM / Akta Yayasan / SK Nazhir BWI)
                  </label>
                  <div className="mt-1.5 rounded-xl border border-dashed border-brand-border bg-surface-subtle p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-2.5 text-xs text-ink-secondary">
                        <UploadSimple size={18} className="shrink-0 text-brand" aria-hidden="true" />
                        <span>
                          {docFile
                            ? `${docFile.name} (${Math.round(docFile.size / 1024)} KB)`
                            : 'Unggah foto atau scan dokumen (JPG, PNG, WEBP, atau PDF, maks. 5 MB). Jangan unggah KTP pribadi'}
                        </span>
                      </div>
                      <label
                        htmlFor="legal-doc-file"
                        className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface px-3.5 text-xs font-semibold text-ink hover:border-brand-border hover:bg-brand-soft/40 cursor-pointer"
                      >
                        Pilih Berkas
                      </label>
                    </div>
                    <input
                      id="legal-doc-file"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                      className="sr-only"
                    />
                  </div>
                </div>
              </div>

              {/* Pakta Integritas Amanah */}
              <div className="rounded-xl border border-brand-border bg-brand-soft/50 p-4">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.integrity_accepted}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, integrity_accepted: e.target.checked }))
                    }
                    className="mt-1 h-4 w-4 rounded border-brand-border text-brand focus:ring-brand"
                  />
                  <span className="text-xs leading-relaxed text-ink">
                    <strong>Komitmen Amanah Nazhir:</strong> Saya menyatakan data dan dokumen
                    lembaga di atas benar. Saya berkomitmen menyalurkan 100% dana wakaf sesuai
                    peruntukan, melampirkan nota resmi di Buku Kas, dan melaporkan perkembangan aset
                    secara terbuka
                  </span>
                </label>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-hover active:scale-[0.98] disabled:opacity-50 transition-all cursor-pointer"
                >
                  <ShieldCheck size={17} weight="bold" aria-hidden="true" />
                  {submitting ? 'Mengirim Pengajuan...' : 'Kirim Pengajuan Nazhir'}
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </main>
  );
}
