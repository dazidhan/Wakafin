import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { AppError } from '../utils/response.js';

const MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

/**
 * Uploads an image buffer to Supabase Storage via official Storage REST API.
 * Uses native fetch (Node 20+) to avoid heavy SDK overhead.
 */
export async function uploadImageBuffer({ buffer, mimetype, folder = 'general' }) {
  const ext = MIME_TO_EXT[mimetype];
  if (!ext) {
    throw new AppError(400, 'INVALID_FILE_TYPE', 'Format file harus JPG, PNG, atau WEBP.');
  }

  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new AppError(
      503,
      'STORAGE_NOT_CONFIGURED',
      'Supabase Storage belum dikonfigurasi pada environment server.'
    );
  }

  const safeFolder = folder.replace(/[^a-z0-9/_-]/gi, '');
  const objectPath = `${safeFolder}/${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  const baseUrl = env.SUPABASE_URL.replace(/\/+$/, '');
  const uploadUrl = `${baseUrl}/storage/v1/object/${env.SUPABASE_BUCKET}/${objectPath}`;

  const response = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      'Content-Type': mimetype,
      'x-upsert': 'false',
    },
    body: buffer,
  });

  if (!response.ok) {
    throw new AppError(502, 'STORAGE_UPLOAD_FAILED', 'Gagal mengunggah gambar ke Supabase Storage.');
  }

  return `${baseUrl}/storage/v1/object/public/${env.SUPABASE_BUCKET}/${objectPath}`;
}
