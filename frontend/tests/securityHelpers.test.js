import { describe, it, expect } from 'vitest';
import {
  getHomeRouteForRole,
  getHomeLabelForRole,
  resolveSafePostLoginRedirect,
} from '../src/utils/authRedirect.js';
import { getSafeExternalUrl } from '../src/utils/safeUrl.js';

describe('Security Helpers — authRedirect & safeUrl (SEC-3)', () => {
  it('resolves home route and label per role accurately', () => {
    expect(getHomeRouteForRole('SUPER_ADMIN')).toBe('/admin');
    expect(getHomeRouteForRole('NAZHIR')).toBe('/nazhir');
    expect(getHomeRouteForRole('WAKIF')).toBe('/dashboard');
    expect(getHomeLabelForRole('SUPER_ADMIN')).toBe('Kembali ke Panel Admin');
    expect(getHomeLabelForRole('NAZHIR')).toBe('Kembali ke Panel Nazhir');
    expect(getHomeLabelForRole('WAKIF')).toBe('Kembali ke Wakaf Saya');
  });

  it('blocks open redirects, protocol-relative URLs, and auth loops in post-login redirect', () => {
    expect(resolveSafePostLoginRedirect('//evil.com/phish', 'WAKIF')).toBe('/dashboard');
    expect(resolveSafePostLoginRedirect('https://evil.com', 'SUPER_ADMIN')).toBe('/admin');
    expect(resolveSafePostLoginRedirect('/\\evil.com', 'NAZHIR')).toBe('/nazhir');
    expect(resolveSafePostLoginRedirect('/login', 'WAKIF')).toBe('/dashboard');
    expect(resolveSafePostLoginRedirect('/register', 'NAZHIR')).toBe('/nazhir');
    expect(resolveSafePostLoginRedirect(undefined, 'SUPER_ADMIN')).toBe('/admin');
  });

  it('prevents cross-role redirect mismatch after login while preserving allowed internal paths', () => {
    expect(resolveSafePostLoginRedirect('/admin', 'WAKIF')).toBe('/dashboard');
    expect(resolveSafePostLoginRedirect('/admin', 'NAZHIR')).toBe('/nazhir');
    expect(resolveSafePostLoginRedirect('/admin', 'SUPER_ADMIN')).toBe('/admin');

    expect(resolveSafePostLoginRedirect('/nazhir', 'WAKIF')).toBe('/dashboard');
    expect(resolveSafePostLoginRedirect('/nazhir', 'NAZHIR')).toBe('/nazhir');
    expect(resolveSafePostLoginRedirect('/nazhir', 'SUPER_ADMIN')).toBe('/nazhir');

    expect(resolveSafePostLoginRedirect('/ajukan-nazhir', 'NAZHIR')).toBe('/nazhir');
    expect(resolveSafePostLoginRedirect('/ajukan-nazhir', 'SUPER_ADMIN')).toBe('/admin');
    expect(resolveSafePostLoginRedirect('/ajukan-nazhir', 'WAKIF')).toBe('/ajukan-nazhir');

    expect(resolveSafePostLoginRedirect('/campaigns/sumur-bor-desa', 'WAKIF')).toBe(
      '/campaigns/sumur-bor-desa'
    );
  });

  it('sanitizes external URLs and rejects javascript:, data:, and protocol-relative strings', () => {
    expect(getSafeExternalUrl('https://storage.example.test/proof.pdf')).toBe(
      'https://storage.example.test/proof.pdf'
    );
    expect(getSafeExternalUrl('/assets/nota.png')).toBe('/assets/nota.png');
    expect(getSafeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(getSafeExternalUrl('DATA:text/html,<script>alert(1)</script>')).toBeNull();
    expect(getSafeExternalUrl('vbscript:msgbox(1)')).toBeNull();
    expect(getSafeExternalUrl('//evil.com/x.pdf')).toBeNull();
    expect(getSafeExternalUrl('')).toBeNull();
    expect(getSafeExternalUrl(null)).toBeNull();
  });
});
