export const INDONESIA_CENTER = [-2.5, 118.0];
export const INDONESIA_DEFAULT_ZOOM = 5;

export const STATUS_PIN_META = {
  PENGGALANGAN: {
    label: 'Sedang Berjalan',
    color: '#9A6B16',
    ringColor: '#F4C95D',
  },
  TERDANAI: {
    label: 'Tahap Pengadaan',
    color: '#D97706',
    ringColor: '#FDE68A',
  },
  AKTIF: {
    label: 'Aset Beroperasi',
    color: '#166534',
    ringColor: '#BBF7D0',
  },
  DITUTUP: {
    label: 'Ditutup',
    color: '#78716C',
    ringColor: '#E6DFD1',
  },
};

export function hasValidCoordinates(campaign) {
  if (!campaign) return false;
  const lat = Number(campaign.latitude);
  const lng = Number(campaign.longitude);
  return (
    campaign.latitude !== null &&
    campaign.latitude !== undefined &&
    campaign.longitude !== null &&
    campaign.longitude !== undefined &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function filterMappableCampaigns(campaigns = [], status = 'ALL') {
  return campaigns.filter((item) => {
    if (!hasValidCoordinates(item)) return false;
    if (status === 'ALL') return true;
    return item.status === status;
  });
}

/**
 * Escapes untrusted text before embedding into Leaflet popup HTML strings (XSS prevention).
 */
export function escapeHtml(raw) {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildGoogleMapsUrl(latitude, longitude) {
  if (!hasValidCoordinates({ latitude, longitude })) return null;
  const lat = Number(latitude);
  const lng = Number(longitude);
  return `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}`;
}

export function buildPinSvg(color = '#9A6B16', isSelected = false) {
  const size = isSelected ? 38 : 32;
  const stroke = isSelected ? '#1C1917' : '#FFFFFF';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 36 44" fill="none" style="filter:drop-shadow(0 3px 5px rgba(28,25,23,0.32));transition:transform 180ms ease;">
    <path d="M18 2C9.716 2 3 8.716 3 17C3 27.6 18 42 18 42C18 42 33 27.6 33 17C33 8.716 26.284 2 18 2Z" fill="${color}" stroke="${stroke}" stroke-width="2.5"/>
    <circle cx="18" cy="16.5" r="5.5" fill="#FFFFFF"/>
  </svg>`;
}
