import { describe, it, expect } from 'vitest';
import {
  hasValidCoordinates,
  filterMappableCampaigns,
  escapeHtml,
  buildGoogleMapsUrl,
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
});
