export function formatRupiah(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatRupiahCompact(amount) {
  const num = Number(amount || 0);
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';

  const formatTrimmed = (val) =>
    new Intl.NumberFormat('id-ID', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 1,
    }).format(val);

  if (abs >= 1_000_000_000) {
    return `${sign}Rp ${formatTrimmed(abs / 1_000_000_000)} M`;
  }
  if (abs >= 1_000_000) {
    return `${sign}Rp ${formatTrimmed(abs / 1_000_000)} jt`;
  }
  if (abs >= 1_000) {
    return `${sign}Rp ${formatTrimmed(abs / 1_000)} rb`;
  }
  return `${sign}Rp ${Math.round(abs)}`;
}

export function formatShortDateID(dateStr) {
  if (!dateStr) return '-';
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
    ? new Date(`${dateStr}T00:00:00Z`)
    : new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return String(dateStr);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(parsed);
}

export function formatDateID(dateStr) {
  if (!dateStr) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(dateStr));
}

export function formatDateTimeID(dateStr) {
  if (!dateStr) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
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
  MENUNGGU_PERSETUJUAN: {
    label: 'Menunggu Persetujuan',
    badgeClass: 'bg-status-amber-bg text-status-amber-text border border-amber-200',
  },
  DITOLAK: {
    label: 'Perlu Revisi',
    badgeClass: 'bg-danger-bg text-danger border border-danger-border',
  },
  PENGGALANGAN: {
    label: 'Sedang Berjalan',
    badgeClass: 'bg-brand-soft text-brand border border-brand-border',
  },
  TERDANAI: {
    label: 'Tahap Pengadaan',
    badgeClass: 'bg-status-amber-bg text-status-amber-text border border-amber-200',
  },
  AKTIF: {
    label: 'Aset Beroperasi',
    badgeClass:
      'bg-status-success-bg text-status-success-text border border-status-success-border',
  },
  DITUTUP: {
    label: 'Ditutup',
    badgeClass: 'bg-surface-muted text-ink-secondary border border-border',
  },
};

export const MILESTONE_PHASE_LABEL = {
  PENGADAAN: 'Tahap Pengadaan',
  AKTIF: 'Aset Beroperasi',
  PEMELIHARAAN: 'Perawatan Aset',
  PENUTUPAN: 'Penutupan Program',
};

export const NAZHIR_ORG_TYPE_LABEL = {
  DKM_MASJID: 'DKM / Masjid',
  YAYASAN: 'Yayasan',
  LEMBAGA_WAKAF: 'Lembaga Wakaf',
  PLATFORM_PUSAT: 'Tim Wakafin',
};

export const APPLICATION_STATUS_META = {
  PENDING: {
    label: 'Menunggu Verifikasi',
    badgeClass: 'bg-status-amber-bg text-status-amber-text border border-amber-200',
  },
  APPROVED: {
    label: 'Disetujui',
    badgeClass:
      'bg-status-success-bg text-status-success-text border border-status-success-border',
  },
  REJECTED: {
    label: 'Perlu Revisi',
    badgeClass: 'bg-danger-bg text-danger border border-danger-border',
  },
};

export const PAYMENT_STATUS_META = {
  SETTLEMENT: {
    label: 'Terverifikasi',
    badgeClass:
      'bg-status-success-bg text-status-success-text border border-status-success-border',
  },
  PENDING: {
    label: 'Menunggu Pembayaran',
    badgeClass: 'bg-status-amber-bg text-status-amber-text border border-amber-200',
  },
  EXPIRED: {
    label: 'Kedaluwarsa',
    badgeClass: 'bg-surface-muted text-ink-secondary border border-border',
  },
  FAILED: {
    label: 'Dibatalkan',
    badgeClass: 'bg-danger-bg text-danger border border-danger-border',
  },
};

export const DISBURSEMENT_STATUS_META = {
  PENDING: {
    label: 'Menunggu Pencairan',
    badgeClass: 'bg-status-amber-bg text-status-amber-text border border-amber-200',
  },
  DISBURSED: {
    label: 'Dana Dicairkan',
    badgeClass:
      'bg-status-success-bg text-status-success-text border border-status-success-border',
  },
  REJECTED: {
    label: 'Perlu Revisi',
    badgeClass: 'bg-danger-bg text-danger border border-danger-border',
  },
};

export const ROLE_LABEL = {
  WAKIF: 'Wakif',
  NAZHIR: 'Nazhir',
  SUPER_ADMIN: 'Admin Pusat',
};
