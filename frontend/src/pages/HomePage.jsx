import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Coins,
  FolderOpen,
  Info,
  MagnifyingGlass,
  MapPin,
  ShieldCheck,
  Sparkle,
  X,
} from '@phosphor-icons/react';
import { MOCK_CAMPAIGNS } from '../mocks/mockData.js';
import { fetchCampaigns, fetchPublicPrayers } from '../services/campaignApi.js';
import { HeroMomentArch } from '../components/home/HeroMomentArch.jsx';
import { HeroSpotlightSlider } from '../components/home/HeroSpotlightSlider.jsx';
import { WhyWakafinBento } from '../components/home/WhyWakafinBento.jsx';
import { WakifTestimonialSlider } from '../components/home/WakifTestimonialSlider.jsx';
import { CampaignCard, CampaignCardSkeleton } from '../components/campaign/CampaignCard.jsx';
import { formatRupiah } from '../utils/formatters.js';

const STATUS_FILTERS = [
  { key: 'ALL', label: 'Semua Program' },
  { key: 'PENGGALANGAN', label: 'Sedang Berjalan' },
  { key: 'TERDANAI', label: 'Tahap Pengadaan' },
  { key: 'AKTIF', label: 'Aset Beroperasi' },
];

const WAKIF_STORIES = [
  {
    initials: 'AF',
    name: 'Ahmad Fauzi',
    city: 'Bandung, Jawa Barat',
    program: 'Wakaf Sumur Bor Air Bersih',
    quote:
      'Semoga setiap tetes air bersih yang mengalir untuk warga desa menjadi amal jariyah yang tidak terputus bagi orang tua kami, senang sekali sekarang bisa ikut berwakaf mulai sepuluh ribu dan langsung melihat perkembangan pembangunannya',
    featured: true,
  },
  {
    initials: 'SR',
    name: 'Siti Rahmawati',
    city: 'Tangerang Selatan, Banten',
    program: 'Wakaf Karpet Musholla Al-Falah',
    quote:
      'Prosesnya menenangkan karena ada lafaz ikrar sebelum bayar dan bisa memilih tampil sebagai Hamba Allah sementara sertifikat aslinya tetap tersimpan rapi',
  },
  {
    initials: 'NH',
    name: 'Nurul Hidayah',
    city: 'Surabaya, Jawa Timur',
    program: 'Wakaf Perpustakaan Madrasah',
    quote:
      'Melihat foto santri mulai membaca di perpustakaan yang ikut kami bangun membuat hati tenang, bukti belanja dan laporannya sangat mudah dipahami',
  },
  {
    initials: 'RP',
    name: 'Ridwan Pratama',
    city: 'Sleman, DI Yogyakarta',
    program: 'Wakaf Sumur Bor Air Bersih',
    quote:
      'Bismillah, semoga fasilitas yang terbangun membawa keberkahan bagi jamaah dan terjaga manfaatnya sampai bertahun-tahun ke depan',
  },
];

