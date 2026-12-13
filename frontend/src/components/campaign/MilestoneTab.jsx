import { FlagCheckered, Info } from '@phosphor-icons/react';
import { formatDateID, MILESTONE_PHASE_LABEL } from '../../utils/formatters.js';

const PHASE_BADGE = {
  PENGADAAN: 'bg-status-amber-bg text-status-amber-text border border-amber-200',
  AKTIF: 'bg-status-teal-bg text-status-teal-text border border-teal-200',
  PEMELIHARAAN: 'bg-brand-soft text-brand border border-brand-border',
  PENUTUPAN: 'bg-surface-muted text-ink-secondary border border-border',
};

export function MilestoneTab({ milestonesData }) {
  const milestones = milestonesData?.milestones || [];
  const closureNote = milestonesData?.closure_note;

  return (
    <div className="space-y-5">
      {closureNote && (
        <div className="rounded-2xl border border-amber-200 bg-status-amber-bg p-4 text-sm text-status-amber-text">
          <p className="flex items-center gap-2 font-bold">
            <Info size={18} weight="fill" aria-hidden="true" />
            Catatan Penyesuaian Program Wakaf
          </p>
          <p className="mt-1.5 leading-relaxed">{closureNote}</p>
        </div>
      )}

      {milestones.length === 0 ? (
        <div className="rounded-2xl bg-surface-subtle p-8 text-center">
          <FlagCheckered size={28} className="mx-auto text-ink-muted" aria-hidden="true" />
          <p className="mt-2 text-sm font-semibold text-ink">Belum ada kabar perkembangan</p>
          <p className="mt-1 text-xs text-ink-muted">
            Nazhir akan membagikan foto pembangunan dan pemanfaatan fasilitas di sini
          </p>
        </div>
      ) : (
        <ol className="relative space-y-5 border-l-2 border-border/70 pl-6">
          {milestones.map((item) => (
            <li
              key={item.id}
              className="relative rounded-2xl bg-surface p-5 sm:p-6 ring-1 ring-border/60 shadow-[var(--shadow-soft)]"
            >
              <span
                className="absolute -left-[33px] top-6 h-3.5 w-3.5 rounded-full border-2 border-brand bg-surface"
                aria-hidden="true"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    PHASE_BADGE[item.phase] || PHASE_BADGE.PENGADAAN
                  }`}
                >
                  {MILESTONE_PHASE_LABEL[item.phase] || item.phase}
                </span>
                <time className="text-xs text-ink-muted">{formatDateID(item.created_at)}</time>
              </div>
              <h3 className="mt-2.5 text-base font-bold text-ink">{item.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                {item.description}
              </p>
              {item.photo_url && (
                <img
                  src={item.photo_url}
                  alt={item.title}
                  loading="lazy"
                  className="mt-4 max-h-72 w-full rounded-xl object-cover ring-1 ring-border/60"
                />
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
