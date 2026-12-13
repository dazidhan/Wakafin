import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { AppError } from '../utils/response.js';
import { isSafeHttpUrl } from '../validators/url.schema.js';

export const PRIVATE_STORAGE_PREFIX = 'private://';

const IMAGE_MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const DOCUMENT_MIME_TO_EXT = {
  ...IMAGE_MIME_TO_EXT,
  'application/pdf': 'pdf',
};

function requireStorageConfig() {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new AppError(
      503,
      'STORAGE_NOT_CONFIGURED',
      'Penyimpanan berkas belum dikonfigurasi pada server'
    );
  }
  return {
    baseUrl: env.SUPABASE_URL.replace(/\/+$/, ''),
    serviceKey: env.SUPABASE_SERVICE_ROLE_KEY,
  };
}

/**
 * Ensures the private bucket exists on Supabase Storage with public: false.
 * Idempotent: treats HTTP 409 (already exists) as success.
 */
export async function ensurePrivateBucket(bucketName = env.SUPABASE_PRIVATE_BUCKET) {
  const { baseUrl, serviceKey } = requireStorageConfig();

  const checkRes = await fetch(`${baseUrl}/storage/v1/bucket/${encodeURIComponent(bucketName)}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
    },
  });

  if (checkRes.ok) {
    return { bucket: bucketName, created: false };
  }

  const createRes = await fetch(`${baseUrl}/storage/v1/bucket`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      id: bucketName,
      name: bucketName,
      public: false,
      file_size_limit: 4 * 1024 * 1024,
      allowed_mime_types: Object.keys(DOCUMENT_MIME_TO_EXT),
    }),
  });

  if (createRes.ok || createRes.status === 409) {
    return { bucket: bucketName, created: createRes.ok };
  }

  throw new AppError(502, 'STORAGE_BUCKET_SETUP_FAILED', 'Gagal menyiapkan bucket privat dokumen');
}

async function uploadToStorage({
  buffer,
  mimetype,
  folder,
  mimeMap,
  invalidMessage,
  failMessage,
  bucket = env.SUPABASE_BUCKET,
  isPrivate = false,
}) {
  const ext = mimeMap[mimetype];
  if (!ext) {
    throw new AppError(400, 'INVALID_FILE_TYPE', invalidMessage);
  }

  const { baseUrl, serviceKey } = requireStorageConfig();

  const safeFolder = folder.replace(/[^a-z0-9/_-]/gi, '');
  const objectPath = `${safeFolder}/${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  const uploadUrl = `${baseUrl}/storage/v1/object/${bucket}/${objectPath}`;

  const response = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
      'Content-Type': mimetype,
      'x-upsert': 'false',
    },
    body: buffer,
  });

  if (!response.ok) {
    throw new AppError(502, 'STORAGE_UPLOAD_FAILED', failMessage);
  }

  if (isPrivate) {
    return `${PRIVATE_STORAGE_PREFIX}${objectPath}`;
  }

  return `${baseUrl}/storage/v1/object/public/${bucket}/${objectPath}`;
}

/**
 * Uploads an image buffer to the public Supabase Storage bucket.
 */
export async function uploadImageBuffer({ buffer, mimetype, folder = 'general' }) {
  return uploadToStorage({
    buffer,
    mimetype,
    folder,
    mimeMap: IMAGE_MIME_TO_EXT,
    invalidMessage: 'Format file harus JPG, PNG, atau WEBP',
    failMessage: 'Gagal mengunggah gambar ke penyimpanan',
    bucket: env.SUPABASE_BUCKET,
    isPrivate: false,
  });
}

/**
 * Uploads a public document buffer (e.g. transfer proof for public transparency) to the public bucket.
 */
export async function uploadDocumentBuffer({ buffer, mimetype, folder = 'disbursements' }) {
  return uploadToStorage({
    buffer,
    mimetype,
    folder,
    mimeMap: DOCUMENT_MIME_TO_EXT,
    invalidMessage: 'Dokumen harus berformat JPG, PNG, WEBP, atau PDF',
    failMessage: 'Gagal mengunggah dokumen ke penyimpanan',
    bucket: env.SUPABASE_BUCKET,
    isPrivate: false,
  });
}

/**
 * Uploads a sensitive document (e.g. Nazhir legal SK/Akta) to the PRIVATE Supabase Storage bucket.
 * Returns an internal `private://<objectPath>` reference that can only be accessed via Signed URL.
 */
export async function uploadPrivateDocumentBuffer({ buffer, mimetype, folder = 'legal-docs' }) {
  return uploadToStorage({
    buffer,
    mimetype,
    folder,
    mimeMap: DOCUMENT_MIME_TO_EXT,
    invalidMessage: 'Dokumen legalitas harus berformat JPG, PNG, WEBP, atau PDF',
    failMessage: 'Gagal mengunggah dokumen legalitas ke penyimpanan privat',
    bucket: env.SUPABASE_PRIVATE_BUCKET,
    isPrivate: true,
  });
}

/**
 * Generates a short-lived Signed URL (default 5 minutes) for a private storage object.
 * Safely supports validated legacy https:// URLs created before private bucket migration.
 */
export async function createSignedPrivateUrl({ storageRef, expiresIn = 300 }) {
  if (!storageRef || typeof storageRef !== 'string') {
    throw new AppError(404, 'DOCUMENT_NOT_FOUND', 'Dokumen tidak ditemukan');
  }

  if (!storageRef.startsWith(PRIVATE_STORAGE_PREFIX)) {
    if (!isSafeHttpUrl(storageRef)) {
      throw new AppError(400, 'INVALID_DOCUMENT_URL', 'Tautan dokumen tidak valid');
    }
    return storageRef;
  }

  const objectPath = storageRef.slice(PRIVATE_STORAGE_PREFIX.length).replace(/^\/+/, '');
  if (!objectPath || objectPath.includes('..')) {
    throw new AppError(400, 'INVALID_DOCUMENT_PATH', 'Lokasi dokumen tidak valid');
  }

  const { baseUrl, serviceKey } = requireStorageConfig();
  const signEndpoint = `${baseUrl}/storage/v1/object/sign/${env.SUPABASE_PRIVATE_BUCKET}/${objectPath}`;

  const response = await fetch(signEndpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ expiresIn }),
  });

  if (!response.ok) {
    throw new AppError(502, 'STORAGE_SIGN_FAILED', 'Gagal membuat tautan akses sementara untuk dokumen');
  }

  const data = await response.json();
  const signedPart = data?.signedURL || data?.signedUrl;
  if (!signedPart) {
    throw new AppError(502, 'STORAGE_SIGN_FAILED', 'Respons tautan akses dokumen tidak valid');
  }

  if (signedPart.startsWith('http://') || signedPart.startsWith('https://')) {
    return signedPart;
  }
  const normalizedPart = signedPart.startsWith('/storage/v1/')
    ? signedPart
    : `/storage/v1${signedPart.startsWith('/') ? '' : '/'}${signedPart}`;
  return `${baseUrl}${normalizedPart}`;
}
