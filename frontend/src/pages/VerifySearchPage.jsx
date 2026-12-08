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
      <section className="rounded-lg border border-border bg-surface p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-md bg-brand-soft text-brand border border-brand-border">
            <QrCode size={22} weight="bold" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink">
              Verifikasi Sertifikat Ikrar Wakaf
            </h1>
            <p className="mt-0.5 text-sm text-ink-secondary">
              Periksa keabsahan sertifikat wakaf secara publik tanpa perlu masuk ke akun
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="verify-code-input" className="block text-sm font-semibold text-ink">
              Nomor Registrasi Sertifikat
            </label>
            <input
              id="verify-code-input"
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Contoh: WKF-2026-DEMO01"
              className="min-h-11 w-full rounded-md border border-border bg-surface px-3.5 font-mono text-sm uppercase text-ink placeholder:normal-case placeholder:font-sans placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>

          <button
            type="submit"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover active:scale-[0.98] transition-all cursor-pointer"
          >
            <MagnifyingGlass size={18} weight="bold" aria-hidden="true" />
            Periksa Keabsahan Sertifikat
          </button>
        </form>

        <p className="mt-5 text-xs leading-relaxed text-ink-muted">
          Anda juga dapat memindai QR Code yang tertera pada Sertifikat Ikrar Wakaf Digital untuk
          langsung menuju halaman hasil verifikasi
        </p>
      </section>
    </main>
  );
}
