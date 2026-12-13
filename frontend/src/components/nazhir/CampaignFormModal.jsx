import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Plus, Trash, X, WarningCircle } from '@phosphor-icons/react';
import { ModalShell } from '../common/ModalShell.jsx';
import { getCampaignPackages } from '../../utils/calculator.js';

const LocationPickerMap = lazy(() =>
  import('./LocationPickerMap.jsx').then((m) => ({ default: m.LocationPickerMap }))
);

const MAX_BYTES = 3 * 1024 * 1024;

export function CampaignFormModal({ isOpen, onClose, initialData, onSubmit, submitting, error }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    target_amount: '',
    deadline: '',
    nazhir_contact: '',
    location_name: '',
    latitude: '',
    longitude: '',
    banner_url: '',
  });
  const [packages, setPackages] = useState([{ id: 'pkg-1', name: '', price: '' }]);
  const [file, setFile] = useState(null);
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (initialData) {
      setForm({
        title: initialData.title || '',
        description: initialData.description || '',
        target_amount: String(initialData.target_amount || ''),
        deadline: initialData.deadline ? initialData.deadline.slice(0, 10) : '',
        nazhir_contact: initialData.nazhir_contact || '',
        location_name: initialData.location_name || '',
        latitude:
          initialData.latitude !== null && initialData.latitude !== undefined
            ? String(initialData.latitude)
            : '',
        longitude:
          initialData.longitude !== null && initialData.longitude !== undefined
            ? String(initialData.longitude)
            : '',
        banner_url: initialData.banner_url || '',
      });
      const existingPkgs = getCampaignPackages(initialData);
      setPackages(
        existingPkgs.map((p, idx) => ({
          id: p.id || `pkg-${idx + 1}`,
          name: p.name || '',
          price: p.price ? String(p.price) : '',
        }))
      );
    } else {
      setForm({
        title: '',
        description: '',
        target_amount: '',
        deadline: '',
        nazhir_contact: '',
        location_name: '',
        latitude: '',
        longitude: '',
        banner_url: '',
      });
      setPackages([{ id: 'pkg-1', name: '', price: '' }]);
    }
    setFile(null);
    setLocalError('');
  }, [initialData, isOpen]);

  const handlePickLocation = useCallback(({ latitude, longitude, suggestedAddress }) => {
    setForm((prev) => ({
      ...prev,
      latitude: String(latitude),
      longitude: String(longitude),
      location_name: suggestedAddress || prev.location_name,
    }));
  }, []);

  const handleClearLocation = useCallback(() => {
    setForm((prev) => ({
      ...prev,
      latitude: '',
      longitude: '',
    }));
  }, []);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    setLocalError('');
    if (!selected) {
      setFile(null);
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(selected.type)) {
      setLocalError('Format gambar harus JPG, PNG, atau WEBP');
      return;
    }
    if (selected.size > MAX_BYTES) {
      setLocalError('Ukuran gambar maksimal 3 MB');
      return;
    }
    setFile(selected);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalError('');

    const hasLat = form.latitude.trim() !== '';
    const hasLng = form.longitude.trim() !== '';
    if (hasLat !== hasLng) {
      setLocalError('Titik lokasi pada peta belum lengkap. Silakan tandai ulang lokasinya');
      return;
    }

    const targetNum = Number(form.target_amount);
    const cleanedPackages = packages.map((pkg, idx) => ({
      id: pkg.id || `pkg-${idx + 1}`,
      name: String(pkg.name || '').trim(),
      price: Number(pkg.price),
    }));

    for (let i = 0; i < cleanedPackages.length; i += 1) {
      const pkg = cleanedPackages[i];
      if (pkg.name.length < 2) {
        setLocalError(`Nama Paket #${i + 1} minimal 2 karakter`);
        return;
      }
      if (!Number.isInteger(pkg.price) || pkg.price < 1000) {
        setLocalError(`Harga Paket #${i + 1} minimal Rp 1.000`);
        return;
      }
      if (Number.isFinite(targetNum) && targetNum > 0 && pkg.price > targetNum) {
        setLocalError(`Harga Paket #${i + 1} tidak boleh melebihi Target Dana program`);
        return;
      }
    }

    const primaryPkg = cleanedPackages[0];
    const fd = new FormData();
    fd.append('title', form.title);
    fd.append('description', form.description);
    fd.append('target_amount', form.target_amount);
    fd.append('unit_name', primaryPkg.name);
    fd.append('unit_price', String(primaryPkg.price));
    fd.append('unit_packages', JSON.stringify(cleanedPackages));
    fd.append('deadline', new Date(`${form.deadline}T23:59:59.000Z`).toISOString());
    fd.append('nazhir_contact', form.nazhir_contact);
    if (form.location_name.trim() !== '' || initialData) {
      fd.append('location_name', form.location_name.trim());
    }
    if (hasLat && hasLng) {
      fd.append('latitude', form.latitude.trim());
      fd.append('longitude', form.longitude.trim());
    } else if (initialData) {
      fd.append('latitude', '');
      fd.append('longitude', '');
    }
    if (file) {
      fd.append('banner', file);
    } else if (form.banner_url) {
      fd.append('banner_url', form.banner_url);
    }

    onSubmit(fd);
  };

  const displayError = localError || error;

  return (
    <ModalShell
      open={isOpen}
      onClose={onClose}
      busy={submitting}
      maxWidthClass="max-w-2xl"
      labelledBy="campaign-modal-title"
    >
      <div className="flex shrink-0 items-center justify-between border-b border-border px-6 py-4">
        <h2 id="campaign-modal-title" className="text-base font-bold text-ink">
          {initialData ? 'Ubah Program Wakaf' : 'Buat Program Wakaf Baru'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          aria-label="Tutup formulir program wakaf"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-ink-muted hover:bg-surface-subtle cursor-pointer"
        >
          <X size={20} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {displayError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-danger-border bg-danger-bg px-3.5 py-2.5 text-xs text-danger"
            >
              <WarningCircle size={16} weight="fill" className="mt-0.5 shrink-0" />
              <span>{displayError}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="camp-title" className="block text-sm font-semibold text-ink">
              Judul Program Wakaf
            </label>
            <input
              id="camp-title"
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Contoh: Wakaf Sumur Bor Desa Sukamaju"
              className="min-h-11 w-full rounded-xl border border-border px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="camp-desc" className="block text-sm font-semibold text-ink">
              Deskripsi Aset &amp; Penerima Manfaat
            </label>
            <textarea
              id="camp-desc"
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Jelaskan spesifikasi aset fisik yang akan diadakan dan manfaatnya"
              className="w-full rounded-xl border border-border px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="camp-target" className="block text-sm font-semibold text-ink">
                Target Dana (Rp)
              </label>
              <input
                id="camp-target"
                type="number"
                min={10000}
                required
                value={form.target_amount}
                onChange={(e) => setForm({ ...form, target_amount: e.target.value })}
                className="min-h-11 w-full rounded-xl border border-border px-3.5 text-sm text-ink tabular-nums focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="camp-deadline" className="block text-sm font-semibold text-ink">
                Tenggat Waktu
              </label>
              <input
                id="camp-deadline"
                type="date"
                required
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                className="min-h-11 w-full rounded-xl border border-border px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>
          </div>

          <div className="border-t border-border/70 pt-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-ink">
                  Pilihan Paket Wakaf (1 s.d. 4 Paket)
                </p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Wakif dapat memilih paket di bawah atau berwakaf nominal bebas mulai Rp 10.000
                </p>
              </div>
              {packages.length < 4 && (
                <button
                  type="button"
                  onClick={() =>
                    setPackages((prev) => [
                      ...prev,
                      { id: `pkg-${prev.length + 1}`, name: '', price: '' },
                    ])
                  }
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-brand-border bg-brand-soft px-3 text-xs font-semibold text-brand hover:bg-brand hover:text-white transition-colors cursor-pointer"
                >
                  <Plus size={14} weight="bold" aria-hidden="true" />
                  Tambah Opsi Paket
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {packages.map((pkg, idx) => (
                <div
                  key={pkg.id || idx}
                  className="grid grid-cols-1 gap-2.5 rounded-xl bg-surface-subtle p-3.5 sm:grid-cols-12 sm:items-end"
                >
                  <div className="space-y-1 sm:col-span-6">
                    <label
                      htmlFor={`camp-pkg-name-${idx}`}
                      className="flex items-center gap-1.5 text-xs font-semibold text-ink-secondary"
                    >
                      <span>Nama Paket #{idx + 1}</span>
                      {idx === 0 && (
                        <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand">
                          Utama
                        </span>
                      )}
                    </label>
                    <input
                      id={`camp-pkg-name-${idx}`}
                      type="text"
                      required
                      value={pkg.name}
                      onChange={(e) =>
                        setPackages((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row))
                        )
                      }
                      placeholder={
                        idx === 0
                          ? 'Contoh: 1 Sak Semen'
                          : idx === 1
                            ? 'Contoh: 1 Meter Keramik Lantai'
                            : 'Contoh: 1 Paket Material Lengkap'
                      }
                      className="min-h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                    />
                  </div>

                  <div
                    className={`space-y-1 ${packages.length > 1 ? 'sm:col-span-5' : 'sm:col-span-6'}`}
                  >
                    <label
                      htmlFor={`camp-pkg-price-${idx}`}
                      className="block text-xs font-semibold text-ink-secondary"
                    >
                      Harga per Paket (Rp)
                    </label>
                    <input
                      id={`camp-pkg-price-${idx}`}
                      type="number"
                      min={1000}
                      required
                      value={pkg.price}
                      onChange={(e) =>
                        setPackages((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, price: e.target.value } : row
                          )
                        )
                      }
                      placeholder="100000"
                      className="min-h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink tabular-nums focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                    />
                  </div>

                  {packages.length > 1 && (
                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          setPackages((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label={`Hapus Paket ${idx + 1}`}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-danger-border bg-surface text-danger hover:bg-danger-bg cursor-pointer"
                      >
                        <Trash size={15} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="camp-contact" className="block text-sm font-semibold text-ink">
              Kontak Resmi &amp; Pengaduan Nazhir
            </label>
            <input
              id="camp-contact"
              type="text"
              required
              value={form.nazhir_contact}
              onChange={(e) => setForm({ ...form, nazhir_contact: e.target.value })}
              placeholder="Contoh: nazhir@wakafin.id | WA 0812-3456-7890"
              className="min-h-11 w-full rounded-xl border border-border px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>

          <div className="border-t border-border/70 pt-5 space-y-3">
            <div>
              <p className="text-sm font-semibold text-ink">Lokasi &amp; Titik Peta Program (Opsional)</p>
              <p className="mt-0.5 text-xs text-ink-muted">
                Tandai titik aset pada peta agar program tampil akurat di Peta Program Nusantara
              </p>
            </div>

            <Suspense
              fallback={
                <div className="h-[280px] w-full animate-pulse rounded-xl bg-surface-muted" />
              }
            >
              <LocationPickerMap
                latitude={form.latitude !== '' ? Number(form.latitude) : null}
                longitude={form.longitude !== '' ? Number(form.longitude) : null}
                onPickLocation={handlePickLocation}
                onClearLocation={handleClearLocation}
              />
            </Suspense>

            <div className="space-y-1.5 pt-1">
              <label htmlFor="camp-location" className="block text-xs font-semibold text-ink-secondary">
                Alamat / Nama Lokasi (otomatis terisi dari peta dan dapat disesuaikan)
              </label>
              <input
                id="camp-location"
                type="text"
                maxLength={160}
                value={form.location_name}
                onChange={(e) => setForm({ ...form, location_name: e.target.value })}
                placeholder="Contoh: Masjid Al-Falah, Kec. Baleendah, Kabupaten Bandung, Jawa Barat"
                className="min-h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>
          </div>

          <div className="border-t border-border/70 pt-5 space-y-1.5">
            <label htmlFor="camp-banner" className="block text-sm font-semibold text-ink">
              Unggah Foto Sampul Program (JPG, PNG, WEBP, maks. 3 MB)
            </label>
            <input
              id="camp-banner"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="block w-full text-sm text-ink-secondary file:mr-3 file:min-h-10 file:rounded-xl file:border file:border-border file:bg-surface-subtle file:px-3.5 file:text-xs file:font-semibold file:text-ink hover:file:bg-surface-muted"
            />
          </div>
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-2.5 border-t border-border bg-surface px-6 py-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border px-4 text-sm font-medium text-ink-secondary hover:bg-surface-subtle cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Menyimpan...' : initialData ? 'Simpan Perubahan' : 'Buat Program'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
