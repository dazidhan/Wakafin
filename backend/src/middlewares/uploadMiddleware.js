import multer from 'multer';
import { AppError } from '../utils/response.js';

export const MAX_IMAGE_BYTES = 3 * 1024 * 1024; // 3 MB
export const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024; // 5 MB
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
          'Hanya file gambar JPG, PNG, atau WEBP (maksimal 3 MB) yang diperbolehkan.'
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
          'Dokumen legalitas harus berformat JPG, PNG, WEBP, atau PDF (maksimal 5 MB).'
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
