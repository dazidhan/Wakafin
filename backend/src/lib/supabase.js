import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { AppError } from '../utils/response.js';

const IMAGE_MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const DOCUMENT_MIME_TO_EXT = {
  ...IMAGE_MIME_TO_EXT,
  'application/pdf': 'pdf',
};

async function uploadToStorage({ buffer, mimetype, folder, mimeMap, invalidMessage, failMessage }) {
  const ext = mimeMap[mimetype];
  if (!ext) {
    throw new AppError(400, 'INVALID_FILE_TYPE', invalidMessage);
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
    throw new AppError(502, 'STORAGE_UPLOAD_FAILED', failMessage);
  }

  return `${baseUrl}/storage/v1/object/public/${env.SUPABASE_BUCKET}/${objectPath}`;
}

/**
 * Uploads an image buffer to Supabase Storage via official Storage REST API.
 * Uses native fetch (Node 20+) to avoid heavy SDK overhead.
 */
export async function uploadImageBuffer({ buffer, mimetype, folder = 'general' }) {
  return uploadToStorage({
    buffer,
    mimetype,
    folder,
    mimeMap: IMAGE_MIME_TO_EXT,
    invalidMessage: 'Format file harus JPG, PNG, atau WEBP.',
    failMessage: 'Gagal mengunggah gambar ke Supabase Storage.',
  });
}

/**
 * Uploads a legal document buffer (JPG/PNG/WEBP/PDF <= 5 MB) to Supabase Storage.
 */
export async function uploadDocumentBuffer({ buffer, mimetype, folder = 'legal-docs' }) {
  return uploadToStorage({
    buffer,
    mimetype,
    folder,
    mimeMap: DOCUMENT_MIME_TO_EXT,
    invalidMessage: 'Dokumen legalitas harus berformat JPG, PNG, WEBP, atau PDF.',
    failMessage: 'Gagal mengunggah dokumen legalitas ke Supabase Storage.',
  });
}
