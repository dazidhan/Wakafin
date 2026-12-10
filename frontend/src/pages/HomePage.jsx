import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Coins,
  Eye,
  FolderOpen,
  HandCoins,
  Heart,
  Info,
  MapPin,
  Quotes,
  Scroll,
  ShieldCheck,
  Sparkle,
} from '@phosphor-icons/react';
import { MOCK_CAMPAIGNS } from '../mocks/mockData.js';
import { fetchCampaigns } from '../services/campaignApi.js';
import { HeroSpotlightSlider } from '../components/home/HeroSpotlightSlider.jsx';
import { CampaignCard, CampaignCardSkeleton } from '../components/campaign/CampaignCard.jsx';
import { formatRupiah } from '../utils/formatters.js';

const STATUS_FILTERS = [
  { key: 'ALL', label: 'Semua Program' },
  { key: 'PENGGALANGAN', label: 'Sedang Berjalan' },
  { key: 'TERDANAI', label: 'Tahap Pengadaan' },
  { key: 'AKTIF', label: 'Aset Beroperasi' },
];

const WHY_WAKAFIN = [
  {
    icon: Scroll,
    title: 'Akad Jelas & Sertifikat Resmi',
    desc: 'Setiap niat wakaf diawali lafaz ikrar yang jelas dan langsung tercatat dalam sertifikat digital yang bisa diverifikasi siapa saja',
  },
  {
    icon: HandCoins,
    title: 'Patungan Ringan Mulai Rp 10.000',
    desc: 'Siapa pun bisa ikut membangun aset kebaikan tanpa menunggu dana besar, cukup sesuaikan nominal dengan kemampuan hari ini',
  },
  {
    icon: Eye,
    title: 'Kabar Lapangan yang Terbuka',
    desc: 'Setiap pemasukan, kuitansi belanja, hingga foto pembangunan aset di lapangan dapat dipantau langsung dari halaman program',
  },
  {
    icon: Heart,
    title: 'Manfaat Aset Terus Berlanjut',
    desc: 'Program tidak berhenti saat target tercapai — pengelola terus mengabarkan operasional dan perawatan aset bagi masyarakat',
  },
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

  const uniqueRegionsCount = useMemo(() => {
    const regions = new Set(
      campaigns
        .map((c) => c.location_name)
        .filter(Boolean)
    );
    return regions.size || campaigns.length;
  }, [campaigns]);

  const leadStory = WAKIF_STORIES[0];
  const otherStories = WAKIF_STORIES.slice(1);

  return (
    <main>
      {/* 1. Hero Campaign Spotlight Slider */}
      <HeroSpotlightSlider campaigns={campaigns} loading={loading} />

      {/* 2. Katalog Program Wakaf */}
      <section id="program" className="bg-surface py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
                Ayo Mulai Berwakaf
              </p>
              <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                Program Pilihan untuk Anda
              </h2>
              <p className="mt-1.5 max-w-[58ch] text-sm text-ink-secondary">
                Pilih kebaikan yang ingin Anda titipkan hari ini, ringan mulai Rp 10.000 atau pilih
                paket aset yang tersedia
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
                    className={`min-h-10 rounded-lg px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-brand text-white'
                        : 'border border-border bg-surface-subtle text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </div>
          </div>

          {usingMock && (
            <div className="mt-5 flex items-center gap-2 rounded-lg border border-border bg-surface-subtle px-4 py-2.5 text-xs text-ink-secondary">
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
            <div className="mt-8 rounded-xl border border-border bg-surface-subtle p-12 text-center">
              <FolderOpen size={36} className="mx-auto text-ink-muted" aria-hidden="true" />
              <p className="mt-3 text-base font-semibold text-ink">
                Belum ada program pada kategori ini
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                Silakan pilih kategori lain untuk melihat seluruh program wakaf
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

      {/* 3. Pencapaian Nyata & Mengapa Berwakaf di Wakafin */}
      <section id="mengapa-wakafin" className="border-t border-border bg-surface-subtle py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Baris Pencapaian Nyata (terhitung langsung dari database) */}
          <div className="grid grid-cols-2 gap-4 rounded-2xl border border-brand-border bg-surface p-6 sm:p-8 lg:grid-cols-4 lg:divide-x lg:divide-border">
            <div className="lg:pr-6">
              <div className="flex items-center gap-2 text-xs font-medium text-ink-muted">
                <Coins size={16} weight="duotone" className="text-brand" aria-hidden="true" />
                <span>Dana Wakaf Terhimpun</span>
              </div>
              <p className="mt-2 font-mono text-xl font-extrabold text-brand tabular-nums sm:text-2xl">
                {formatRupiah(totalTerkumpul)}
              </p>
            </div>

            <div className="lg:px-6">
              <div className="flex items-center gap-2 text-xs font-medium text-ink-muted">
                <Sparkle size={16} weight="duotone" className="text-brand" aria-hidden="true" />
                <span>Program Aset Fisik</span>
              </div>
              <p className="mt-2 font-mono text-xl font-extrabold text-ink tabular-nums sm:text-2xl">
                {campaigns.length} Program
              </p>
            </div>

            <div className="lg:px-6">
              <div className="flex items-center gap-2 text-xs font-medium text-ink-muted">
                <MapPin size={16} weight="duotone" className="text-brand" aria-hidden="true" />
                <span>Sebaran Wilayah</span>
              </div>
              <p className="mt-2 font-mono text-xl font-extrabold text-ink tabular-nums sm:text-2xl">
                {uniqueRegionsCount} Wilayah
              </p>
            </div>

            <div className="lg:pl-6">
              <div className="flex items-center gap-2 text-xs font-medium text-ink-muted">
                <ShieldCheck size={16} weight="duotone" className="text-status-success-text" aria-hidden="true" />
                <span>Komitmen Laporan</span>
              </div>
              <p className="mt-2 font-mono text-xl font-extrabold text-status-success-text tabular-nums sm:text-2xl">
                100% Terbuka
              </p>
            </div>
          </div>

          {/* Asymmetric 2-Column Editorial: Mengapa Berwakaf */}
          <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5 space-y-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
                  Amanah &amp; Transparan
                </p>
                <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl leading-tight">
                  Mengapa menunaikan wakaf bersama Wakafin
                </h2>
                <p className="mt-3 max-w-[52ch] text-sm leading-relaxed text-ink-secondary">
                  Kami merancang pengalaman berwakaf yang hangat, mudah dipahami siapa saja, namun
                  tetap menjaga ketertiban akad syariah dan keterbukaan dana hingga aset benar-benar
                  dimanfaatkan masyarakat
                </p>
              </div>

              <div className="rounded-xl border border-brand-border bg-brand-soft p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-brand">
                  Prinsip Pengelolaan Amanah
                </p>
                <p className="mt-2 text-sm leading-relaxed text-ink">
                  Selaras kaidah Wakaf Melalui Uang (UU No. 41 Tahun 2004), dana yang Anda titipkan
                  diwujudkan menjadi aset fisik kekal dengan dokumentasi lapangan terbuka
                </p>
                <Link
                  to="/tentang-kami"
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
                >
                  Pelajari tata kelola kami
                  <ArrowRight size={15} weight="bold" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 divide-y divide-border rounded-2xl border border-border bg-surface">
              {WHY_WAKAFIN.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="flex items-start gap-4 p-5 sm:p-6">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand border border-brand-border">
                      <Icon size={22} weight="duotone" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-base font-bold text-ink">{item.title}</h3>
                      <p className="mt-1 max-w-[60ch] text-sm leading-relaxed text-ink-secondary">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Cerita & Doa Para Wakif (Editorial Asymmetric — bukan 3-kartu carousel generik) */}
      <section id="cerita-wakif" className="border-t border-border bg-surface py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
              Doa &amp; Kesan Wakif
            </p>
            <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
              Cerita kebaikan dari mereka yang telah berpartisipasi
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              Setiap rupiah yang dititipkan membawa harapan dan doa tulus bagi saudara kita di
              berbagai daerah Indonesia
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
            {/* Lead Quote Card */}
            <article className="flex flex-col justify-between rounded-2xl border border-brand-border bg-brand-soft/80 p-6 sm:p-8 lg:col-span-5">
              <div>
                <Quotes size={32} weight="fill" className="text-brand/40" aria-hidden="true" />
                <blockquote className="mt-4 text-base font-medium leading-relaxed text-ink sm:text-lg">
                  &ldquo;{leadStory.quote}&rdquo;
                </blockquote>
              </div>

              <div className="mt-8 flex items-center gap-3.5 border-t border-brand-border/80 pt-5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand text-sm font-bold text-white">
                  {leadStory.initials}
                </span>
                <div>
                  <p className="text-sm font-bold text-ink">{leadStory.name}</p>
                  <p className="text-xs text-ink-secondary">
                    {leadStory.city} · {leadStory.program}
                  </p>
                </div>
              </div>
            </article>

            {/* 3 Editorial Stacked Cards */}
            <div className="grid grid-cols-1 gap-4 lg:col-span-7">
              {otherStories.map((story) => (
                <article
                  key={story.name}
                  className="flex flex-col justify-between rounded-2xl border border-border bg-surface-subtle p-5 sm:p-6"
                >
                  <blockquote className="text-sm leading-relaxed text-ink-secondary">
                    &ldquo;{story.quote}&rdquo;
                  </blockquote>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border/80">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-honey/60 text-xs font-bold text-ink border border-brand-border">
                        {story.initials}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-ink">{story.name}</p>
                        <p className="text-xs text-ink-muted">{story.city}</p>
                      </div>
                    </div>
                    <span className="rounded-md bg-surface px-2.5 py-1 text-[11px] font-medium text-brand border border-border">
                      {story.program}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Warm Editorial CTA Banner */}
      <section className="border-t border-border bg-surface-subtle py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-brand-border bg-brand-soft p-8 sm:p-10 lg:flex lg:items-center lg:justify-between lg:gap-10">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
                Mulai Hari Ini
              </p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                Kebaikan besar selalu berawal dari satu langkah ringan
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
                Mulai patungan wakaf dari Rp 10.000, terima sertifikat resmi secara instan, dan
                ikuti perkembangan manfaat asetnya bersama ribuan saudara kita
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3 lg:mt-0 lg:shrink-0">
              <a
                href="#program"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover active:scale-[0.98] transition-all whitespace-nowrap"
              >
                Pilih Program Wakaf
                <ArrowRight size={16} weight="bold" aria-hidden="true" />
              </a>
              <Link
                to="/peta-program"
                className="inline-flex min-h-11 items-center rounded-lg border border-brand-border bg-surface px-5 text-sm font-semibold text-ink hover:bg-surface-subtle transition-colors whitespace-nowrap"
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
