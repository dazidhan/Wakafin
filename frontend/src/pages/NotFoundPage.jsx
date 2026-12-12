import { Link } from 'react-router-dom';
import { ArrowLeft, Compass, MapTrifold } from '@phosphor-icons/react';

export function NotFoundPage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col items-center justify-center px-4 py-20 text-center sm:px-6 lg:px-8">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-brand-border bg-brand-soft text-brand">
        <Compass size={36} weight="duotone" aria-hidden="true" />
      </div>

      <p className="mt-5 font-mono text-xs font-bold uppercase tracking-[0.2em] text-brand">
        Galat 404
      </p>
      <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
        Halaman yang Anda cari tidak ditemukan
      </h1>
      <p className="mt-3 max-w-[52ch] text-sm leading-relaxed text-ink-secondary">
        Tautan yang Anda tuju mungkin sudah dipindahkan atau alamatnya kurang tepat, silakan kembali
        ke beranda atau jelajahi program wakaf yang sedang berjalan
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover active:scale-[0.98] transition-all"
        >
          <ArrowLeft size={16} weight="bold" aria-hidden="true" />
          Kembali ke Beranda
        </Link>
        <Link
          to="/peta-program"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-brand-border bg-surface-subtle px-5 text-sm font-semibold text-ink hover:bg-brand-soft/60 transition-colors"
        >
          <MapTrifold size={17} weight="duotone" className="text-brand" aria-hidden="true" />
          Lihat Peta Program
        </Link>
      </div>
    </main>
  );
}
