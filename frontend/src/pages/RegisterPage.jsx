import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { UserPlus, WarningCircle } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext.jsx';
import { extractErrorMessage } from '../services/api.js';
import { INDONESIA_PROVINCES } from '../utils/provinces.js';
import { getHomeRouteForRole } from '../utils/authRedirect.js';

export function RegisterPage() {
  const { register, user: currentUser, isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    province: 'DKI Jakarta',
    city: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isLoading && isAuthenticated && currentUser) {
    return <Navigate to={getHomeRouteForRole(currentUser.role)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 8) {
      setError('Kata sandi minimal 8 karakter');
      return;
    }

    setSubmitting(true);
    try {
      await register(form);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Pendaftaran gagal. Periksa kembali data Anda'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-lg border border-border bg-surface p-6 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-ink">Daftar Akun Wakif</h1>
        <p className="mt-1.5 text-sm text-ink-secondary">
          Buat akun untuk mulai berwakaf, memantau penyaluran dana, dan menerima Sertifikat Ikrar
          Wakaf Digital
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-md border border-red-200 bg-danger-bg px-4 py-3 text-sm text-danger"
          >
            <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="reg-name" className="block text-sm font-semibold text-ink">
              Nama Lengkap
            </label>
            <input
              id="reg-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Contoh: Ahmad Fauzi"
              className="min-h-11 w-full rounded-md border border-border bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
            <p className="text-xs text-ink-muted">
              Nama ini akan tercantum pada Sertifikat Ikrar Wakaf Digital Anda
            </p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-email" className="block text-sm font-semibold text-ink">
              Alamat Email
            </label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="nama@email.com"
              className="min-h-11 w-full rounded-md border border-border bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-password" className="block text-sm font-semibold text-ink">
              Kata Sandi
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Minimal 8 karakter"
              className="min-h-11 w-full rounded-md border border-border bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="reg-province" className="block text-sm font-semibold text-ink">
                Provinsi Domisili
              </label>
              <select
                id="reg-province"
                value={form.province}
                onChange={(e) => setForm({ ...form, province: e.target.value })}
                className="min-h-11 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              >
                {INDONESIA_PROVINCES.map((prov) => (
                  <option key={prov} value={prov}>
                    {prov}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-city" className="block text-sm font-semibold text-ink">
                Kota / Kabupaten
              </label>
              <input
                id="reg-city"
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="Contoh: Jakarta Selatan"
                className="min-h-11 w-full rounded-md border border-border bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover active:scale-[0.98] disabled:opacity-60 transition-all cursor-pointer"
          >
            <UserPlus size={18} weight="bold" aria-hidden="true" />
            {submitting ? 'Mendaftarkan...' : 'Buat Akun Wakif'}
          </button>
        </form>

        <p className="mt-6 text-sm text-ink-secondary">
          Sudah punya akun?{' '}
          <Link to="/login" className="font-semibold text-brand hover:underline">
            Masuk di sini
          </Link>
        </p>
      </div>
    </main>
  );
}
