import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { AppError } from '../utils/response.js';

function getSnapBaseUrl() {
  return env.MIDTRANS_IS_PRODUCTION
    ? 'https://app.midtrans.com/snap/v1/transactions'
    : 'https://app.sandbox.midtrans.com/snap/v1/transactions';
}

function getCoreBaseUrl() {
  return env.MIDTRANS_IS_PRODUCTION
    ? 'https://api.midtrans.com/v2'
    : 'https://api.sandbox.midtrans.com/v2';
}

function buildAuthHeader(serverKey = env.MIDTRANS_SERVER_KEY) {
  if (!serverKey) {
    throw new AppError(
      503,
      'MIDTRANS_NOT_CONFIGURED',
      'Layanan pembayaran sedang dalam pemeliharaan. Silakan coba lagi nanti'
    );
  }
  return `Basic ${Buffer.from(`${serverKey}:`).toString('base64')}`;
}

/**
 * Computes Midtrans SHA-512 webhook signature:
 * SHA512(order_id + status_code + gross_amount + server_key)
 */
export function computeMidtransSignature(
  { order_id, status_code, gross_amount },
  serverKey = env.MIDTRANS_SIGNATURE_KEY || env.MIDTRANS_SERVER_KEY || ''
) {
  const raw = `${order_id}${status_code}${gross_amount}${serverKey}`;
  return crypto.createHash('sha512').update(raw).digest('hex');
}

/**
 * Constant-time SHA-512 signature check to prevent timing attacks (T10).
 */
export function verifyMidtransSignature(
  payload,
  serverKey = env.MIDTRANS_SIGNATURE_KEY || env.MIDTRANS_SERVER_KEY || ''
) {
  if (
    !payload?.order_id ||
    !payload?.status_code ||
    !payload?.gross_amount ||
    !payload?.signature_key ||
    !serverKey
  ) {
    return false;
  }

  const expected = computeMidtransSignature(payload, serverKey);
  const provided = String(payload.signature_key).toLowerCase();

  if (expected.length !== provided.length) {
    return false;
  }

  return crypto.timingSafeEqual(Buffer.from(expected, 'utf8'), Buffer.from(provided, 'utf8'));
}

/**
 * Maps Midtrans transaction_status & fraud_status to internal PaymentStatus ENUM.
 */
export function mapMidtransStatus(transactionStatus, fraudStatus) {
  const status = String(transactionStatus || '').toLowerCase();
  const fraud = String(fraudStatus || '').toLowerCase();

  if (status === 'settlement') return 'SETTLEMENT';
  if (status === 'capture' && (!fraud || fraud === 'accept')) return 'SETTLEMENT';
  if (status === 'expire') return 'EXPIRED';
  if (status === 'cancel' || status === 'deny' || status === 'failure') return 'FAILED';
  return 'PENDING';
}

export const defaultMidtransClient = {
  async createSnapToken({ orderId, amount, customer, item }) {
    const response = await fetch(getSnapBaseUrl(), {
      method: 'POST',
      headers: {
        Authorization: buildAuthHeader(),
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        transaction_details: {
          order_id: orderId,
          gross_amount: Number(amount),
        },
        item_details: [
          {
            id: item.id,
            price: Number(item.unitPrice),
            quantity: Number(item.quantity),
            name: String(item.name).slice(0, 50),
          },
        ],
        customer_details: {
          first_name: customer.name,
          email: customer.email,
        },
      }),
    });

    if (!response.ok) {
      throw new AppError(
        502,
        'MIDTRANS_SNAP_ERROR',
        'Gagal menyiapkan sesi pembayaran. Silakan coba lagi'
      );
    }

    const data = await response.json();
    return {
      token: data.token,
      redirect_url: data.redirect_url,
    };
  },

  async fetchTransactionStatus(orderId) {
    const response = await fetch(`${getCoreBaseUrl()}/${encodeURIComponent(orderId)}/status`, {
      method: 'GET',
      headers: {
        Authorization: buildAuthHeader(),
        Accept: 'application/json',
      },
    });

    if (response.status === 404) {
      return { not_found: true, status_code: '404' };
    }

    if (!response.ok) {
      throw new AppError(
        502,
        'MIDTRANS_STATUS_ERROR',
        'Gagal memeriksa status pembayaran. Silakan coba beberapa saat lagi'
      );
    }

    const data = await response.json();
    if (String(data?.status_code) === '404') {
      return { ...data, not_found: true };
    }

    return data;
  },

  async cancelTransaction(orderId) {
    try {
      const response = await fetch(`${getCoreBaseUrl()}/${encodeURIComponent(orderId)}/cancel`, {
        method: 'POST',
        headers: {
          Authorization: buildAuthHeader(),
          Accept: 'application/json',
        },
      });
      if (response.ok) {
        return { cancelled: true };
      }
      return { cancelled: false, status: response.status };
    } catch {
      return { cancelled: false };
    }
  },
};
