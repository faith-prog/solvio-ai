import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Eye, Upload, X } from 'lucide-react';
import { solvioApi } from '../../api/client';
import { ALLOWED_EVIDENCE_TYPES, isEvidenceMime, MAX_UPLOAD_BYTES } from '../../api/evidenceImage';
import { SolvioApiError } from '../../api/errors';
import { useAuth } from '../../context/AuthContext';
import type { CaseDetail, EvidenceItem, EvidenceType } from '../../types/domain';
import { formatBytes, formatDateTime } from '../../utils/format';
import { ErrorBanner } from '../ErrorBanner';
import { EvidenceTypeTag } from '../StatusBadge';

const EVIDENCE_TYPES: EvidenceType[] = [
  'DAMAGE_PHOTO',
  'COMPONENT_PHOTO',
  'ORDER_LABEL',
  'OTHER',
];

function PrivateEvidenceThumbnail({
  caseId,
  item,
  onOpenPreview,
}: {
  caseId: string;
  item: EvidenceItem;
  onOpenPreview: (item: EvidenceItem, objectUrl: string, trigger: HTMLButtonElement) => void;
}) {
  const { session, handleAuthError } = useAuth();
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    solvioApi
      .fetchEvidenceBlob(session, caseId, item.id)
      .then((blob) => {
        if (!active) return;
        createdUrl = URL.createObjectURL(blob);
        setObjectUrl(createdUrl);
      })
      .catch((err) => {
        if (!active) return;
        if (!handleAuthError(err)) {
          setLoadFailed(true);
        }
      });

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [session, caseId, item.id, handleAuthError]);

  if (loadFailed) {
    return (
      <div className="flex h-44 w-full shrink-0 items-center justify-center rounded-xl border border-red-300 bg-red-50 text-[11px] text-red-800">
        Foto tidak tersedia
      </div>
    );
  }

  if (!objectUrl) {
    return (
      <div
        className="flex h-44 w-full shrink-0 items-center justify-center rounded-xl border border-border bg-[#fdf6ea] text-[11px] text-[#4B5563]"
        aria-label="Memuat pratinjau evidence"
      >
        Memuat...
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={(event) => onOpenPreview(item, objectUrl, event.currentTarget)}
      aria-haspopup="dialog"
      aria-label={`Perbesar pratinjau ${item.fileName}`}
      className="group relative h-44 w-full shrink-0 overflow-hidden rounded-xl border border-border-strong bg-[#fdf6ea] shadow-inner"
    >
      <img
        src={objectUrl}
        onError={() => setLoadFailed(true)}
        alt={`Bukti ${item.evidenceType}: ${item.fileName}`}
        width={96}
        height={72}
        className="h-full w-full object-cover"
      />
      <span className="absolute inset-0 flex items-center justify-center bg-[#181C20]/45 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
        <Eye className="h-4 w-4 text-white" aria-hidden="true" />
      </span>
    </button>
  );
}

interface EvidenceCardProps {
  caseDetail: CaseDetail;
  onEvidenceUploaded: () => Promise<void> | void;
}

