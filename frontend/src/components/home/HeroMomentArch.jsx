import { Link } from 'react-router-dom';
import { ArrowRight } from '@phosphor-icons/react';
import { HERO_MOMENT_SLOTS } from '../../data/heroMoments.js';

const COLUMN_CONFIG = [
  { col: 1, ghostClass: 'h-12 lg:h-14', offsetClass: 'pt-0', accentGuide: false },
  { col: 2, ghostClass: null, offsetClass: 'pt-4 lg:pt-5', accentGuide: true },
  { col: 3, ghostClass: 'h-16 lg:h-20', offsetClass: 'pt-0', accentGuide: false },
  { col: 4, ghostClass: 'h-12 lg:h-14', offsetClass: 'pt-0', accentGuide: false },
  { col: 5, ghostClass: null, offsetClass: 'pt-4 lg:pt-5', accentGuide: false },
  { col: 6, ghostClass: 'h-8 lg:h-10', offsetClass: 'pt-0', accentGuide: false },
  { col: 7, ghostClass: null, offsetClass: 'pt-4 lg:pt-5', accentGuide: false },
  { col: 8, ghostClass: 'h-12 lg:h-14', offsetClass: 'pt-0', accentGuide: false },
  { col: 9, ghostClass: 'h-16 lg:h-20', offsetClass: 'pt-0', accentGuide: false },
  { col: 10, ghostClass: null, offsetClass: 'pt-4 lg:pt-5', accentGuide: true },
  { col: 11, ghostClass: 'h-12 lg:h-14', offsetClass: 'pt-0', accentGuide: false },
];

