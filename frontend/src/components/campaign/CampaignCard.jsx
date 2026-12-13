import { Link } from 'react-router-dom';
import { CalendarBlank, ArrowRight, Users, MapPin, SealCheck } from '@phosphor-icons/react';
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
    <article className="group flex flex-col overflow-hidden rounded-2xl bg-surface ring-1 ring-border/60 shadow-[var(--shadow-soft)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-hover)] hover:ring-brand-border/80">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-muted">
        <img
          src={campaign.banner_url}
          alt={campaign.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
        <span
          className={`absolute left-3.5 top-3.5 inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold shadow-xs ${statusInfo.badgeClass}`}
        >
          {statusInfo.label}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-6">
        {campaign.location_name && (
          <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-brand">
            <MapPin size={13} weight="fill" className="shrink-0" aria-hidden="true" />
            <span className="truncate">{campaign.location_name}</span>
          </p>
        )}

        <h3 className="text-[19px] font-bold leading-snug text-ink line-clamp-2 group-hover:text-brand transition-colors">
          {campaign.title}
        </h3>

        <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-ink-secondary">
          <SealCheck
            size={15}
            weight="fill"
            className="shrink-0 text-status-success-text"
            aria-hidden="true"
          />
          <span className="truncate">
            Dikelola oleh{' '}
            <strong className="font-semibold text-ink">
              {campaign.nazhir?.organization_name || 'Nazhir Amanah Nusantara'}
            </strong>
          </span>
        </p>

        <p className="mt-2 text-sm leading-relaxed text-ink-secondary line-clamp-2">
          {campaign.description}
        </p>

        <div className="mt-4 rounded-xl bg-surface-subtle px-3.5 py-2.5 text-xs text-ink-secondary">
          <span className="font-semibold text-brand tabular-nums">
            {formatRupiah(campaign.unit_price)}
          </span>{' '}
          setara <span className="font-semibold text-ink">{campaign.unit_name}</span>
        </div>

        <div className="mt-auto pt-5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-display text-lg font-bold text-ink tabular-nums">
              {formatRupiah(campaign.collected_amount)}
            </span>
            <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand tabular-nums">
              {persen}%
            </span>
          </div>

          <div
            className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-surface-muted"
            role="progressbar"
            aria-valuenow={persen}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Progres penggalangan wakaf ${campaign.title}`}
          >
            <div
              className="h-full rounded-full bg-brand transition-all duration-500"
              style={{ width: `${persen}%` }}
            />
          </div>

          <div className="mt-3 flex items-center justify-between text-xs text-ink-muted">
            <span className="tabular-nums">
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
                {campaign.status === 'PENGGALANGAN'
                  ? `${sisaHari} hari`
                  : campaign.status === 'DITUTUP'
                    ? 'Berakhir'
                    : 'Target tercapai'}
              </span>
            </span>
          </div>
        </div>

        <div className="mt-5">
          <Link
            to={`/campaigns/${campaign.slug}`}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover active:scale-[0.98] transition-all"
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
    <div className="flex flex-col overflow-hidden rounded-2xl bg-surface ring-1 ring-border/60 shadow-[var(--shadow-soft)]">
      <div className="aspect-[16/10] w-full animate-pulse bg-surface-muted" />
      <div className="p-6 space-y-3">
        <div className="h-5 w-4/5 animate-pulse rounded-lg bg-surface-muted" />
        <div className="h-4 w-full animate-pulse rounded-lg bg-surface-muted" />
        <div className="h-10 w-full animate-pulse rounded-xl bg-surface-muted" />
        <div className="h-2 w-full animate-pulse rounded-full bg-surface-muted" />
        <div className="h-11 w-full animate-pulse rounded-xl bg-surface-muted" />
      </div>
    </div>
  );
}
