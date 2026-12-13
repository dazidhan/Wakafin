import { describe, it, expect } from 'vitest';
import {
  hasValidCoordinates,
  filterMappableCampaigns,
  escapeHtml,
  buildGoogleMapsUrl,
  parseCoordinateOrMapsUrl,
  formatNominatimAddress,
  STATUS_PIN_META,
} from '../src/utils/mapHelpers.js';

describe('Peta Project mapHelpers', () => {
  const sample = [
    { id: '1', status: 'PENGGALANGAN', latitude: -0.4642, longitude: 100.588 },
    { id: '2', status: 'AKTIF', latitude: -5.2072, longitude: 119.4619 },
    { id: '3', status: 'PENGGALANGAN', latitude: null, longitude: null },
    { id: '4', status: 'TERDANAI', latitude: 999, longitude: 110 },
  ];

  it('validates geo coordinate ranges and rejects null or out-of-range values', () => {
    expect(hasValidCoordinates(sample[0])).toBe(true);
    expect(hasValidCoordinates(sample[2])).toBe(false);
    expect(hasValidCoordinates(sample[3])).toBe(false);
  });

  it('filters mappable campaigns by status while excluding unmapped items', () => {
    expect(filterMappableCampaigns(sample, 'ALL')).toHaveLength(2);
    expect(filterMappableCampaigns(sample, 'PENGGALANGAN')).toHaveLength(1);
    expect(filterMappableCampaigns(sample, 'AKTIF')).toHaveLength(1);
    expect(filterMappableCampaigns(sample, 'DITUTUP')).toHaveLength(0);
  });

  it('escapes HTML special characters for XSS-safe Leaflet popups', () => {
    expect(escapeHtml('<script>alert("xss")</script>')).toBe(
      '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'
    );
    expect(Object.keys(STATUS_PIN_META)).toEqual([
      'PENGGALANGAN',
      'TERDANAI',
      'AKTIF',
      'DITUTUP',
    ]);
  });

  it('builds sanitized Google Maps links only for valid coordinates', () => {
    expect(buildGoogleMapsUrl(-0.4642, 100.588)).toBe(
      'https://www.google.com/maps?q=-0.4642%2C100.588'
    );
    expect(buildGoogleMapsUrl(null, 100.588)).toBeNull();
    expect(buildGoogleMapsUrl(999, 100.588)).toBeNull();
  });

  it('parses direct coordinate pairs and full Google Maps URLs safely', () => {
    expect(parseCoordinateOrMapsUrl('-6.914744, 107.609810')).toEqual({
      latitude: -6.914744,
      longitude: 107.60981,
    });
    expect(
      parseCoordinateOrMapsUrl(
        'https://www.google.com/maps/place/Masjid/@-6.170166,106.831375,17z/data=!3m1'
      )
    ).toEqual({
      latitude: -6.170166,
      longitude: 106.831375,
    });
    expect(
      parseCoordinateOrMapsUrl('https://www.google.com/maps?q=-7.7156%2C110.3556')
    ).toEqual({
      latitude: -7.7156,
      longitude: 110.3556,
    });
    expect(parseCoordinateOrMapsUrl('Masjid Istiqlal Jakarta')).toBeNull();
    expect(parseCoordinateOrMapsUrl('95.1234, 107.6098')).toBeNull();
  });

  it('formats Nominatim search and reverse-geocode results into concise Indonesian addresses', () => {
    expect(
      formatNominatimAddress({
        name: 'Masjid Al-Hidayah',
        address: {
          village: 'Pakembinangun',
          county: 'Kabupaten Sleman',
          state: 'Daerah Istimewa Yogyakarta',
        },
      })
    ).toBe('Masjid Al-Hidayah, Pakembinangun, Kabupaten Sleman, Daerah Istimewa Yogyakarta');

    expect(
      formatNominatimAddress({
        display_name: 'Masjid Agung, Sumur Bandung, Kota Bandung, Jawa Barat, 40111, Indonesia',
      })
    ).toBe('Masjid Agung, Sumur Bandung, Kota Bandung, Jawa Barat');
  });
});
