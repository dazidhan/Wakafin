import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CaretLeft,
  CaretRight,
  MapPin,
  Sparkle,
} from '@phosphor-icons/react';
import { formatRupiah, hitungPersen, STATUS_META } from '../../utils/formatters.js';

const AUTOPLAY_MS = 6000;

export function HeroSpotlightSlider({ campaigns = [], loading = false }) {
  // Prioritize open fundraising campaigns first, then active/funded campaigns (up to 4 slides)
  const slides = campaigns
    .slice()
    .sort((a, b) => {
      const rank = { PENGGALANGAN: 0, TERDANAI: 1, AKTIF: 2, DITUTUP: 3 };
      return (rank[a.status] ?? 9) - (rank[b.status] ?? 9);
    })
    .slice(0, 4);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const slideCount = slides.length;
  const safeIndex = slideCount > 0 ? activeIndex % slideCount : 0;

  useEffect(() => {
    if (slideCount <= 1 || isPaused) return undefined;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slideCount);
    }, AUTOPLAY_MS);

    return () => clearInterval(timer);
  }, [slideCount, isPaused]);

  const goPrev = () => {
    if (slideCount <= 1) return;
    setActiveIndex((prev) => (prev - 1 + slideCount) % slideCount);
  };

  const goNext = () => {
    if (slideCount <= 1) return;
    setActiveIndex((prev) => (prev + 1) % slideCount);
  };

  if (loading) {
    return (
      <section className="border-b border-border bg-surface-subtle">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
          <div className="h-[420px] w-full animate-pulse rounded-2xl bg-surface-muted sm:h-[460px]" />
        </div>
      </section>
    );
  }

  const current = slides[safeIndex];
  const nextSlide = slideCount > 1 ? slides[(safeIndex + 1) % slideCount] : null;
  const persen = current ? hitungPersen(current.collected_amount, current.target_amount) : 0;
  const statusInfo = current
    ? STATUS_META[current.status] || STATUS_META.PENGGALANGAN
    : STATUS_META.PENGGALANGAN;

  return (
    <section
      className="border-b border-border bg-surface-subtle"
      aria-roledescription="carousel"
      aria-label="Sorotan Program Wakaf Pilihan"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
    >
      <div className="mx-auto max-w-7xl px-4 pt-6 pb-10 sm:px-6 lg:px-8 lg:pt-8 lg:pb-12">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-stretch">
          {/* Slide Utama */}
          <div className="relative overflow-hidden rounded-2xl border border-border bg-ink lg:col-span-9 min-h-[400px] sm:min-h-[450px] flex flex-col justify-end">
            {current && (
              <>
                <img
                  key={current.id}
                  src={current.banner_url}
                  alt={current.title}
                  className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500"
                />
                {/* Warm charcoal gradient scrim for guaranteed WCAG AA legibility */}
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#1c1917]/95 via-[#1c1917]/65 to-[#1c1917]/20"
                  aria-hidden="true"
                />

                <div className="relative z-10 p-6 sm:p-8 lg:p-10 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-honey px-3 py-1 text-xs font-bold text-ink">
                      <Sparkle size={13} weight="fill" aria-hidden="true" />
                      Program Pilihan
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${statusInfo.badgeClass}`}
                    >
                      {statusInfo.label}
                    </span>
                    {current.location_name && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white backdrop-blur-xs">
                        <MapPin size={13} weight="fill" aria-hidden="true" />
                        {current.location_name}
                      </span>
                    )}
                  </div>

                  <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-white sm:text-4xl leading-[1.15]">
                    {current.title}
                  </h1>

                  <p className="mt-3 max-w-[56ch] text-sm leading-relaxed text-white/85 sm:text-base line-clamp-2">
                    {current.description}
                  </p>

                  {/* Mini Progress Bar */}
                  <div className="mt-5 max-w-md rounded-xl bg-white/10 p-3.5 backdrop-blur-xs border border-white/15">
                    <div className="flex items-baseline justify-between gap-2 text-xs text-white/90">
                      <span>
                        Terkumpul{' '}
                        <strong className="font-mono text-sm font-bold text-accent-honey tabular-nums">
                          {formatRupiah(current.collected_amount)}
                        </strong>
                      </span>
                      <span className="font-mono font-semibold text-white tabular-nums">
                        {persen}%
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/20">
                      <div
                        className="h-full rounded-full bg-accent-honey transition-all duration-500"
                        style={{ width: `${persen}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <Link
                      to={`/campaigns/${current.slug}`}
                      className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover active:scale-[0.98] transition-all whitespace-nowrap"
                    >
                      Wakaf Mulai Rp 10.000
                      <ArrowRight size={16} weight="bold" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/tentang-kami"
                      className="inline-flex min-h-11 items-center rounded-lg border border-white/30 bg-white/10 px-5 text-sm font-semibold text-white hover:bg-white/20 backdrop-blur-xs transition-colors whitespace-nowrap"
                    >
                      Kenali Wakafin
                    </Link>
                  </div>
                </div>
              </>
            )}

            {/* Slider Controls */}
            {slideCount > 1 && (
              <div className="absolute right-4 top-4 z-20 flex items-center gap-2 sm:right-6 sm:top-6">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Slide program sebelumnya"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-[#1c1917]/55 text-white hover:bg-[#1c1917]/80 backdrop-blur-xs transition-colors cursor-pointer"
                >
                  <CaretLeft size={18} weight="bold" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Slide program berikutnya"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-[#1c1917]/55 text-white hover:bg-[#1c1917]/80 backdrop-blur-xs transition-colors cursor-pointer"
                >
                  <CaretRight size={18} weight="bold" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          {/* Kartu Peek Slide Berikutnya (Desktop — gaya editorial Wakaf Salman) */}
          <aside className="hidden lg:flex lg:col-span-3 flex-col justify-between gap-4">
            <div className="rounded-2xl border border-brand-border bg-brand-soft p-5 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand">
                  Kebaikan yang Abadi
                </p>
                <h2 className="mt-2 text-lg font-extrabold tracking-tight text-ink leading-snug">
                  Titipkan kebaikan yang manfaatnya terus mengalir
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                  Patungan ringan mulai Rp 10.000 untuk pengadaan air bersih, ruang ibadah, dan
                  fasilitas belajar masyarakat Indonesia
                </p>
              </div>
              <a
                href="#program"
                className="mt-4 inline-flex min-h-10 items-center justify-between rounded-lg border border-brand-border bg-surface px-3.5 text-xs font-semibold text-brand hover:bg-brand hover:text-white transition-colors"
              >
                Lihat Semua Program
                <ArrowRight size={14} weight="bold" aria-hidden="true" />
              </a>
            </div>

            {nextSlide && (
              <button
                type="button"
                onClick={goNext}
                className="group relative overflow-hidden rounded-2xl border border-border bg-ink p-4 text-left min-h-[168px] flex flex-col justify-end cursor-pointer"
              >
                <img
                  src={nextSlide.banner_url}
                  alt={nextSlide.title}
                  className="absolute inset-0 h-full w-full object-cover opacity-70 transition-transform duration-300 group-hover:scale-105"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#1c1917]/95 via-[#1c1917]/55 to-transparent"
                  aria-hidden="true"
                />
                <div className="relative z-10">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-honey">
                    Berikutnya
                  </span>
                  <p className="mt-1 text-sm font-bold text-white line-clamp-2 leading-snug">
                    {nextSlide.title}
                  </p>
                </div>
              </button>
            )}
          </aside>
        </div>

        {/* Dot Indicators & Counter */}
        {slideCount > 1 && (
          <div className="mt-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2" role="tablist" aria-label="Pilih slide sorotan">
              {slides.map((item, idx) => {
                const active = idx === safeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`Tampilkan sorotan ${idx + 1}: ${item.title}`}
                    onClick={() => setActiveIndex(idx)}
                    className={`h-2.5 rounded-full transition-all cursor-pointer ${
                      active ? 'w-8 bg-brand' : 'w-2.5 bg-border hover:bg-ink-muted'
                    }`}
                  />
                );
              })}
            </div>
            <span className="font-mono text-xs font-medium text-ink-muted tabular-nums">
              {safeIndex + 1} / {slideCount}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
