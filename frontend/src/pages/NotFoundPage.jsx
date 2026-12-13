import { Link } from 'react-router-dom';
import { ArrowLeft, Compass, MapTrifold } from '@phosphor-icons/react';

export function NotFoundPage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col items-center justify-center px-4 py-20 text-center sm:px-6 lg:px-8">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-soft text-brand">
        <Compass size={34} weight="duotone" aria-hidden="true" />
      </div>

      <p className="mt-5 font-mono text-xs font-semibold text-brand">
        404 · Halaman Tidak Ditemukan
      </p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        Halaman yang Anda cari tidak ditemukan
      </h1>
      <p className="mt-3 max-w-[52ch] text-sm leading-relaxed text-ink-secondary">
        Tautan yang Anda buka mungkin sudah berpindah atau alamatnya keliru. Silakan kembali ke
        beranda atau jelajahi program wakaf lainnya
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-hover active:scale-[0.98] transition-all shadow-xs"
        >
          <ArrowLeft size={16} weight="bold" aria-hidden="true" />
          Kembali ke Beranda
        </Link>
        <Link
          to="/peta-program"
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-surface-subtle px-5 text-sm font-semibold text-ink ring-1 ring-border/80 hover:bg-brand-soft/60 transition-colors"
        >
          <MapTrifold size={17} weight="duotone" className="text-brand" aria-hidden="true" />
          Lihat Peta Program
        </Link>
      </div>
    </main>
  );
}
