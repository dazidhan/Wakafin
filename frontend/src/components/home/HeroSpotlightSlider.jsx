import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import useEmblaCarousel from 'embla-carousel-react';
import AutoScroll from 'embla-carousel-auto-scroll';
import { ArrowRight, CaretLeft, CaretRight, MapPin } from '@phosphor-icons/react';
import { formatRupiah, hitungPersen, STATUS_META } from '../../utils/formatters.js';

export function HeroSpotlightSlider({ campaigns = [], loading = false }) {
  // Include up to 5 campaigns so center-mode peek (left + center + right) always loops continuously
  const slides = useMemo(
    () =>
      campaigns
        .slice()
        .sort((a, b) => {
          const rank = { PENGGALANGAN: 0, TERDANAI: 1, AKTIF: 2, DITUTUP: 3 };
          return (rank[a.status] ?? 9) - (rank[b.status] ?? 9);
        })
        .slice(0, 5),
    [campaigns]
  );

  const plugins = useMemo(() => {
    if (slides.length <= 1) return [];
    return [
      AutoScroll({
        playOnInit: true,
        startDelay: 0,
        speed: 0.7,
        stopOnInteraction: false,
        stopOnMouseEnter: true,
        stopOnFocusIn: true,
      }),
    ];
  }, [slides.length]);

  const [emblaRef, emblaApi] = useEmblaCarousel(
    {
      loop: slides.length >= 2,
      align: 'center',
      dragFree: true,
      skipSnaps: false,
    },
    plugins
  );

  const [selectedIndex, setSelectedIndex] = useState(0);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return undefined;
    onSelect();
    emblaApi.on('select', onSelect);
    emblaApi.on('reInit', onSelect);
    return () => {
      emblaApi.off('select', onSelect);
      emblaApi.off('reInit', onSelect);
    };
  }, [emblaApi, onSelect]);

  const runManualNav = useCallback(
    (action) => {
      if (!emblaApi) return;
      const autoScroll = emblaApi.plugins()?.autoScroll;
      if (autoScroll?.isPlaying()) {
        autoScroll.stop();
        action();
        autoScroll.play(1200);
      } else {
        action();
      }
    },
    [emblaApi]
  );

  const scrollPrev = useCallback(
    () => runManualNav(() => emblaApi?.scrollPrev()),
    [emblaApi, runManualNav]
  );
  const scrollNext = useCallback(
    () => runManualNav(() => emblaApi?.scrollNext()),
    [emblaApi, runManualNav]
  );
  const scrollTo = useCallback(
    (idx) => runManualNav(() => emblaApi?.scrollTo(idx)),
    [emblaApi, runManualNav]
  );

  if (loading) {
    return (
      <section className="bg-surface py-14 sm:py-16 overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mb-8 text-center">
          <div className="mx-auto h-8 w-72 animate-pulse rounded-lg bg-surface-muted" />
        </div>
        <div className="mx-auto flex max-w-[1440px] items-center justify-center gap-5 px-4">
          <div className="hidden lg:block h-[310px] w-[18%] shrink-0 animate-pulse rounded-[24px] bg-surface-muted/70" />
          <div className="h-[310px] sm:h-[340px] lg:h-[360px] w-full lg:w-[60%] shrink-0 animate-pulse rounded-[24px] bg-surface-muted" />
          <div className="hidden lg:block h-[310px] w-[18%] shrink-0 animate-pulse rounded-[24px] bg-surface-muted/70" />
        </div>
      </section>
    );
  }

  if (slides.length === 0) return null;

  return (
    <section
      className="group/hero relative bg-surface py-10 sm:py-12 overflow-hidden"
      aria-roledescription="carousel"
      aria-label="Sorotan Program Wakaf Berjalan"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl leading-tight">
            Sorotan Program Pilihan
          </h2>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Program wakaf prioritas yang sedang membutuhkan dukungan kebaikan Anda
          </p>
        </div>
        <a
          href="#program"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline whitespace-nowrap"
        >
          Lihat Semua Program
          <ArrowRight size={15} weight="bold" aria-hidden="true" />
        </a>
      </div>

      <div className="relative mx-auto max-w-[1600px]">
        {/* Embla Continuous Auto-Scroll + Manual Drag Viewport */}
        <div className="overflow-hidden cursor-grab active:cursor-grabbing" ref={emblaRef}>
          <div className="flex touch-pan-y -ml-4 sm:-ml-5">
            {slides.map((slide, idx) => {
              const isActive = idx === selectedIndex;
              const persen = hitungPersen(slide.collected_amount, slide.target_amount);
              const statusInfo = STATUS_META[slide.status] || STATUS_META.PENGGALANGAN;

              return (
                <div
                  key={slide.id}
                  className="min-w-0 flex-[0_0_88%] pl-4 sm:flex-[0_0_78%] sm:pl-5 lg:flex-[0_0_62%] xl:flex-[0_0_58%]"
                >
                  <article
                    className={`relative h-[320px] sm:h-[345px] lg:h-[365px] w-full overflow-hidden rounded-[24px] bg-ink select-none transition-all duration-500 ease-out ${
                      isActive
                        ? 'scale-100 opacity-100 shadow-[0_22px_48px_-16px_rgba(28,25,23,0.24)]'
                        : 'scale-[0.96] opacity-85 hover:opacity-100 shadow-[var(--shadow-soft)]'
                    }`}
                  >
                    <img
                      src={slide.banner_url}
                      alt={slide.title}
                      draggable={false}
                      className="absolute inset-0 h-full w-full object-cover"
                    />

                    {/* Soft directional scrim — keeps right portion of photo bright and natural */}
                    <div
                      className="absolute inset-0 bg-gradient-to-t from-[#1c1917]/92 via-[#1c1917]/55 to-[#1c1917]/15 sm:bg-gradient-to-r sm:from-[#1c1917]/90 sm:via-[#1c1917]/58 sm:to-[#1c1917]/10"
                      aria-hidden="true"
                    />

                    <div className="relative z-10 flex h-full flex-col justify-end sm:justify-center p-6 sm:p-9 lg:p-11 max-w-xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${statusInfo.badgeClass}`}
                        >
                          {statusInfo.label}
                        </span>
                        {slide.location_name && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-white/16 px-3 py-1 text-xs font-medium text-white backdrop-blur-xs">
                            <MapPin size={12} weight="fill" aria-hidden="true" />
                            {slide.location_name}
                          </span>
                        )}
                      </div>

                      <h3 className="mt-3 text-xl font-bold leading-[1.18] text-white sm:text-2xl lg:text-[30px]">
                        {slide.title}
                      </h3>

                      <p className="mt-2.5 max-w-[46ch] text-sm leading-relaxed text-white/85 line-clamp-2">
                        {slide.description}
                      </p>

                      {/* Slim translucent progress bar */}
                      <div className="mt-4 max-w-sm">
                        <div className="flex items-baseline justify-between gap-2 text-xs text-white/90">
                          <span>
                            Terkumpul{' '}
                            <strong className="font-display text-sm font-bold text-accent-honey tabular-nums">
                              {formatRupiah(slide.collected_amount)}
                            </strong>
                          </span>
                          <span className="font-semibold text-white tabular-nums">{persen}%</span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/22">
                          <div
                            className="h-full rounded-full bg-accent-honey transition-all duration-500"
                            style={{ width: `${persen}%` }}
                          />
                        </div>
                      </div>

                      <div className="mt-5 flex flex-wrap items-center gap-3">
                        <Link
                          to={`/campaigns/${slide.slug}`}
                          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent-honey px-5 text-sm font-bold text-ink hover:bg-[#f7d577] active:scale-[0.98] transition-all whitespace-nowrap shadow-sm"
                        >
                          {slide.status === 'PENGGALANGAN'
                            ? 'Wakaf Mulai Rp 10.000'
                            : 'Lihat Progres Program'}
                          <ArrowRight size={16} weight="bold" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>
                </div>
              );
            })}
          </div>
        </div>

        {/* Soft edge fade masks */}
        <div
          className="pointer-events-none hidden md:block absolute inset-y-0 left-0 z-10 w-16 lg:w-28 bg-gradient-to-r from-surface via-surface/70 to-transparent"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none hidden md:block absolute inset-y-0 right-0 z-10 w-16 lg:w-28 bg-gradient-to-l from-surface via-surface/70 to-transparent"
          aria-hidden="true"
        />

        {/* Manual Prev/Next Controls */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={scrollPrev}
              aria-label="Program sebelumnya"
              className="hidden md:inline-flex absolute left-4 lg:left-7 top-1/2 -translate-y-1/2 z-20 h-11 w-11 items-center justify-center rounded-full bg-surface/92 text-ink shadow-md ring-1 ring-border/70 opacity-0 group-hover/hero:opacity-100 focus-visible:opacity-100 hover:bg-surface hover:text-brand transition-all cursor-pointer"
            >
              <CaretLeft size={19} weight="bold" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={scrollNext}
              aria-label="Program berikutnya"
              className="hidden md:inline-flex absolute right-4 lg:right-7 top-1/2 -translate-y-1/2 z-20 h-11 w-11 items-center justify-center rounded-full bg-surface/92 text-ink shadow-md ring-1 ring-border/70 opacity-0 group-hover/hero:opacity-100 focus-visible:opacity-100 hover:bg-surface hover:text-brand transition-all cursor-pointer"
            >
              <CaretRight size={19} weight="bold" aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {/* Centered Minimalist Gold Dots */}
      {slides.length > 1 && (
        <div
          className="mt-4 flex items-center justify-center gap-2.5"
          role="tablist"
          aria-label="Pilih sorotan program"
        >
          {slides.map((item, idx) => {
            const active = idx === selectedIndex;
            const distance = Math.abs(idx - selectedIndex);
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Tampilkan sorotan ${idx + 1}: ${item.title}`}
                onClick={() => scrollTo(idx)}
                className={`rounded-full transition-all duration-300 cursor-pointer ${
                  active
                    ? 'h-3 w-3 bg-[#D49B2A] ring-4 ring-brand-soft'
                    : distance === 1
                      ? 'h-2.5 w-2.5 bg-ink-muted/35 hover:bg-brand/60'
                      : 'h-2 w-2 bg-ink-muted/25 hover:bg-brand/50'
                }`}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
