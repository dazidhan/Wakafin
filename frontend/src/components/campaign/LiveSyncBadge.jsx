import { ArrowsClockwise, BellRinging } from '@phosphor-icons/react';

export function LiveSyncBadge({ lastSyncedAt, isSyncing, hasNewUpdate, onRefresh, onDismiss }) {
  const timeLabel = lastSyncedAt
    ? new Intl.DateTimeFormat('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }).format(lastSyncedAt)
    : 'Menyinkronkan...';

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-surface-subtle px-3.5 py-2.5 text-xs">
        <div className="flex items-center gap-2 text-ink-secondary">
          <span
            className="inline-block h-2 w-2 rounded-full bg-brand"
            aria-hidden="true"
          />
          <span className="font-semibold text-ink">Pembaruan Otomatis Aktif</span>
          <span className="text-ink-muted">·</span>
          <span className="font-mono text-ink-muted tabular-nums">
            Sinkron terakhir: {timeLabel}
          </span>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isSyncing}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-semibold text-ink-secondary hover:text-ink disabled:opacity-50 cursor-pointer"
        >
          <ArrowsClockwise
            size={14}
            className={isSyncing ? 'animate-spin' : ''}
            aria-hidden="true"
          />
          {isSyncing ? 'Memuat...' : 'Segarkan'}
        </button>
      </div>

      {hasNewUpdate && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-brand-border bg-brand-soft px-3.5 py-2.5 text-xs text-brand"
        >
          <span className="inline-flex items-center gap-2 font-semibold">
            <BellRinging size={16} weight="fill" aria-hidden="true" />
            Progres baru dari Nazhir telah diperbarui otomatis tanpa refresh manual.
          </span>
          <button
            type="button"
            onClick={onDismiss}
            className="font-semibold underline hover:text-brand-hover cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}
    </div>
  );
}
