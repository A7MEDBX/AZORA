import type { NextFunction, Request, Response } from 'express';
import multer, { MulterError } from 'multer';
import { AppError } from '../types/api';

export const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Verifies actual binary file magic bytes so attackers cannot bypass MIME checks
 * by spoofing Content-Type headers with HTML/SVG/scripts.
 */
function hasValidImageSignature(buffer: Buffer): boolean {
  if (buffer.length < 12) return false;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return true;
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return true;
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return true;
  }

  // AVIF / ISO BMFF: ....ftypavif or ....ftypavis
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString('ascii');
    if (brand === 'avif' || brand === 'avis' || brand === 'mif1') {
      return true;
    }
  }

  return false;
}

const uploader = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIMES.has(file.mimetype)) {
      cb(
        new AppError(
          `Unsupported file type "${file.mimetype}". Allowed types: image/jpeg, image/png, image/webp, image/avif.`,
          400,
          'INVALID_FILE_TYPE'
        )
      );
      return;
    }
    cb(null, true);
  },
});

/**
 * Express middleware handling single `image` multipart upload with clean 400 error mapping
 * and binary magic-byte validation.
 */
export function uploadSingleImage(req: Request, res: Response, next: NextFunction): void {
  uploader.single('image')(req, res, (err: unknown) => {
    if (!err) {
      if (req.file && !hasValidImageSignature(req.file.buffer)) {
        next(
          new AppError(
            'Uploaded file contents do not match a valid JPEG, PNG, WebP, or AVIF image.',
            400,
            'INVALID_FILE_SIGNATURE'
          )
        );
        return;
      }
      next();
      return;
    }

    if (err instanceof AppError) {
      next(err);
      return;
    }

    if (err instanceof MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        next(new AppError('Image file size exceeds the 5 MB limit.', 400, 'FILE_TOO_LARGE'));
        return;
      }
      next(new AppError(`File upload error: ${err.message}`, 400, 'UPLOAD_ERROR'));
      return;
    }

    next(err);
  });
}
