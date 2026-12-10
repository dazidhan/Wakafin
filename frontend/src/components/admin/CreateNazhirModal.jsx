import { useState } from 'react';
import { X, WarningCircle, UserPlus } from '@phosphor-icons/react';

const PROVINCES = [
  'DKI Jakarta',
  'Jawa Barat',
  'Banten',
  'Jawa Tengah',
  'DI Yogyakarta',
  'Jawa Timur',
  'Sumatera Utara',
  'Sumatera Barat',
  'Kalimantan Selatan',
  'Sulawesi Selatan',
  'Lainnya',
];

export function CreateNazhirModal({ isOpen, onClose, onSubmit, submitting, error }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    province: 'DKI Jakarta',
    city: '',
  });
  const [localError, setLocalError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    if (form.password.length < 8) {
      setLocalError('Password minimal 8 karakter');
      return;
    }
    const ok = await onSubmit(form);
    if (ok) {
      setForm({
        name: '',
        email: '',
        password: '',
        province: 'DKI Jakarta',
        city: '',
      });
    }
  };

  const displayError = localError || error;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-nazhir-title"
    >
      <div className="my-8 w-full max-w-lg rounded-xl border border-border bg-surface shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-2">
            <UserPlus size={20} weight="bold" className="text-brand" aria-hidden="true" />
            <h2 id="create-nazhir-title" className="text-base font-bold text-ink">
              Tambah Akun Pengelola Nazhir
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form tambah Nazhir"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-ink-muted hover:bg-surface-subtle cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {displayError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-red-200 bg-danger-bg px-3.5 py-2.5 text-xs text-danger"
            >
              <WarningCircle size={16} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{displayError}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="nazhir-name" className="block text-sm font-semibold text-ink">
              Nama Lembaga / Pengelola Nazhir
            </label>
            <input
              id="nazhir-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Contoh: DKM Masjid Al-Hidayah"
              className="min-h-11 w-full rounded-md border border-border px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="nazhir-email" className="block text-sm font-semibold text-ink">
              Email Resmi Nazhir
            </label>
            <input
              id="nazhir-email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="dkm.alhidayah@wakafin.id"
              className="min-h-11 w-full rounded-md border border-border px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="nazhir-pass" className="block text-sm font-semibold text-ink">
              Password Awal
            </label>
            <input
              id="nazhir-pass"
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Minimal 8 karakter"
              className="min-h-11 w-full rounded-md border border-border px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="nazhir-prov" className="block text-sm font-semibold text-ink">
                Provinsi
              </label>
              <select
                id="nazhir-prov"
                value={form.province}
                onChange={(e) => setForm({ ...form, province: e.target.value })}
                className="min-h-11 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              >
                {PROVINCES.map((prov) => (
                  <option key={prov} value={prov}>
                    {prov}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="nazhir-city" className="block text-sm font-semibold text-ink">
                Kota / Kabupaten
              </label>
              <input
                id="nazhir-city"
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="Contoh: Kota Bandung"
                className="min-h-11 w-full rounded-md border border-border px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-11 items-center justify-center rounded-md border border-border px-4 text-sm font-medium text-ink-secondary hover:bg-surface-subtle cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Membuat Akun...' : 'Buat Akun Nazhir'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
