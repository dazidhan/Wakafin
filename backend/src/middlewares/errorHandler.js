import { ZodError } from 'zod';
import { AppError } from '../utils/response.js';
import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  return res.status(404).json({
    success: false,
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: 'Alamat layanan yang diminta tidak ditemukan',
    },
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    });
  }

  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Data masukan tidak valid.',
        details: err.flatten().fieldErrors,
      },
    });
  }

  if (err?.code === 'P2002') {
    return res.status(409).json({
      success: false,
      error: {
        code: 'DUPLICATE_RESOURCE',
        message: 'Data sudah terdaftar sebelumnya.',
      },
    });
  }

  if (err?.code === 'P2025') {
    return res.status(404).json({
      success: false,
      error: {
        code: 'RESOURCE_NOT_FOUND',
        message: 'Data yang diminta tidak ditemukan.',
      },
    });
  }

  if (err?.name === 'MulterError') {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Ukuran berkas melebihi batas maksimal yang diizinkan'
        : 'Gagal memproses berkas unggahan';
    return res.status(400).json({
      success: false,
      error: {
        code: 'UPLOAD_ERROR',
        message,
      },
    });
  }

  if (env.NODE_ENV !== 'test') {
    console.error('[Unhandled Error]', err);
  }

  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Terjadi kendala pada sistem. Silakan coba beberapa saat lagi',
    },
  });
}
