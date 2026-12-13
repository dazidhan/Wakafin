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

/**
 * Parses direct "lat, lng" strings or full Google Maps URLs into validated coordinates.
 * Returns { latitude, longitude } rounded to 6 decimals (~11 cm precision) or null.
 */
export function parseCoordinateOrMapsUrl(raw) {
  const text = String(raw || '').trim();
  if (!text) return null;

  const patterns = [
    // Exact coordinate pair: "-6.914744, 107.609810" or "-6.914744 107.609810"
    /^(-?\d{1,2}\.\d+)\s*[,;\s]\s*(-?\d{1,3}\.\d+)$/,
    // Google Maps embed / place data: !3d-6.914744!4d107.609810
    /!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/,
    // Google Maps viewport URL: @-6.914744,107.609810,17z
    /@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/,
    // Query parameter: ?q=-6.914744,107.609810 or ll=-6.914744,107.609810
    /[?&](?:q|ll|query)=(-?\d{1,2}\.\d+)(?:%2C|,)\s*(-?\d{1,3}\.\d+)/i,
  ];

  for (const regex of patterns) {
    const match = text.match(regex);
    if (!match) continue;
    const latitude = Number(Number(match[1]).toFixed(6));
    const longitude = Number(Number(match[2]).toFixed(6));
    if (hasValidCoordinates({ latitude, longitude })) {
      return { latitude, longitude };
    }
  }

  return null;
}

/**
 * Formats a Nominatim search or reverse-geocode result into a concise Indonesian address (<= 160 chars).
 */
export function formatNominatimAddress(result) {
  if (!result || typeof result !== 'object') return '';

  const addr = result.address || {};
  const placeName =
    result.name ||
    addr.amenity ||
    addr.building ||
    addr.mosque ||
    addr.school ||
    addr.road ||
    '';
  const localArea =
    addr.village ||
    addr.suburb ||
    addr.neighbourhood ||
    addr.hamlet ||
    addr.town ||
    addr.city_district ||
    addr.municipality ||
    '';
  const regencyOrCity = addr.city || addr.county || addr.regency || '';
  const province = addr.state || '';

  const parts = [];
  for (const rawPart of [placeName, localArea, regencyOrCity, province]) {
    const part = String(rawPart || '').trim();
    if (!part) continue;
    const alreadyExists = parts.some((p) => p.toLowerCase() === part.toLowerCase());
    if (!alreadyExists) parts.push(part);
  }

  let formatted = parts.join(', ');
  if (!formatted && result.display_name) {
    formatted = String(result.display_name)
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s && !/^indonesia$/i.test(s) && !/^\d{5}$/.test(s))
      .slice(0, 4)
      .join(', ');
  }

  if (formatted.length > 160) {
    formatted = `${formatted.slice(0, 157).trim()}...`;
  }

  return formatted;
}

export function buildPinSvg(color = '#9A6B16', isSelected = false) {
  const size = isSelected ? 38 : 32;
  const stroke = isSelected ? '#1C1917' : '#FFFFFF';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 36 44" fill="none" style="filter:drop-shadow(0 3px 5px rgba(28,25,23,0.32));transition:transform 180ms ease;">
    <path d="M18 2C9.716 2 3 8.716 3 17C3 27.6 18 42 18 42C18 42 33 27.6 33 17C33 8.716 26.284 2 18 2Z" fill="${color}" stroke="${stroke}" stroke-width="2.5"/>
    <circle cx="18" cy="16.5" r="5.5" fill="#FFFFFF"/>
  </svg>`;
}