function getInitials(name) {
  const parts = String(name || 'W')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'WK';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function HomePage() {
  const [campaigns, setCampaigns] = useState([]);
  const [publicPrayers, setPublicPrayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usingMock, setUsingMock] = useState(false);
  const [activeStatus, setActiveStatus] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const [list, prayers] = await Promise.all([
          fetchCampaigns(),
          fetchPublicPrayers(6).catch(() => []),
        ]);
        if (!cancelled) {
          setCampaigns(list);
          setPublicPrayers(prayers);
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
    const q = searchQuery.trim().toLowerCase();
    return campaigns.filter((item) => {
      if (activeStatus !== 'ALL' && item.status !== activeStatus) return false;
      if (!q) return true;
      const haystack = [item.title, item.location_name, item.description]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [campaigns, activeStatus, searchQuery]);

  const totalTerkumpul = useMemo(
    () => campaigns.reduce((sum, item) => sum + Number(item.collected_amount || 0), 0),
    [campaigns]
  );

  const totalWakifCount = useMemo(
    () => campaigns.reduce((sum, item) => sum + Number(item.wakif_count || 0), 0),
    [campaigns]
  );

  const uniqueRegionsCount = useMemo(() => {
    const regions = new Set(
      campaigns
        .map((c) => c.location_name)
        .filter(Boolean)
    );
    return regions.size || campaigns.length;
  }, [campaigns]);

  const displayStories = useMemo(() => {
    const liveStories = publicPrayers.map((p) => ({
      id: p.id,
      initials: getInitials(p.wakif_name),
      name: p.wakif_name,
      city: [p.city, p.province].filter(Boolean).join(', ') || 'Indonesia',
      program: p.campaign_title,
      campaignSlug: p.campaign_slug,
      quote: p.prayer_note,
      paidAt: p.paid_at,
    }));

    if (liveStories.length >= 6) {
      return liveStories.slice(0, 6);
    }

    const seenQuotes = new Set(liveStories.map((s) => s.quote));
    const padded = [...liveStories];
    for (const fallback of WAKIF_STORIES) {
      if (padded.length >= 6) break;
      if (!seenQuotes.has(fallback.quote)) {
        padded.push({
          id: `fallback-${fallback.name}`,
          campaignSlug: null,
          paidAt: null,
          ...fallback,
        });
      }
    }
    return padded;
  }, [publicPrayers]);

  return (
    <main>
      {/* 1. Hero Utama: Momen Kebaikan (Staggered Photo Arch) */}
      <HeroMomentArch />

      {/* 2. Baris Pencapaian Nyata (4 Metrik Live Database) */}
      <section className="bg-surface-subtle py-7 sm:py-9" aria-label="Pencapaian Nyata Wakafin">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-5 rounded-3xl bg-surface p-5 sm:p-7 shadow-[var(--shadow-soft)] ring-1 ring-border/50 lg:grid-cols-4 lg:divide-x lg:divide-border/60">
            <div className="lg:pr-6">
              <div className="flex items-center gap-2 text-xs font-medium text-ink-muted">
                <Coins size={17} weight="duotone" className="text-brand" aria-hidden="true" />
                <span>Dana Wakaf Terhimpun</span>
              </div>
              <p className="mt-2 font-display text-2xl font-bold text-brand tabular-nums sm:text-[28px]">
                {formatRupiah(totalTerkumpul)}
              </p>
            </div>

            <div className="lg:px-6">
              <div className="flex items-center gap-2 text-xs font-medium text-ink-muted">
                <Sparkle size={17} weight="duotone" className="text-brand" aria-hidden="true" />
                <span>Program Aset Fisik</span>
              </div>
              <p className="mt-2 font-display text-2xl font-bold text-ink tabular-nums sm:text-[28px]">
                {campaigns.length} Program
              </p>
            </div>

            <div className="lg:px-6">
              <div className="flex items-center gap-2 text-xs font-medium text-ink-muted">
                <MapPin size={17} weight="duotone" className="text-brand" aria-hidden="true" />
                <span>Sebaran Wilayah</span>
              </div>
              <p className="mt-2 font-display text-2xl font-bold text-ink tabular-nums sm:text-[28px]">
                {uniqueRegionsCount} Wilayah
              </p>
            </div>

            <div className="lg:pl-6">
              <div className="flex items-center gap-2 text-xs font-medium text-ink-muted">
                <ShieldCheck size={17} weight="duotone" className="text-status-success-text" aria-hidden="true" />
                <span>Komitmen Laporan</span>
              </div>
              <p className="mt-2 font-display text-2xl font-bold text-status-success-text tabular-nums sm:text-[28px]">
                100% Terbuka
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Sorotan Program Berjalan (Continuous Auto-Scroll Center-Peek Slider) */}
      <HeroSpotlightSlider campaigns={campaigns} loading={loading} />

      {/* 4. Katalog Program Wakaf */}
      <section id="program" className="bg-surface-subtle py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-3xl font-bold tracking-tight text-ink sm:text-[34px] leading-tight">
                Program Pilihan untuk Anda
              </h2>
              <p className="mt-2 max-w-[54ch] text-base text-ink-secondary">
                Pilih kebaikan yang ingin Anda titipkan hari ini, ringan mulai Rp 10.000 atau pilih
                paket aset yang tersedia
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:items-end">
              <div className="relative w-full sm:w-80">
                <MagnifyingGlass
                  size={16}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari judul atau lokasi program"
                  aria-label="Cari program wakaf berdasarkan judul atau lokasi"
                  className="min-h-11 w-full rounded-full border border-border/80 bg-surface pl-11 pr-9 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15 transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Bersihkan kata kunci pencarian"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                )}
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
                      className={`min-h-10 rounded-full px-4 text-xs font-semibold transition-all cursor-pointer ${
                        isActive
                          ? 'bg-brand text-white shadow-xs'
                          : 'bg-surface text-ink-secondary ring-1 ring-border/70 hover:text-ink hover:bg-surface-muted/70'
                      }`}
                    >
                      {filter.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {usingMock && (
            <div className="mt-5 flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-xs text-ink-secondary">
              <Info size={16} className="shrink-0 text-brand" aria-hidden="true" />
              <span>
                Koneksi ke server sedang terganggu, menampilkan arsip program sementara hingga
                koneksi kembali pulih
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
            <div className="mt-8 rounded-2xl border border-border bg-surface p-12 text-center">
              <FolderOpen size={36} className="mx-auto text-ink-muted" aria-hidden="true" />
              <p className="mt-3 text-base font-semibold text-ink">
                {searchQuery.trim()
                  ? `Tidak ada program yang cocok dengan "${searchQuery.trim()}"`
                  : 'Belum ada program pada kategori ini'}
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                Silakan ubah kata kunci atau pilih kategori lain untuk melihat seluruh program wakaf
              </p>
              {(searchQuery.trim() || activeStatus !== 'ALL') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveStatus('ALL');
                  }}
                  className="mt-4 inline-flex min-h-10 items-center rounded-full border border-brand-border bg-brand-soft px-4 text-xs font-semibold text-brand hover:bg-brand hover:text-white transition-colors cursor-pointer"
                >
                  Tampilkan Semua Program
                </button>
              )}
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

      {/* 5. Mengapa Berwakaf di Wakafin (Asymmetric 6-Card Bento Grid) */}
      <WhyWakafinBento />

      {/* 6. Cerita & Doa Para Wakif (Speech-Bubble Auto-Slider) */}
      <WakifTestimonialSlider stories={displayStories} totalWakifCount={totalWakifCount} />

      {/* 7. Warm Editorial CTA Banner */}
      <section className="bg-surface py-12 sm:py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-brand-soft p-7 sm:p-10 shadow-[var(--shadow-soft)] ring-1 ring-brand-border/60 lg:flex lg:items-center lg:justify-between lg:gap-8">
            <div className="max-w-xl">
              <h2 className="text-3xl font-bold tracking-tight text-ink sm:text-[34px] leading-tight">
                Kebaikan besar selalu berawal dari satu langkah ringan
              </h2>
              <p className="mt-3 text-base leading-relaxed text-ink-secondary">
                Mulai patungan wakaf dari Rp 10.000, terima sertifikat resmi secara instan, dan
                ikuti perkembangan manfaat asetnya bersama ribuan saudara kita
              </p>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3 lg:mt-0 lg:shrink-0">
              <a
                href="#program"
                className="inline-flex min-h-12 items-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-hover active:scale-[0.98] transition-all whitespace-nowrap shadow-xs"
              >
                Pilih Program Wakaf
                <ArrowRight size={16} weight="bold" aria-hidden="true" />
              </a>
              <Link
                to="/peta-program"
                className="inline-flex min-h-12 items-center rounded-full bg-surface px-6 text-sm font-semibold text-ink ring-1 ring-brand-border/80 hover:bg-surface-subtle transition-colors whitespace-nowrap"
              >
                Jelajahi Peta Program
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
