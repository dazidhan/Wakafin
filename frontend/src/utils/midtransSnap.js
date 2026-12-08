let snapLoadPromise = null;

export function loadMidtransSnap() {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.snap) return Promise.resolve(window.snap);
  if (snapLoadPromise) return snapLoadPromise;

  const snapUrl =
    import.meta.env.VITE_MIDTRANS_SNAP_URL || 'https://app.sandbox.midtrans.com/snap/snap.js';
  const clientKey = import.meta.env.VITE_MIDTRANS_CLIENT_KEY || '';

  snapLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${snapUrl}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(window.snap));
      existing.addEventListener('error', () => reject(new Error('Gagal memuat Midtrans Snap JS.')));
      return;
    }

    const script = document.createElement('script');
    script.src = snapUrl;
    if (clientKey) {
      script.setAttribute('data-client-key', clientKey);
    }
    script.async = true;
    script.onload = () => resolve(window.snap);
    script.onerror = () => reject(new Error('Gagal memuat Midtrans Snap JS.'));
    document.body.appendChild(script);
  });

  return snapLoadPromise;
}

export async function openMidtransSnap(snapToken, callbacks = {}) {
  const snap = await loadMidtransSnap();
  if (!snap || typeof snap.pay !== 'function') {
    throw new Error('Midtrans Snap Popup tidak tersedia. Gunakan tombol Cek Status di Dashboard.');
  }
  snap.pay(snapToken, callbacks);
}
