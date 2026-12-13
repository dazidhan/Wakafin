/**
 * Sanitizes external or relative URLs before rendering them into `<a href>` or `window.open`.
 * Only allows safe relative paths (`/path`) or explicit `https:` / `http:` URLs.
 * Blocks dangerous schemes like `javascript:`, `data:`, `vbscript:`, or `file:`.
 */
export function getSafeExternalUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
