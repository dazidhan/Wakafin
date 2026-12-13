import multer from 'multer';
import { AppError } from '../utils/response.js';

export const MAX_IMAGE_BYTES = 3 * 1024 * 1024; // 3 MB
export const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export const MAX_DOCUMENT_BYTES = 4 * 1024 * 1024; // 4 MB (aman di bawah batas 4.5 MB Vercel Functions)
export const ALLOWED_DOCUMENT_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIMES.has(file.mimetype)) {
      return cb(
        new AppError(
          400,
          'INVALID_FILE_TYPE',
          'Gambar harus berformat JPG, PNG, atau WEBP dengan ukuran maksimal 3 MB'
        )
      );
    }
    return cb(null, true);
  },
});

const uploadDocument = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_DOCUMENT_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_DOCUMENT_MIMES.has(file.mimetype)) {
      return cb(
        new AppError(
          400,
          'INVALID_FILE_TYPE',
          'Berkas harus berformat JPG, PNG, WEBP, atau PDF dengan ukuran maksimal 4 MB'
        )
      );
    }
    return cb(null, true);
  },
});

export function uploadSingleImage(fieldName) {
  return uploadImage.single(fieldName);
}

export function uploadSingleDocument(fieldName) {
  return uploadDocument.single(fieldName);
}
