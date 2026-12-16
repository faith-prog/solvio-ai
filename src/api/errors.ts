import type { ApiErrorCode, ApiErrorPayload } from '../types/domain';

export class SolvioApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly details?: ApiErrorPayload['details'];
  readonly requestId?: string;

  constructor(status: number, payload: ApiErrorPayload) {
    super(payload.message);
    this.name = 'SolvioApiError';
    this.status = status;
    this.code = payload.code;
    this.details = payload.details;
    this.requestId = payload.requestId;
  }
}

export interface ErrorRecoveryGuidance {
  title: string;
  description: string;
  recoveryActionLabel?: string;
  requiresReauth?: boolean;
  requiresCaseRefresh?: boolean;
}

const ERROR_GUIDANCE_MAP: Partial<Record<ApiErrorCode, ErrorRecoveryGuidance>> & { INTERNAL_ERROR: ErrorRecoveryGuidance } = {
  VALIDATION_ERROR: {
    title: 'Data input tidak valid',
    description: 'Periksa kembali kolom yang ditandai dan pastikan panjang serta nilai memenuhi batas ketentuan.',
  },
  UNAUTHENTICATED: {
    title: 'Sesi belum terautentikasi',
    description: 'Silakan masuk menggunakan akun CS atau Supervisor untuk mengakses workspace.',
    recoveryActionLabel: 'Ke halaman Login',
    requiresReauth: true,
  },
  TOKEN_EXPIRED: {
    title: 'Sesi telah kedaluwarsa',
    description: 'Token akses sudah habis masa berlakunya. Masuk kembali untuk melanjutkan pekerjaan.',
    recoveryActionLabel: 'Masuk ulang',
    requiresReauth: true,
  },
  FORBIDDEN_ROLE: {
    title: 'Akses ditolak untuk peran ini',
    description: 'Tindakan ini hanya tersedia untuk peran Supervisor. Hubungi Supervisor tim untuk persetujuan atau penyelesaian.',
  },
  NOT_FOUND: {
    title: 'Data tidak ditemukan',
    description: 'Case, order, proposal, atau berkas bukti yang diminta tidak tersedia atau sudah dihapus.',
  },
  ACTIVE_RUN_EXISTS: {
    title: 'Investigasi KITO masih berjalan',
    description: 'Sudah ada run investigasi aktif pada case ini. Workspace akan menyinkronkan status run aktif tersebut.',
    recoveryActionLabel: 'Sinkronkan status run',
    requiresCaseRefresh: true,
  },
  CASE_INVALID_STATE: {
    title: 'Status case tidak mengizinkan aksi ini',
    description: 'Status case telah berubah oleh proses atau pengguna lain. Muat ulang state case terbaru.',
    recoveryActionLabel: 'Muat ulang case',
    requiresCaseRefresh: true,
  },
  PROPOSAL_STALE: {
    title: 'Proposal kedaluwarsa (Stale)',
    description: 'Stok gudang atau ketersediaan slot teknisi berubah sejak proposal dibuat. Case dikembalikan ke OPEN agar CS dapat memulai investigasi baru.',
    recoveryActionLabel: 'Muat ulang & mulai investigasi baru',
    requiresCaseRefresh: true,
  },
  INSUFFICIENT_STOCK: {
    title: 'Stok gudang tidak mencukupi',
    description: 'Jumlah stok komponen pada gudang terpilih turun di bawah kuantitas kebutuhan. Mulai investigasi ulang untuk mencari alternatif.',
    recoveryActionLabel: 'Muat ulang case',
    requiresCaseRefresh: true,
  },
  SLOT_UNAVAILABLE: {
    title: 'Slot teknisi sudah terisi',
    description: 'Jadwal teknisi yang diusulkan tidak lagi tersedia. Jalankan investigasi ulang untuk mendapatkan slot baru.',
    recoveryActionLabel: 'Muat ulang case',
    requiresCaseRefresh: true,
  },
  UPLOAD_TOO_LARGE: {
    title: 'Ukuran berkas melebihi batas',
    description: 'Maksimal ukuran file bukti adalah 10 MB. Kompres gambar atau pilih berkas yang lebih kecil.',
  },
  UNSUPPORTED_MEDIA: {
    title: 'Format berkas tidak didukung',
    description: 'Hanya gambar JPEG, PNG, atau WebP yang diterima sebagai evidence.',
  },
  RATE_LIMITED: {
    title: 'Terlalu banyak permintaan',
    description: 'Batas frekuensi permintaan tercapai sementara. Tunggu beberapa detik sebelum mencoba lagi.',
  },
  AGENT_DISPATCH_FAILED: {
    title: 'Gagal mengirim tugas ke agen KITO',
    description: 'Layanan orkestrasi agen gagal memulai run. Case tetap pada status sebelumnya dan dapat dicoba kembali.',
    recoveryActionLabel: 'Coba jalankan ulang',
  },
  INTERNAL_ERROR: {
    title: 'Terjadi kesalahan sistem',
    description: 'Terjadi kegagalan internal pada layanan. Muat ulang state terbaru atau coba beberapa saat lagi.',
  },
};

export function getErrorGuidance(error: unknown): ErrorRecoveryGuidance & {
  code: ApiErrorCode;
  serverMessage?: string;
} {
  if (error instanceof SolvioApiError) {
    const base = ERROR_GUIDANCE_MAP[error.code] ?? ERROR_GUIDANCE_MAP.INTERNAL_ERROR;
    return {
      ...base,
      code: error.code,
      serverMessage: error.message,
    };
  }
  return {
    ...ERROR_GUIDANCE_MAP.INTERNAL_ERROR,
    code: 'INTERNAL_ERROR',
    serverMessage: error instanceof Error ? error.message : 'Kesalahan tidak diketahui.',
  };
}
