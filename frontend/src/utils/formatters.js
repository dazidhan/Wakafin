export function formatRupiah(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDateID(dateStr) {
  if (!dateStr) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(dateStr));
}

export function hitungSisaHari(deadlineStr) {
  if (!deadlineStr) return 0;
  const now = new Date();
  const end = new Date(deadlineStr);
  const diffMs = end.getTime() - now.getTime();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

export function hitungPersen(collected, target) {
  if (!target || target <= 0) return 0;
  return Math.min(100, Math.round((Number(collected || 0) / Number(target)) * 100));
}

export const STATUS_META = {
  PENGGALANGAN: {
    label: 'Penggalangan',
    badgeClass: 'bg-brand-soft text-brand border border-brand-border',
  },
  TERDANAI: {
    label: 'Pengadaan Aset',
    badgeClass: 'bg-status-amber-bg text-status-amber-text border border-amber-200',
  },
  AKTIF: {
    label: 'Aset Aktif Beroperasi',
    badgeClass: 'bg-status-teal-bg text-status-teal-text border border-teal-200',
  },
  DITUTUP: {
    label: 'Ditutup',
    badgeClass: 'bg-surface-muted text-ink-secondary border border-border',
  },
};
