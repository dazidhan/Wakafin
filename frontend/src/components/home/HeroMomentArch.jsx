import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from '@phosphor-icons/react';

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

// Konfigurasi layout 15 ubin foto pada 11 kolom — gambar & tautan diisi dinamis dari database
const ARCH_SLOT_LAYOUT = [
  { id: 'slot-1', column: 1, imagePosition: 'object-left' },
  { id: 'slot-2', column: 1, imagePosition: 'object-right' },
  { id: 'slot-3', column: 2, imagePosition: 'object-center' },
  { id: 'slot-4', column: 2, imagePosition: 'object-left' },
  { id: 'slot-5', column: 3, imagePosition: 'object-center' },
  { id: 'slot-6', column: 4, imagePosition: 'object-left' },
  { id: 'slot-7', column: 5, imagePosition: 'object-left' },
  { id: 'slot-8', column: 6, imagePosition: 'object-center' },
  { id: 'slot-9', column: 7, imagePosition: 'object-right' },
  { id: 'slot-10', column: 8, imagePosition: 'object-right' },
  { id: 'slot-11', column: 9, imagePosition: 'object-center' },
  { id: 'slot-12', column: 10, imagePosition: 'object-right' },
  { id: 'slot-13', column: 10, imagePosition: 'object-left', featuredTilt: true },
  { id: 'slot-14', column: 11, imagePosition: 'object-left' },
  { id: 'slot-15', column: 11, imagePosition: 'object-right' },
];

function MomentTile({ tile, tiltRight = false, loading = false }) {
  if (loading) {
    return (
      <div
        aria-hidden="true"
        className="aspect-[7/8] w-full animate-pulse rounded-xl bg-surface-muted/85"
      />
    );
  }

  if (!tile?.imageUrl || !tile?.campaignSlug) {
    return (
      <div
        aria-hidden="true"
        className="aspect-[7/8] w-full rounded-xl bg-surface-subtle/85 ring-1 ring-border/40"
      />
    );
  }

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

export function HeroMomentArch({ campaigns = [], loading = false }) {
  const slots = useMemo(() => {
    const withBanners = campaigns.filter((c) => Boolean(c?.banner_url && c?.slug));
    return ARCH_SLOT_LAYOUT.map((layout, idx) => {
      const camp = withBanners.length > 0 ? withBanners[idx % withBanners.length] : null;
      return {
        ...layout,
        imageUrl: camp?.banner_url || null,
        label: camp?.title || '',
        campaignSlug: camp?.slug || null,
      };
    });
  }, [campaigns]);

  const slotsByCol = useMemo(() => {
    const grouped = new Map();
    for (const slot of slots) {
      if (!grouped.has(slot.column)) grouped.set(slot.column, []);
      grouped.get(slot.column).push(slot);
    }
    return grouped;
  }, [slots]);

  // 6 distinct tiles for compact mobile arch
  const mobileTiles = [slots[0], slots[2], slots[4], slots[6], slots[3], slots[5]];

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
                  <MomentTile
                    key={tile.id}
                    tile={tile}
                    tiltRight={(colIdx + idx) % 2 === 1}
                    loading={loading}
                  />
                ))}
              </div>
            );
          })}
        </div>

        {/* Mobile Compact Staggered Mosaic (6 portrait tiles) */}
        <div className="relative z-10 grid grid-cols-3 gap-2.5 pt-3 md:hidden">
          <div className="flex flex-col gap-2.5 pt-5">
            <MomentTile tile={mobileTiles[0]} loading={loading} />
            <MomentTile tile={mobileTiles[1]} tiltRight loading={loading} />
          </div>
          <div className="flex flex-col gap-2.5 pt-0">
            <MomentTile tile={mobileTiles[2]} tiltRight loading={loading} />
            <MomentTile tile={mobileTiles[3]} loading={loading} />
          </div>
          <div className="flex flex-col gap-2.5 pt-5">
            <MomentTile tile={mobileTiles[4]} loading={loading} />
            <MomentTile tile={mobileTiles[5]} tiltRight loading={loading} />
          </div>
        </div>

        {/* Centered Airy Editorial Copy & Single Pill CTA Nestled Inside the Arch */}
        <div className="relative z-20 mx-auto mt-7 md:mt-5 lg:-mt-[100px] max-w-lg text-center">
          <p className="text-xs font-semibold text-brand">Jejak Kebaikan Nusantara</p>

          <h1 className="mt-2.5 text-3xl font-bold tracking-tight leading-[1.15] sm:text-[34px] lg:text-[38px]">
            <span className="block text-ink">Wujudkan wakaf nyata</span>
            <span className="block text-ink-secondary">yang manfaatnya abadi</span>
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