function MomentTile({ tile, tiltRight = false }) {
  const hoverTransform = tile.featuredTilt
    ? 'hover:-translate-y-1.5 hover:scale-[1.06] hover:-rotate-2'
    : tiltRight
      ? 'hover:-translate-y-1.5 hover:scale-[1.05] hover:rotate-1'
      : 'hover:-translate-y-1.5 hover:scale-[1.05] hover:-rotate-1';

  return (
    <Link
      to={`/campaigns/${tile.campaignSlug}`}
      aria-label={`Lihat program ${tile.label}`}
      className={`group relative block aspect-[7/8] w-full overflow-hidden rounded-xl bg-surface-muted ring-1 ring-black/5 shadow-[0_8px_22px_-10px_rgba(28,25,23,0.18)] transition-all duration-300 ease-out hover:z-30 hover:shadow-[0_20px_36px_-12px_rgba(28,25,23,0.28)] hover:ring-brand-border ${tile.featuredTilt
        ? 'shadow-[0_14px_30px_-12px_rgba(28,25,23,0.24)] [transform:perspective(600px)_rotateY(-7deg)] hover:[transform:perspective(600px)_rotateY(0deg)_translateY(-6px)_scale(1.06)]'
        : hoverTransform
        }`}
    >
      <img
        src={tile.imageUrl}
        alt={tile.label}
        loading="eager"
        className={`h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 ${tile.imagePosition || 'object-center'
          }`}
      />

      {/* Subtle caption overlay revealed smoothly on hover/focus */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1c1917]/88 via-[#1c1917]/38 to-transparent px-2 pb-2 pt-6 opacity-0 transition-opacity duration-250 group-hover:opacity-100 group-focus-visible:opacity-100">
        <p className="truncate text-[10.5px] font-semibold leading-tight text-white">
          {tile.label}
        </p>
      </div>
    </Link>
  );
}

export function HeroMomentArch() {
  const slotsByCol = new Map();
  for (const slot of HERO_MOMENT_SLOTS) {
    if (!slotsByCol.has(slot.column)) slotsByCol.set(slot.column, []);
    slotsByCol.get(slot.column).push(slot);
  }

  // 6 distinct tiles for compact mobile arch
  const mobileTiles = [
    HERO_MOMENT_SLOTS[0],
    HERO_MOMENT_SLOTS[2],
    HERO_MOMENT_SLOTS[4],
    HERO_MOMENT_SLOTS[6],
    HERO_MOMENT_SLOTS[3],
    HERO_MOMENT_SLOTS[5],
  ];

  return (
    <section className="relative overflow-hidden bg-surface pt-0 pb-12 sm:pb-14">
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Whisper-thin vertical architectural guide lines (11 columns aligned to max-w-6xl) */}
        <div
          className="pointer-events-none hidden lg:grid lg:grid-cols-11 gap-3 absolute inset-x-8 top-0 bottom-0 z-0"
          aria-hidden="true"
        >
          {COLUMN_CONFIG.map((c) => (
            <div
              key={`guide-${c.col}`}
              className={`mx-auto h-full w-px bg-gradient-to-b ${c.accentGuide
                ? 'from-border/35 via-brand/25 to-transparent'
                : 'from-border/35 via-border/18 to-transparent'
                }`}
            />
          ))}
        </div>

        {/* Desktop 11-Column Staggered Portrait Photo Arch (flush with max-w-6xl sections below) */}
        <div className="relative z-10 hidden md:grid md:grid-cols-11 gap-2.5 lg:gap-3 items-start">
          {COLUMN_CONFIG.map((colCfg, colIdx) => {
            const colTiles = slotsByCol.get(colCfg.col) || [];
            return (
              <div
                key={colCfg.col}
                className={`flex flex-col gap-2.5 lg:gap-3 ${colCfg.offsetClass}`}
              >
                {colCfg.ghostClass && (
                  <div
                    className={`w-full rounded-b-xl bg-gradient-to-b from-surface-subtle/35 to-surface-subtle/80 ${colCfg.ghostClass}`}
                    aria-hidden="true"
                  />
                )}
                {colTiles.map((tile, idx) => (
                  <MomentTile key={tile.id} tile={tile} tiltRight={(colIdx + idx) % 2 === 1} />
                ))}
              </div>
            );
          })}
        </div>

        {/* Mobile Compact Staggered Mosaic (6 portrait tiles) */}
        <div className="relative z-10 grid grid-cols-3 gap-2.5 pt-3 md:hidden">
          <div className="flex flex-col gap-2.5 pt-5">
            <MomentTile tile={mobileTiles[0]} />
            <MomentTile tile={mobileTiles[1]} tiltRight />
          </div>
          <div className="flex flex-col gap-2.5 pt-0">
            <MomentTile tile={mobileTiles[2]} tiltRight />
            <MomentTile tile={mobileTiles[3]} />
          </div>
          <div className="flex flex-col gap-2.5 pt-5">
            <MomentTile tile={mobileTiles[4]} />
            <MomentTile tile={mobileTiles[5]} tiltRight />
          </div>
        </div>

        {/* Centered Airy Editorial Copy & Single Pill CTA Nestled Inside the Arch */}
        <div className="relative z-20 mx-auto mt-7 md:mt-5 lg:-mt-[100px] max-w-lg text-center">
          <span className="inline-flex items-center rounded-full bg-surface-subtle px-3.5 py-1 text-[11px] font-medium text-ink-secondary">
            Jejak Kebaikan Nusantara
          </span>

          <h1 className="mt-3.5 text-3xl font-semibold tracking-tight leading-[1.15] sm:text-[34px] lg:text-[38px]">
            <span className="block text-ink">Wujudkan wakaf nyata</span>
            <span className="block text-[#9B958C]">yang manfaatnya abadi</span>
          </h1>

          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink-secondary sm:text-[15px]">
            Berwakaf mulai Rp 10.000 untuk air bersih, ruang ibadah, dan pendidikan—dengan laporan
            perkembangan yang dapat Anda pantau langsung
          </p>

          <div className="mt-6 flex justify-center">
            <a
              href="#program"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-6 text-sm font-medium text-white hover:bg-brand active:scale-[0.98] transition-all shadow-sm"
            >
              Mulai Berwakaf
              <ArrowRight size={15} weight="bold" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
