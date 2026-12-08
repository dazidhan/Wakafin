import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, CheckCircle, FolderOpen, Info } from '@phosphor-icons/react';
import { MOCK_CAMPAIGNS } from '../mocks/mockData.js';
import { fetchCampaigns } from '../services/campaignApi.js';
import { CampaignCard, CampaignCardSkeleton } from '../components/campaign/CampaignCard.jsx';
import { formatRupiah } from '../utils/formatters.js';

const STATUS_FILTERS = [
  { key: 'ALL', label: 'Semua Program' },
  { key: 'PENGGALANGAN', label: 'Penggalangan' },
  { key: 'TERDANAI', label: 'Pengadaan Aset' },
  { key: 'AKTIF', label: 'Aset Aktif' },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Pilih Unit Aset',
    desc: 'Hitung kontribusi wakaf Anda dalam satuan fisik yang jelas, seperti sak semen atau meter pengeboran.',
  },
  {
    step: '02',
    title: 'Ikrar Wakaf Digital',
    desc: 'Setujui lafaz ikrar wakaf secara sadar saat checkout, lalu selesaikan pembayaran melalui Midtrans.',
  },
  {
    step: '03',
    title: 'Sertifikat & Verifikasi QR',
    desc: 'Sistem menerbitkan Sertifikat Ikrar Wakaf Digital otomatis yang dapat diverifikasi publik lewat QR Code.',
  },
  {
    step: '04',
    title: 'Pantau Kas & Fisik Aset',
    desc: 'Ikuti Buku Kas masuk-keluar beserta nota belanja dan foto progres aset hingga resmi beroperasi.',
  },
];

export function HomePage() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usingMock, setUsingMock] = useState(false);
  const [activeStatus, setActiveStatus] = useState('ALL');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const list = await fetchCampaigns();
        if (!cancelled) {
          setCampaigns(list);
          setUsingMock(false);
        }
      } catch {
        if (!cancelled) {
          setCampaigns(MOCK_CAMPAIGNS);
          setUsingMock(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredCampaigns = useMemo(() => {
    if (activeStatus === 'ALL') return campaigns;
    return campaigns.filter((item) => item.status === activeStatus);
  }, [campaigns, activeStatus]);

  const totalTerkumpul = useMemo(
    () => campaigns.reduce((sum, item) => sum + Number(item.collected_amount || 0), 0),
    [campaigns]
  );

  return (
    <main>
      <section className="border-b border-border bg-surface">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 pt-10 pb-14 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:pt-14 lg:pb-16">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
              Wakaf Melalui Uang · Khusus Nazhir Lokal
            </p>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl lg:text-5xl leading-[1.12]">
              Wakaf terukur, akad jelas, aset terpantau.
            </h1>
            <p className="mt-4 max-w-[54ch] text-base leading-relaxed text-ink-secondary">
              Salurkan patungan pengadaan aset fisik kekal dengan Sertifikat Ikrar QR dan Buku Kas
              transparan hingga aset beroperasi.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href="#program"
                className="inline-flex min-h-11 items-center gap-2 rounded-md bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover active:scale-[0.98] transition-all whitespace-nowrap"
              >
                Jelajahi Program
                <ArrowDown size={16} weight="bold" aria-hidden="true" />
              </a>
              <a
                href="#cara-kerja"
                className="inline-flex min-h-11 items-center rounded-md border border-border bg-surface px-5 text-sm font-semibold text-ink hover:bg-surface-subtle transition-colors whitespace-nowrap"
              >
                Cara Kerja Wakaf
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-lg border border-border bg-surface-subtle">
              <img
                src="https://picsum.photos/seed/wakafin-hero-aset/1280/800"
                alt="Ilustrasi fasilitas aset wakaf masyarakat"
                className="aspect-[16/10] w-full object-cover"
              />
              <div className="grid grid-cols-2 divide-x divide-border border-t border-border bg-surface px-4 py-3.5">
                <div className="pr-4">
                  <p className="text-xs text-ink-muted">
                    Dana Wakaf Terhimpun {usingMock ? '(Preview)' : ''}
                  </p>
                  <p className="mt-0.5 font-mono text-base font-bold text-ink tabular-nums sm:text-lg">
                    {formatRupiah(totalTerkumpul)}
                  </p>
                </div>
                <div className="pl-4">
                  <p className="text-xs text-ink-muted">Transparansi Siklus Aset</p>
                  <p className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
                    <CheckCircle size={16} weight="fill" aria-hidden="true" />
                    Buku Kas &amp; QR Publik
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="program" className="bg-surface-subtle py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                Program Wakaf Aset Fisik
              </h2>
              <p className="mt-1.5 text-sm text-ink-secondary">
                Pilih program yang sedang menghimpun dana atau pantau aset yang sudah berjalan.
              </p>
            </div>

            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter status program">
              {STATUS_FILTERS.map((filter) => {
                const isActive = activeStatus === filter.key;
                return (
                  <button
                    key={filter.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveStatus(filter.key)}
                    className={`min-h-10 rounded-md px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-brand text-white'
                        : 'border border-border bg-surface text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </div>
          </div>

          {usingMock && (
            <div className="mt-5 flex items-center gap-2 rounded-md border border-border bg-surface px-4 py-2.5 text-xs text-ink-secondary">
              <Info size={16} className="shrink-0 text-brand" aria-hidden="true" />
              <span>
                Menampilkan data contoh lokal karena server Backend API belum dijalankan di{' '}
                <code className="font-mono">localhost:5000</code>.
              </span>
            </div>
          )}

          {loading ? (
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              <CampaignCardSkeleton />
              <CampaignCardSkeleton />
              <CampaignCardSkeleton />
            </div>
          ) : filteredCampaigns.length === 0 ? (
            <div className="mt-8 rounded-lg border border-border bg-surface p-12 text-center">
              <FolderOpen size={36} className="mx-auto text-ink-muted" aria-hidden="true" />
              <p className="mt-3 text-base font-semibold text-ink">
                Belum ada program pada fase ini
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                Silakan pilih filter status lain untuk melihat seluruh program wakaf.
              </p>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredCampaigns.map((campaign) => (
                <CampaignCard key={campaign.id} campaign={campaign} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section id="cara-kerja" className="border-t border-border bg-surface py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Bagaimana Wakaf Melalui Uang Bekerja di Wakafin
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              Berbeda dari donasi biasa yang berhenti di 100%, setiap rupiah di Wakafin dilacak
              hingga menjadi aset fisik yang utuh dan bermanfaat bagi masyarakat.
            </p>
          </div>

          <ol className="mt-10 grid grid-cols-1 divide-y divide-border rounded-lg border border-border md:grid-cols-2 md:divide-y-0 lg:grid-cols-4 lg:divide-x">
            {WORKFLOW_STEPS.map((item) => (
              <li key={item.step} className="p-6">
                <span className="font-mono text-sm font-semibold text-brand">{item.step}</span>
                <h3 className="mt-2 text-base font-bold text-ink">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{item.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </main>
  );
}
