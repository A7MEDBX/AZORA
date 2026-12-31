import { randomUUID } from 'node:crypto';
import type { UploadApiResponse } from 'cloudinary';
import { getCloudinary } from '../../config/cloudinary';
import { getSupabaseClient } from '../../config/supabase';
import { AppError } from '../../types/api';
import {
  CLOUDINARY_NAMESPACE,
  type UploadFolder,
} from '../../validators/admin/upload.admin.validator';

export const CLOUDINARY_TIMEOUT_MS = 20_000;

export interface UploadedImageDto {
  url: string;
  path: string;
  width?: number;
  height?: number;
  format?: string;
  bytes?: number;
}

function withStorageTimeout<T>(
  operation: Promise<T>,
  timeoutMs: number,
  label: string
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new AppError(`${label} timed out after ${timeoutMs}ms`, 504, 'STORAGE_TIMEOUT'));
    }, timeoutMs);
    timer.unref?.();

    operation.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function streamBufferToCloudinary(
  buffer: Buffer,
  folder: string,
  publicIdName: string,
  timeoutMs = CLOUDINARY_TIMEOUT_MS
): Promise<UploadApiResponse> {
  const cloudinary = getCloudinary();

  return new Promise((resolve, reject) => {
    let settled = false;

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: publicIdName,
        resource_type: 'image',
        overwrite: false,
        transformation: [{ width: 1920, crop: 'limit', quality: 'auto:good' }],
        eager: [
          'f_auto,q_auto:good,c_limit,w_640',
          'f_auto,q_auto:good,c_limit,w_1280',
        ],
        eager_async: true,
      },
      (err, result) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);

        if (err || !result) {
          reject(
            new AppError(
              `Cloudinary upload failed: ${err?.message ?? 'No upload response received'}`,
              500,
              'STORAGE_UPLOAD_ERROR'
            )
          );
          return;
        }
        resolve(result);
      }
    );

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      try {
        uploadStream.destroy();
      } catch {
        // Ignore stream destruction errors after timeout
      }
      reject(
        new AppError(
          `Cloudinary upload timed out after ${timeoutMs}ms`,
          504,
          'STORAGE_TIMEOUT'
        )
      );
    }, timeoutMs);
    timer.unref?.();

    if (typeof uploadStream.on === 'function') {
      uploadStream.on('error', (streamErr: Error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(
          new AppError(
            `Cloudinary upload stream failed: ${streamErr?.message ?? 'Unknown stream error'}`,
            500,
            'STORAGE_UPLOAD_ERROR'
          )
        );
      });
    }

    uploadStream.end(buffer);
  });
}

async function recordMediaAsset(params: {
  publicId: string;
  secureUrl: string;
  folder: UploadFolder;
  format?: string;
  width?: number;
  height?: number;
  bytes?: number;
  uploadedBy?: string;
}): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from('media_assets').upsert(
      {
        public_id: params.publicId,
        secure_url: params.secureUrl,
        folder: params.folder,
        format: params.format ?? null,
        width: params.width ?? null,
        height: params.height ?? null,
        bytes: params.bytes ?? null,
        uploaded_by: params.uploadedBy ?? null,
      },
      { onConflict: 'public_id' }
    );

    // If 003_media_assets.sql hasn't been executed yet (PGRST205), don't fail the upload
    if (error && error.code !== 'PGRST205') {
      console.warn('[media_assets] Failed to record uploaded image metadata:', error.message);
    }
  } catch {
    // Non-fatal metadata logging fallback
  }
}

async function removeMediaAssetRecord(publicId: string): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    await supabase.from('media_assets').delete().eq('public_id', publicId);
  } catch {
    // Ignore if media_assets table has not been migrated yet
  }
}

export async function uploadImageToStorage(
  file: Express.Multer.File,
  folder: UploadFolder,
  uploadedBy?: string,
  options?: { timeoutMs?: number }
): Promise<UploadedImageDto> {
  const targetFolder = `${CLOUDINARY_NAMESPACE}/${folder}`;
  const publicIdName = `${Date.now()}-${randomUUID()}`;

  const result = await streamBufferToCloudinary(
    file.buffer,
    targetFolder,
    publicIdName,
    options?.timeoutMs ?? CLOUDINARY_TIMEOUT_MS
  );

  await recordMediaAsset({
    publicId: result.public_id,
    secureUrl: result.secure_url,
    folder,
    format: result.format,
    width: result.width,
    height: result.height,
    bytes: result.bytes,
    uploadedBy,
  });

  return {
    url: result.secure_url,
    path: result.public_id,
    width: result.width,
    height: result.height,
    format: result.format,
    bytes: result.bytes,
  };
}

export async function deleteImageFromStorage(
  publicId: string,
  options?: { timeoutMs?: number }
): Promise<void> {
  const cloudinary = getCloudinary();
  const normalizedPublicId = publicId.startsWith(`${CLOUDINARY_NAMESPACE}/`)
    ? publicId
    : `${CLOUDINARY_NAMESPACE}/${publicId}`;

  try {
    await withStorageTimeout(
      cloudinary.uploader.destroy(normalizedPublicId, {
        resource_type: 'image',
        invalidate: true,
      }),
      options?.timeoutMs ?? CLOUDINARY_TIMEOUT_MS,
      'Cloudinary delete'
    );
  } catch (err: unknown) {
    if (err instanceof AppError) {
      throw err;
    }
    const message = err instanceof Error ? err.message : 'Unknown Cloudinary error';
    throw new AppError(
      `Failed to delete image from Cloudinary: ${message}`,
      500,
      'STORAGE_DELETE_ERROR'
    );
  }

  await removeMediaAssetRecord(normalizedPublicId);
}
