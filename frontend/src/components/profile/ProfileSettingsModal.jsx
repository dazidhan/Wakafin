import { useEffect, useState } from 'react';
import {
  CheckCircle,
  Key,
  MapPin,
  UserCircle,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import { useAuth } from '../../context/AuthContext.jsx';
import { changeMyPassword, updateMyDomicile } from '../../services/authApi.js';
import { extractErrorMessage } from '../../services/api.js';
import { ROLE_LABEL } from '../../utils/formatters.js';
import { INDONESIA_PROVINCES } from '../../utils/provinces.js';

const TABS = [
  { key: 'DOMICILE', label: 'Domisili Akun', icon: MapPin },
  { key: 'PASSWORD', label: 'Ubah Password', icon: Key },
];

export function ProfileSettingsModal({ open, onClose }) {
  const { user, updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState('DOMICILE');

  const [province, setProvince] = useState('DKI Jakarta');
  const [city, setCity] = useState('');
  const [domicileSubmitting, setDomicileSubmitting] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSubmitting, setPasswordSubmitting] = useState(false);

  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (!open) return undefined;
    setProvince(user?.province || 'DKI Jakarta');
    setCity(user?.city || '');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setFeedback(null);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !domicileSubmitting && !passwordSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, user?.province, user?.city]);

  if (!open || !user) return null;

  const isBusy = domicileSubmitting || passwordSubmitting;
  const provinceOptions = INDONESIA_PROVINCES.includes(province)
    ? INDONESIA_PROVINCES
    : [province, ...INDONESIA_PROVINCES];

  const handleDomicileSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);
    if (city.trim().length < 2) {
      setFeedback({ type: 'error', text: 'Nama kota atau kabupaten minimal 2 karakter' });
      return;
    }

    setDomicileSubmitting(true);
    try {
      const updated = await updateMyDomicile({
        province: province.trim(),
        city: city.trim(),
      });
      updateUser(updated);
      setFeedback({ type: 'success', text: 'Domisili akun berhasil diperbarui' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: extractErrorMessage(err, 'Gagal memperbarui domisili akun'),
      });
    } finally {
      setDomicileSubmitting(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);

    if (!currentPassword) {
      setFeedback({ type: 'error', text: 'Masukkan password Anda saat ini' });
      return;
    }
    if (newPassword.length < 8) {
      setFeedback({ type: 'error', text: 'Password baru minimal 8 karakter' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setFeedback({ type: 'error', text: 'Konfirmasi password baru tidak sama' });
      return;
    }
    if (newPassword === currentPassword) {
      setFeedback({
        type: 'error',
        text: 'Password baru tidak boleh sama dengan password saat ini',
      });
      return;
    }

    setPasswordSubmitting(true);
    try {
      await changeMyPassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setFeedback({
        type: 'success',
        text: 'Password berhasil diperbarui, gunakan password baru pada login berikutnya',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: extractErrorMessage(err, 'Gagal memperbarui password akun'),
      });
    } finally {
      setPasswordSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-settings-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isBusy) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-xl border border-border bg-surface shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-soft text-brand">
              <UserCircle size={24} weight="duotone" aria-hidden="true" />
            </span>
            <div>
              <h2 id="profile-settings-title" className="text-base font-bold text-ink">
                Pengaturan Akun
              </h2>
              <p className="text-xs text-ink-secondary">
                {user.name} · {user.email} · {ROLE_LABEL[user.role] || user.role}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            aria-label="Tutup pengaturan akun"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-ink-secondary hover:bg-surface-subtle hover:text-ink cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-6 pt-4">
          <div
            className="inline-flex rounded-lg border border-border bg-surface-subtle p-1"
            role="tablist"
            aria-label="Menu Pengaturan Akun"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setActiveTab(tab.key);
                    setFeedback(null);
                  }}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-brand text-white'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  <Icon size={15} weight={isActive ? 'bold' : 'regular'} aria-hidden="true" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-6">
          {feedback && (
            <div
              role={feedback.type === 'error' ? 'alert' : 'status'}
              className={`mb-4 flex items-start gap-2.5 rounded-md border px-3.5 py-2.5 text-xs ${
                feedback.type === 'success'
                  ? 'border-status-success-border bg-status-success-bg text-status-success-text'
                  : 'border-red-200 bg-danger-bg text-danger'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle size={16} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
              ) : (
                <WarningCircle size={16} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {activeTab === 'DOMICILE' ? (
            <form onSubmit={handleDomicileSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="profile-province" className="block text-sm font-semibold text-ink">
                  Provinsi Domisili
                </label>
                <select
                  id="profile-province"
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  className="min-h-11 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                >
                  {provinceOptions.map((prov) => (
                    <option key={prov} value={prov}>
                      {prov}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="profile-city" className="block text-sm font-semibold text-ink">
                  Kota / Kabupaten
                </label>
                <input
                  id="profile-city"
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Contoh: Kota Bandung"
                  className="min-h-11 w-full rounded-md border border-border bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </div>

              <p className="text-xs text-ink-muted">
                Domisili membantu menampilkan sebaran wilayah wakif secara agregat pada analitik
                program tanpa membuka identitas pribadi Anda
              </p>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={domicileSubmitting}
                  className="inline-flex min-h-11 items-center rounded-md border border-border px-4 text-sm font-medium text-ink-secondary hover:bg-surface-subtle cursor-pointer"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={domicileSubmitting}
                  className="inline-flex min-h-11 items-center rounded-md bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-60 cursor-pointer"
                >
                  {domicileSubmitting ? 'Menyimpan...' : 'Simpan Domisili'}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="profile-current-pw" className="block text-sm font-semibold text-ink">
                  Password Saat Ini
                </label>
                <input
                  id="profile-current-pw"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Masukkan password Anda saat ini"
                  className="min-h-11 w-full rounded-md border border-border bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="profile-new-pw" className="block text-sm font-semibold text-ink">
                  Password Baru
                </label>
                <input
                  id="profile-new-pw"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                  className="min-h-11 w-full rounded-md border border-border bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="profile-confirm-pw" className="block text-sm font-semibold text-ink">
                  Konfirmasi Password Baru
                </label>
                <input
                  id="profile-confirm-pw"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi password baru"
                  className="min-h-11 w-full rounded-md border border-border bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={passwordSubmitting}
                  className="inline-flex min-h-11 items-center rounded-md border border-border px-4 text-sm font-medium text-ink-secondary hover:bg-surface-subtle cursor-pointer"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={passwordSubmitting}
                  className="inline-flex min-h-11 items-center rounded-md bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-60 cursor-pointer"
                >
                  {passwordSubmitting ? 'Memperbarui...' : 'Perbarui Password'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
