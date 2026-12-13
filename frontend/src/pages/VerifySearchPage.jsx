import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MagnifyingGlass, QrCode } from '@phosphor-icons/react';

export function VerifySearchPage() {
  const [code, setCode] = useState('');
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/verify/${encodeURIComponent(cleaned)}`);
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-14 sm:px-6 lg:px-8">
      <section className="rounded-2xl bg-surface p-6 sm:p-8 ring-1 ring-border/60 shadow-[var(--shadow-soft)]">
        <div className="flex items-center gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <QrCode size={22} weight="bold" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink">
              Verifikasi Sertifikat
            </h1>
            <p className="mt-0.5 text-sm text-ink-secondary">
              Cek keaslian Sertifikat Ikrar Wakaf Digital kapan saja tanpa perlu masuk akun
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="verify-code-input" className="block text-sm font-semibold text-ink">
              Nomor Sertifikat
            </label>
            <input
              id="verify-code-input"
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Contoh: WKF-2026-000123"
              className="min-h-11 w-full rounded-xl border border-border bg-surface px-3.5 font-mono text-sm uppercase text-ink placeholder:normal-case placeholder:font-sans placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>

          <button
            type="submit"
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover active:scale-[0.98] transition-all cursor-pointer shadow-xs"
          >
            <MagnifyingGlass size={18} weight="bold" aria-hidden="true" />
            Cek Sertifikat
          </button>
        </form>

        <p className="mt-5 text-xs leading-relaxed text-ink-muted">
          Atau pindai QR Code pada Sertifikat Ikrar Wakaf Digital Anda untuk langsung melihat hasil
          verifikasi
        </p>
      </section>
    </main>
  );
}
