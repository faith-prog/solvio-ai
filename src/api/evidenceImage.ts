import { SolvioApiError } from './errors';

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const ALLOWED_EVIDENCE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
type EvidenceMime = (typeof ALLOWED_EVIDENCE_TYPES)[number];

export function isEvidenceMime(type: string): type is EvidenceMime {
  return ALLOWED_EVIDENCE_TYPES.some((allowed) => allowed === type);
}

export async function validateEvidenceImage(blob: Blob): Promise<void> {
  if (blob.size > MAX_UPLOAD_BYTES) {
    throw new SolvioApiError(413, { code: 'UPLOAD_TOO_LARGE', message: 'Ukuran berkas melebihi 10 MB.' });
  }
  const header = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
  const matches = (bytes: number[], offset = 0) => bytes.every((value, i) => header[offset + i] === value);
  const valid = (blob.type === 'image/jpeg' && matches([255, 216, 255])) ||
    (blob.type === 'image/png' && matches([137, 80, 78, 71, 13, 10, 26, 10])) ||
    (blob.type === 'image/webp' && matches([82, 73, 70, 70]) && matches([87, 69, 66, 80], 8));
  if (!valid) {
    throw new SolvioApiError(415, { code: 'UNSUPPORTED_MEDIA', message: 'Isi berkas tidak cocok dengan format JPEG, PNG, atau WebP.' });
  }
}

export async function readStoredEvidenceImage(data: string, mime: string, size: number): Promise<Blob | null> {
  if (!isEvidenceMime(mime) || size < 1 || size > MAX_UPLOAD_BYTES) return null;
  const prefix = `data:${mime};base64,`;
  if (!data.startsWith(prefix) || data.length !== prefix.length + 4 * Math.ceil(size / 3)) return null;
  try {
    const decoded = atob(data.slice(prefix.length));
    if (decoded.length !== size) return null;
    const bytes = new Uint8Array(size);
    for (let i = 0; i < size; i += 1) bytes[i] = decoded.charCodeAt(i);
    const image = new Blob([bytes], { type: mime });
    await validateEvidenceImage(image);
    return image;
  } catch {
    return null;
  }
}
