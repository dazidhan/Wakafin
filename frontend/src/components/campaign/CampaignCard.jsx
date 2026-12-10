import { Link } from 'react-router-dom';
import { CalendarBlank, ArrowRight, Users, MapPin } from '@phosphor-icons/react';
import {
  formatRupiah,
  hitungPersen,
  hitungSisaHari,
  STATUS_META,
} from '../../utils/formatters.js';

export function CampaignCard({ campaign }) {
  const persen = hitungPersen(campaign.collected_amount, campaign.target_amount);
  const sisaHari = hitungSisaHari(campaign.deadline);
  const statusInfo = STATUS_META[campaign.status] || STATUS_META.PENGGALANGAN;

  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-border bg-surface transition-colors hover:border-brand/40">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-muted">
        <img
          src={campaign.banner_url}
          alt={campaign.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
        <span
          className={`absolute left-3 top-3 inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${statusInfo.badgeClass}`}
        >
          {statusInfo.label}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        {campaign.location_name && (
          <p className="mb-1.5 inline-flex items-center gap-1 text-xs font-medium text-brand">
            <MapPin size={13} weight="fill" className="shrink-0" aria-hidden="true" />
            <span className="truncate">{campaign.location_name}</span>
          </p>
        )}

        <h3 className="text-lg font-bold leading-snug tracking-tight text-ink line-clamp-2">
          {campaign.title}
        </h3>

        <p className="mt-2 text-sm leading-relaxed text-ink-secondary line-clamp-2">
          {campaign.description}
        </p>

        <div className="mt-4 rounded-md bg-surface-subtle px-3 py-2 text-xs text-ink-secondary border border-border/80">
          <span className="font-mono font-semibold text-brand tabular-nums">
            {formatRupiah(campaign.unit_price)}
          </span>{' '}
          setara <strong>{campaign.unit_name}</strong>
        </div>

        <div className="mt-auto pt-5">
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <span className="font-mono font-semibold text-ink tabular-nums">
              {formatRupiah(campaign.collected_amount)}
            </span>
            <span className="font-mono text-xs font-medium text-brand tabular-nums">
              {persen}%
            </span>
          </div>

          <div
            className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-muted"
            role="progressbar"
            aria-valuenow={persen}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Progres pendanaan ${campaign.title}`}
          >
            <div
              className="h-full rounded-full bg-brand transition-all duration-300"
              style={{ width: `${persen}%` }}
            />
          </div>

          <div className="mt-2.5 flex items-center justify-between text-xs text-ink-muted">
            <span className="font-mono tabular-nums">
              Target {formatRupiah(campaign.target_amount)}
            </span>
            <span className="inline-flex items-center gap-3">
              {campaign.wakif_count !== undefined && (
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Users size={14} aria-hidden="true" />
                  {campaign.wakif_count} Wakif
                </span>
              )}
              <span className="inline-flex items-center gap-1 tabular-nums">
                <CalendarBlank size={14} aria-hidden="true" />
                {campaign.status === 'PENGGALANGAN' ? `${sisaHari} hari` : 'Selesai'}
              </span>
            </span>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-border/80">
          <Link
            to={`/campaigns/${campaign.slug}`}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover active:scale-[0.98] transition-all"
          >
            Lihat Program
            <ArrowRight size={16} weight="bold" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function CampaignCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-lg border border-border bg-surface">
      <div className="aspect-[16/10] w-full animate-pulse bg-surface-muted" />
      <div className="p-5 space-y-3">
        <div className="h-5 w-4/5 animate-pulse rounded bg-surface-muted" />
        <div className="h-4 w-full animate-pulse rounded bg-surface-muted" />
        <div className="h-9 w-full animate-pulse rounded-md bg-surface-muted" />
        <div className="h-2 w-full animate-pulse rounded-full bg-surface-muted" />
        <div className="h-11 w-full animate-pulse rounded-md bg-surface-muted" />
      </div>
    </div>
  );
}
