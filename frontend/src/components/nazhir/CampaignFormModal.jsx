import { useEffect, useState } from 'react';
import { X, WarningCircle } from '@phosphor-icons/react';
import { ModalShell } from '../common/ModalShell.jsx';

const MAX_BYTES = 3 * 1024 * 1024;

export function CampaignFormModal({ isOpen, onClose, initialData, onSubmit, submitting, error }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    target_amount: '',
    unit_name: '',
    unit_price: '',
    deadline: '',
    nazhir_contact: '',
    location_name: '',
    latitude: '',
    longitude: '',
    banner_url: '',
  });
  const [file, setFile] = useState(null);
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (initialData) {
      setForm({
        title: initialData.title || '',
        description: initialData.description || '',
        target_amount: String(initialData.target_amount || ''),
        unit_name: initialData.unit_name || '',
        unit_price: String(initialData.unit_price || ''),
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
    } else {
      setForm({
        title: '',
        description: '',
        target_amount: '',
        unit_name: '',
        unit_price: '',
        deadline: '',
        nazhir_contact: '',
        location_name: '',
        latitude: '',
        longitude: '',
        banner_url: '',
      });
    }
    setFile(null);
    setLocalError('');
  }, [initialData, isOpen]);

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
      setLocalError('Ukuran file maksimal 3 MB');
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
      setLocalError('Latitude dan longitude harus diisi bersamaan jika menyertakan titik peta');
      return;
    }

    const fd = new FormData();
    fd.append('title', form.title);
    fd.append('description', form.description);
    fd.append('target_amount', form.target_amount);
    fd.append('unit_name', form.unit_name);
    fd.append('unit_price', form.unit_price);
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
          {initialData ? 'Edit Program Wakaf' : 'Buat Program Wakaf Baru'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          aria-label="Tutup form kampanye"
          className="inline-flex h-10 w-10 items-center justify-center rounded-md text-ink-muted hover:bg-surface-subtle cursor-pointer"
        >
          <X size={20} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {displayError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-red-200 bg-danger-bg px-3.5 py-2.5 text-xs text-danger"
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
              className="min-h-11 w-full rounded-md border border-border px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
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
              className="w-full rounded-md border border-border px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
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
                className="min-h-11 w-full rounded-md border border-border px-3.5 font-mono text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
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
                className="min-h-11 w-full rounded-md border border-border px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="camp-unit-name" className="block text-sm font-semibold text-ink">
                Nama Satuan Unit Aset
              </label>
              <input
                id="camp-unit-name"
                type="text"
                required
                value={form.unit_name}
                onChange={(e) => setForm({ ...form, unit_name: e.target.value })}
                placeholder="Contoh: 1 Sak Semen"
                className="min-h-11 w-full rounded-md border border-border px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="camp-unit-price" className="block text-sm font-semibold text-ink">
                Harga per Unit (Rp)
              </label>
              <input
                id="camp-unit-price"
                type="number"
                min={1000}
                required
                value={form.unit_price}
                onChange={(e) => setForm({ ...form, unit_price: e.target.value })}
                className="min-h-11 w-full rounded-md border border-border px-3.5 font-mono text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="camp-contact" className="block text-sm font-semibold text-ink">
              Kontak Resmi &amp; Kanal Keberatan Nazhir
            </label>
            <input
              id="camp-contact"
              type="text"
              required
              value={form.nazhir_contact}
              onChange={(e) => setForm({ ...form, nazhir_contact: e.target.value })}
              placeholder="Contoh: nazhir@wakafin.id | WA 0812-3456-7890"
              className="min-h-11 w-full rounded-md border border-border px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>

          <div className="space-y-3 rounded-md border border-border bg-surface-subtle p-3.5">
            <p className="text-xs font-semibold text-ink">Lokasi &amp; Titik Peta Program (Opsional)</p>
            <div className="space-y-1.5">
              <label htmlFor="camp-location" className="block text-xs font-semibold text-ink-secondary">
                Nama Wilayah / Kota
              </label>
              <input
                id="camp-location"
                type="text"
                value={form.location_name}
                onChange={(e) => setForm({ ...form, location_name: e.target.value })}
                placeholder="Contoh: Kabupaten Bandung, Jawa Barat"
                className="min-h-11 w-full rounded-md border border-border bg-surface px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="camp-lat" className="block text-xs font-semibold text-ink-secondary">
                  Latitude (-90 s.d. 90)
                </label>
                <input
                  id="camp-lat"
                  type="number"
                  step="any"
                  min={-90}
                  max={90}
                  value={form.latitude}
                  onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                  placeholder="-7.0128"
                  className="min-h-11 w-full rounded-md border border-border bg-surface px-3.5 font-mono text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="camp-lng" className="block text-xs font-semibold text-ink-secondary">
                  Longitude (-180 s.d. 180)
                </label>
                <input
                  id="camp-lng"
                  type="number"
                  step="any"
                  min={-180}
                  max={180}
                  value={form.longitude}
                  onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                  placeholder="107.6144"
                  className="min-h-11 w-full rounded-md border border-border bg-surface px-3.5 font-mono text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="camp-banner" className="block text-sm font-semibold text-ink">
              Upload Foto Banner (JPG/PNG/WEBP, maks. 3 MB)
            </label>
            <input
              id="camp-banner"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="block w-full text-sm text-ink-secondary file:mr-3 file:min-h-10 file:rounded-md file:border file:border-border file:bg-surface-subtle file:px-3.5 file:text-xs file:font-semibold file:text-ink hover:file:bg-surface-muted"
            />
          </div>
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-2.5 border-t border-border bg-surface px-6 py-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="inline-flex min-h-11 items-center justify-center rounded-md border border-border px-4 text-sm font-medium text-ink-secondary hover:bg-surface-subtle cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Menyimpan...' : initialData ? 'Simpan Perubahan' : 'Buat Program'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
