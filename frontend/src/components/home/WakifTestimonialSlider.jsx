import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import useEmblaCarousel from 'embla-carousel-react';
import AutoScroll from 'embla-carousel-auto-scroll';
import { ArrowLeft, ArrowRight, SealCheck } from '@phosphor-icons/react';
import { formatDateID } from '../../utils/formatters.js';

const AVATAR_PALETTES = [
  'bg-[#FBF0D9] text-[#8A5A0A]',
  'bg-[#E6F4EC] text-[#166534]',
  'bg-[#EFE9E1] text-[#57534E]',
  'bg-[#F9E7DB] text-[#9A4A16]',
  'bg-[#E6F1F5] text-[#0F4C5C]',
  'bg-[#F5E9D0] text-[#7C530E]',
];

export function WakifTestimonialSlider({ stories = [], totalWakifCount = 0 }) {
  const plugins = useMemo(() => {
    if (stories.length <= 1) return [];
    return [
      AutoScroll({
        playOnInit: true,
        startDelay: 0,
        speed: 0.85,
        stopOnInteraction: false,
        stopOnMouseEnter: true,
        stopOnFocusIn: true,
      }),
    ];
  }, [stories.length]);

  const [emblaRef, emblaApi] = useEmblaCarousel(
    {
      loop: stories.length >= 2,
      align: 'start',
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

  if (stories.length === 0) return null;

  const count = stories.length;
  const barWidthPct = 100 / count;
  const barOffsetPct = selectedIndex * 100;

  return (
    <section
      id="cerita-wakif"
      className="bg-surface py-14 sm:py-16 overflow-hidden"
      aria-roledescription="carousel"
      aria-label="Cerita dan Doa Para Wakif"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Centered Editorial Header */}
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl lg:text-[42px] leading-[1.12]">
            Cerita &amp; doa tulus
            <br />
            dari para pewakif Wakafin
          </h2>
          <p className="mt-4 inline-flex flex-wrap items-center justify-center gap-2 text-sm text-ink-secondary">
            <span className="inline-flex items-center gap-1.5 font-semibold text-status-success-text">
              <SealCheck size={18} weight="fill" aria-hidden="true" />
              Wakif Terverifikasi
            </span>
            <span className="text-border" aria-hidden="true">
              ·
            </span>
            <span>
              {totalWakifCount > 0
                ? `Dari ${totalWakifCount} pewakif yang berpartisipasi di berbagai daerah Indonesia`
                : 'Dari doa dan kebaikan para pewakif di seluruh Indonesia'}
            </span>
          </p>
        </div>

        {/* 2-Column Split: Left Quote & Rail Controls | Right Continuous Speech-Bubble Auto-Slider */}
        <div className="mt-9 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          {/* Left Column */}
          <div className="lg:col-span-3 flex flex-col justify-between">
            <div>
              {/* Sculptural Opening Double-Quote Glyph */}
              <svg
                width="54"
                height="44"
                viewBox="0 0 54 44"
                fill="none"
                aria-hidden="true"
                className="text-border"
              >
                <path
                  d="M21.8 44H2.6C1.16 44 0 42.84 0 41.4V25.2C0 11.4 7.6 3.2 21.2 0.2C22.4 -0.06 23.6 0.85 23.6 2.1V8.4C23.6 9.38 22.92 10.22 21.96 10.44C15.8 11.88 12.8 15.6 12.4 21.6H21.8C23.24 21.6 24.4 22.76 24.4 24.2V41.4C24.4 42.84 23.24 44 21.8 44ZM51.4 44H32.2C30.76 44 29.6 42.84 29.6 41.4V25.2C29.6 11.4 37.2 3.2 50.8 0.2C52 -0.06 53.2 0.85 53.2 2.1V8.4C53.2 9.38 52.52 10.22 51.56 10.44C45.4 11.88 42.4 15.6 42 21.6H51.4C52.84 21.6 54 22.76 54 24.2V41.4C54 42.84 52.84 44 51.4 44Z"
                  fill="currentColor"
                />
              </svg>

              <h3 className="mt-4 text-2xl font-bold leading-[1.2] text-ink sm:text-[28px]">
                Suara &amp; Doa Para Wakif
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
                Doa dan pesan kebaikan yang dituliskan langsung saat berwakaf
              </p>
            </div>

            {/* Minimalist Arrow + Sliding Progress Rail */}
            {count > 1 && (
              <div className="mt-8 flex items-center gap-3.5 max-w-[230px]">
                <button
                  type="button"
                  onClick={scrollPrev}
                  aria-label="Cerita wakif sebelumnya"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-secondary hover:bg-surface-subtle hover:text-brand transition-colors cursor-pointer"
                >
                  <ArrowLeft size={19} weight="bold" aria-hidden="true" />
                </button>

                <div
                  className="relative h-[2.5px] flex-1 overflow-hidden rounded-full bg-border"
                  aria-hidden="true"
                >
                  <div
                    className="h-full rounded-full bg-ink transition-transform duration-500 ease-out"
                    style={{
                      width: `${barWidthPct}%`,
                      transform: `translateX(${barOffsetPct}%)`,
                    }}
                  />
                </div>

                <button
                  type="button"
                  onClick={scrollNext}
                  aria-label="Cerita wakif berikutnya"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-secondary hover:bg-surface-subtle hover:text-brand transition-colors cursor-pointer"
                >
                  <ArrowRight size={19} weight="bold" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          {/* Right Column: Continuous Auto-Scroll + Manual Drag Speech Bubbles */}
          <div className="relative lg:col-span-9">
            <div
              className="overflow-hidden -mx-2 px-2 cursor-grab active:cursor-grabbing"
              ref={emblaRef}
            >
              <div className="flex touch-pan-y -ml-5 py-4">
                {stories.map((story, idx) => {
                  const avatarTone = AVATAR_PALETTES[idx % AVATAR_PALETTES.length];
                  return (
                    <div
                      key={story.id || `${story.name}-${idx}`}
                      className="min-w-0 flex-[0_0_86%] pl-5 sm:flex-[0_0_62%] lg:flex-[0_0_45%]"
                    >
                      <article className="flex h-full flex-col select-none">
                        {/* Speech Bubble Body + Pointed Bottom-Left Tail */}
                        <div className="relative flex flex-1 flex-col justify-between rounded-2xl rounded-bl-sm bg-surface p-5 sm:p-6 shadow-[var(--shadow-bubble)] ring-1 ring-border/60 min-h-[195px]">
                          <blockquote className="text-[15px] sm:text-base leading-relaxed text-ink-secondary">
                            &ldquo;{story.quote}&rdquo;
                          </blockquote>

                          {/* Footer inside Speech Bubble: Verified Wakif (live only) + Program Link */}
                          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-3.5">
                            {story.paidAt ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-status-success-text">
                                <SealCheck size={15} weight="fill" aria-hidden="true" />
                                Wakif Terverifikasi
                              </span>
                            ) : (
                              <span className="text-xs font-medium text-ink-muted">
                                Inspirasi Wakaf
                              </span>
                            )}
                            {story.campaignSlug ? (
                              <Link
                                to={`/campaigns/${story.campaignSlug}`}
                                className="max-w-[200px] truncate text-xs font-semibold text-brand hover:underline"
                                title={story.program}
                              >
                                {story.program}
                              </Link>
                            ) : (
                              <span
                                className="max-w-[200px] truncate text-xs font-medium text-ink-secondary"
                                title={story.program}
                              >
                                {story.program}
                              </span>
                            )}
                          </div>

                          {/* Pointed Speech Tail on Bottom-Left */}
                          <svg
                            width="26"
                            height="18"
                            viewBox="0 0 26 18"
                            fill="none"
                            aria-hidden="true"
                            className="pointer-events-none absolute -bottom-[16px] left-0 drop-shadow-[0_6px_8px_rgba(28,25,23,0.06)]"
                          >
                            <path d="M0 0H26L4 17C1.8 18.6 0 17.1 0 14.5V0Z" fill="#FFFFFF" />
                            <path
                              d="M0.5 0V14.5C0.5 16.5 1.8 17.6 3.5 16.4L24.8 0.5"
                              stroke="#E6DFD1"
                              strokeOpacity="0.65"
                              strokeWidth="1"
                            />
                          </svg>
                        </div>

                        {/* Wakif Profile Beneath Speech Tail */}
                        <div className="mt-6 flex items-center gap-3 pl-3">
                          <span
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold ring-2 ring-surface shadow-xs ${avatarTone}`}
                          >
                            {story.initials}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-ink">{story.name}</p>
                            <p className="truncate text-xs text-ink-muted">
                              {story.city}
                              {story.paidAt ? ` · ${formatDateID(story.paidAt)}` : ''}
                            </p>
                          </div>
                        </div>
                      </article>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Soft Right-Edge Fade */}
            <div
              className="pointer-events-none hidden lg:block absolute inset-y-0 right-0 z-10 w-20 bg-gradient-to-l from-surface via-surface/75 to-transparent"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
