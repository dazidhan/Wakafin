import { ShieldCheck } from '@phosphor-icons/react';

export function Footer() {
  return (
    <footer className="no-print border-t border-border bg-surface-subtle">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-md">
            <div className="flex items-center gap-2 text-ink">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-brand text-white">
                <ShieldCheck size={16} weight="bold" aria-hidden="true" />
              </span>
              <span className="text-base font-bold tracking-tight">Wakafin</span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Platform penyaluran dan transparansi siklus hidup dana Wakaf Melalui Uang khusus
              Nazhir lokal dengan akad digital dan Buku Kas terbuka.
            </p>
          </div>
          <div className="text-sm text-ink-muted md:text-right">
            <p className="font-medium text-ink-secondary">Proyek ICT dan Islam — Kelompok 4</p>
            <p className="mt-1">Wakaf-First · Sharia-by-Design · Semester 7 (2026)</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
