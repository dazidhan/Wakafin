import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { SignIn, WarningCircle } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext.jsx';
import { extractErrorMessage } from '../services/api.js';
import {
  getHomeRouteForRole,
  resolveSafePostLoginRedirect,
} from '../utils/authRedirect.js';

export function LoginPage() {
  const { login, user: currentUser, isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isLoading && isAuthenticated && currentUser) {
    return <Navigate to={getHomeRouteForRole(currentUser.role)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const user = await login(form);
      const destination = resolveSafePostLoginRedirect(location.state?.from, user.role);
      navigate(destination, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Gagal masuk. Periksa kembali email dan kata sandi Anda'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        <div className="rounded-2xl bg-surface p-6 sm:p-8 ring-1 ring-border/60 shadow-[var(--shadow-soft)] lg:col-span-7">
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-[28px]">
            Masuk ke Akun Wakafin
          </h1>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Pantau riwayat wakaf, cek status pembayaran, dan unduh Sertifikat Ikrar Wakaf Digital Anda
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger"
            >
              <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-sm font-semibold text-ink">
                Alamat Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="nama@email.com"
                className="min-h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="block text-sm font-semibold text-ink">
                Kata Sandi
              </label>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Masukkan kata sandi"
                className="min-h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover active:scale-[0.98] disabled:opacity-60 transition-all cursor-pointer shadow-xs"
            >
              <SignIn size={18} weight="bold" aria-hidden="true" />
              {submitting ? 'Memproses...' : 'Masuk'}
            </button>
          </form>

          <p className="mt-6 text-sm text-ink-secondary">
            Belum memiliki akun Wakif?{' '}
            <Link to="/register" className="font-semibold text-brand hover:underline">
              Daftar sekarang
            </Link>
          </p>
        </div>

        <aside className="rounded-2xl bg-surface-subtle p-6 sm:p-7 lg:col-span-5">
          <h2 className="text-base font-bold text-ink">Privasi Anda Terjaga</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
            Kami hanya meminta data seperlunya—tanpa NIK, foto KTP, atau alamat rumah lengkap
          </p>
          <ul className="mt-5 divide-y divide-border/70 border-t border-border/70 text-sm text-ink-secondary">
            <li className="py-3">
              Nama dan domisili hanya dipakai untuk Sertifikat Ikrar Wakaf Digital serta ringkasan
              asal daerah pewakif
            </li>
            <li className="py-3">
              Anda tetap dapat menyembunyikan nama sebagai <strong>Hamba Allah</strong> di daftar
              publik saat berwakaf
            </li>
          </ul>
        </aside>
      </div>
    </main>
  );
}
