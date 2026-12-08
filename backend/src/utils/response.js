/**
 * Standard API Error class for predictable error envelopes.
 */
export class AppError extends Error {
  constructor(statusCode, code, message, details = undefined) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

/**
 * Recursively converts Prisma BigInt values into JSON-safe numbers
 * (all rupiah amounts in Wakafin fit safely within Number.MAX_SAFE_INTEGER).
 */
export function serializeBigInt(value) {
  if (typeof value === 'bigint') {
    return Number(value);
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (Array.isArray(value)) {
    return value.map(serializeBigInt);
  }
  if (value !== null && typeof value === 'object') {
    const out = {};
    for (const [key, val] of Object.entries(value)) {
      out[key] = serializeBigInt(val);
    }
    return out;
  }
  return value;
}

/**
 * Unified success response helper.
 */
export function sendSuccess(res, { statusCode = 200, message = 'OK', data = null } = {}) {
  return res.status(statusCode).json({
    success: true,
    message,
    data: serializeBigInt(data),
  });
}