export function EvidenceCard({ caseDetail, onEvidenceUploaded }: EvidenceCardProps) {
  const { session, handleAuthError } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewDialogRef = useRef<HTMLDialogElement>(null);
  const previewTriggerRef = useRef<HTMLButtonElement | null>(null);
  const evidenceHeadingRef = useRef<HTMLHeadingElement>(null);

  const [evidenceType, setEvidenceType] = useState<EvidenceType>(
    caseDetail.requestedEvidenceType ?? 'DAMAGE_PHOTO'
  );
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [note, setNote] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<unknown>(null);

  const [lightbox, setLightbox] = useState<{
    item: EvidenceItem;
    url: string;
  } | null>(null);

  useEffect(() => {
    if (caseDetail.requestedEvidenceType) {
      setEvidenceType(caseDetail.requestedEvidenceType);
    }
  }, [caseDetail.requestedEvidenceType]);

  useEffect(() => {
    const dialog = previewDialogRef.current;
    if (lightbox && dialog && !dialog.open) dialog.showModal();
  }, [lightbox]);

  const handlePreviewClosed = () => {
    setLightbox(null);
    const trigger = previewTriggerRef.current;
    previewTriggerRef.current = null;
    (trigger?.isConnected ? trigger : evidenceHeadingRef.current)?.focus();
  };

  const handleFileChange = (file: File | null) => {
    setUploadError(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (!isEvidenceMime(file.type)) {
      setSelectedFile(null);
      setUploadError(
        new SolvioApiError(415, {
          code: 'UNSUPPORTED_MEDIA',
          message: `Format "${file.type || 'unknown'}" tidak didukung. Gunakan JPEG, PNG, atau WebP.`,
        })
      );
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setSelectedFile(null);
      setUploadError(
        new SolvioApiError(413, {
          code: 'UPLOAD_TOO_LARGE',
          message: `Ukuran file ${formatBytes(file.size)} melebihi batas maksimal 10 MB.`,
        })
      );
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    setSelectedFile(file);
  };

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;
    setUploadError(null);
    setUploading(true);
    try {
      await solvioApi.uploadEvidence(
        session,
        caseDetail.id,
        selectedFile,
        evidenceType,
        note
      );
      setSelectedFile(null);
      setNote('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      await onEvidenceUploaded();
    } catch (err) {
      if (!handleAuthError(err)) {
        setUploadError(err);
      }
    } finally {
      setUploading(false);
    }
  };

  const isClosed = caseDetail.status === 'CLOSED';

  return (
    <section
      id="bukti"
      aria-labelledby="heading-evidence"
      className="work-ledger-section"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[#E2E0DA] pb-3">
        <h2 ref={evidenceHeadingRef} id="heading-evidence" tabIndex={-1} className="text-sm font-bold text-[#181C20]">
          Bukti dan lampiran privat
        </h2>
        <span className="text-xs font-semibold tabular-nums text-[#4B5563]">
          {caseDetail.evidences.length} berkas
        </span>
      </div>

      {caseDetail.status === 'WAITING_FOR_EVIDENCE' && (
        <div
          role="status"
          className="mt-3.5 rounded border border-orange-300 bg-orange-50 p-3.5 text-xs text-orange-950"
        >
          <div className="flex flex-wrap items-center gap-2 font-bold text-orange-900">
            <span>KITO Membutuhkan Bukti Tambahan</span>
            {caseDetail.requestedEvidenceType && (
              <EvidenceTypeTag evidenceType={caseDetail.requestedEvidenceType} />
            )}
          </div>
          <p className="mt-1 leading-relaxed">
            {caseDetail.evidenceRequestNote ||
              'Unggah bukti yang diminta di bawah ini agar status case kembali OPEN dan dapat dijalankan investigasi baru.'}
          </p>
        </div>
      )}

      {uploadError != null && (
        <div className="mt-3">
          <ErrorBanner error={uploadError} onDismiss={() => setUploadError(null)} />
        </div>
      )}

      {/* Evidence List */}
      <div className="mt-3.5 space-y-2.5">
        {caseDetail.evidences.length === 0 ? (
          <p className="rounded border border-dashed border-[#D5D2CA] bg-[#F7F6F3] px-3.5 py-4 text-xs text-[#4B5563]">
            Belum ada berkas evidence diunggah untuk case ini.
          </p>
        ) : (
          caseDetail.evidences.map((ev) => (
            <div
              key={ev.id}
              className="flex flex-col items-stretch gap-3 rounded-xl border border-border bg-[#fdf6ea] p-3"
            >
              <PrivateEvidenceThumbnail
                caseId={caseDetail.id}
                item={ev}
                onOpenPreview={(item, url, trigger) => {
                  previewTriggerRef.current = trigger;
                  setLightbox({ item, url });
                }}
              />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <EvidenceTypeTag evidenceType={ev.evidenceType} />
                  <span className="truncate text-xs font-semibold text-[#181C20]">
                    {ev.fileName}
                  </span>
                </div>
                {ev.note && <p className="text-xs text-[#4B5563]">{ev.note}</p>}
                <div className="text-[11px] tabular-nums text-[#4B5563]">
                  {formatBytes(ev.sizeBytes)} • {ev.uploadedByEmail} •{' '}
                  {formatDateTime(ev.uploadedAt)}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Multipart Upload Form */}
      {!isClosed && (
        <form
          onSubmit={handleUpload}
          className="mt-4 space-y-3 border-t border-[#E2E0DA] pt-4"
        >
          <h3 className="text-sm font-bold text-ink">Tambahkan bukti</h3>
          <div className="grid grid-cols-1 gap-3">
            <div>
              <label
                htmlFor="evidence-type-select"
                className="block text-xs font-semibold text-[#4B5563]"
              >
                Jenis Bukti (Wajib) <span className="text-red-700">*</span>
              </label>
              <select
                id="evidence-type-select"
                required
                value={evidenceType}
                onChange={(e) => setEvidenceType(e.target.value as EvidenceType)}
                className="mt-1 block w-full min-h-[44px] rounded border border-[#C9C5BC] bg-white px-3 py-2 text-xs font-medium text-[#181C20]"
              >
                {EVIDENCE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="evidence-file-input"
                className="block text-xs font-semibold text-[#4B5563]"
              >
                Berkas Gambar (JPEG/PNG/WebP, maks 10 MB)
              </label>
              <input
                ref={fileInputRef}
                id="evidence-file-input"
                type="file"
                accept={ALLOWED_EVIDENCE_TYPES.join(',')}
                disabled={uploading}
                onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
                className="mt-1 block w-full min-h-[44px] rounded border border-[#C9C5BC] bg-white px-2.5 py-2 text-xs text-[#181C20] file:mr-2 file:rounded file:border-0 file:bg-[#F1EFEA] file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-[#181C20]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="evidence-note-input"
              className="block text-xs font-semibold text-[#4B5563]"
            >
              Catatan Lampiran (Opsional)
            </label>
            <input
              id="evidence-note-input"
              type="text"
              maxLength={240}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: Foto bagian engsel yang retak tampak dekat"
              className="mt-1 block w-full min-h-[44px] rounded border border-[#C9C5BC] bg-white px-3 py-2 text-xs text-[#181C20]"
            />
          </div>

          <button
            type="submit"
            disabled={!selectedFile || uploading}
            className="work-primary text-xs disabled:opacity-50"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>{uploading ? 'Mengunggah…' : 'Unggah bukti'}</span>
          </button>
        </form>
      )}

      <dialog
        ref={previewDialogRef}
        aria-label={lightbox ? `Pratinjau ${lightbox.item.fileName}` : 'Pratinjau bukti'}
        onClose={handlePreviewClosed}
        onClick={(event) => {
          const dialog = event.currentTarget;
          if (event.target !== dialog) return;
          const bounds = dialog.getBoundingClientRect();
          if (event.clientX < bounds.left || event.clientX >= bounds.right ||
              event.clientY < bounds.top || event.clientY >= bounds.bottom) {
            dialog.close();
          }
        }}
        className="fixed inset-0 m-auto max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-3xl overflow-auto rounded-md border border-border-strong bg-surface text-ink shadow-lg backdrop:bg-ink/70"
      >
        {lightbox && (
          <>
            <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
              <div className="min-w-0 space-y-1">
                <EvidenceTypeTag evidenceType={lightbox.item.evidenceType} />
                <p className="wrap-anywhere text-sm font-semibold">{lightbox.item.fileName}</p>
              </div>
              <button
                type="button"
                onClick={() => previewDialogRef.current?.close()}
                onKeyDown={(event) => {
                  if (event.key === 'Tab') event.preventDefault();
                }}
                aria-label="Tutup pratinjau"
                className="inline-flex size-11 shrink-0 items-center justify-center rounded border border-border hover:bg-surface-muted"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="grid place-items-center bg-canvas p-4">
              <img
                src={lightbox.url}
                alt={`Bukti ${lightbox.item.fileName}`}
                width={840}
                height={520}
                className="max-h-[68dvh] w-full object-contain"
              />
            </div>
          </>
        )}
      </dialog>
    </section>
  );
}
