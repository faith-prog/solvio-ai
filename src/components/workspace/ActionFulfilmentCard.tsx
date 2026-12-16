import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { solvioApi } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import type { CaseDetail } from '../../types/domain';
import { formatDateTime } from '../../utils/format';
import { ErrorBanner } from '../ErrorBanner';
import { ActionStatusBadge } from '../StatusBadge';

interface ActionFulfilmentCardProps {
  caseDetail: CaseDetail;
  onUpdated: () => Promise<void> | void;
}

export function ActionFulfilmentCard({
  caseDetail,
  onUpdated,
}: ActionFulfilmentCardProps) {
  const { session, isSupervisor, handleAuthError } = useAuth();
  const action = caseDetail.resolutionAction;

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);

  if (!action) return null;

  const handleMarkCompleted = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await solvioApi.markActionCompleted(session, action.id);
      await onUpdated();
    } catch (err) {
      if (!handleAuthError(err)) {
        setError(err);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="pelaksanaan"
      aria-labelledby="heading-action-fulfilment"
      className="work-ledger-section"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E0DA] pb-3">
        <div>
          <h2 id="heading-action-fulfilment" className="text-sm font-bold text-[#181C20]">
            Pelaksanaan resolusi
          </h2>
          <div className="mt-0.5 text-xs tabular-nums text-[#4B5563]">
            Action ID: {action.id} • Dibuat {formatDateTime(action.createdAt)}
          </div>
        </div>
        <ActionStatusBadge status={action.status} />
      </div>

      {error != null && (
        <div className="mt-3">
          <ErrorBanner error={error} onDismiss={() => setError(null)} />
        </div>
      )}

      {action.replacementRequest && (
        <div className="mt-3.5 rounded-xl border border-border border-l-4 border-l-wood-oak bg-[#fdf6ea] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#181C20]">
              Pengiriman komponen: <span>{action.replacementRequest.referenceCode}</span>
            </span>
            <ActionStatusBadge status={action.replacementRequest.status} />
          </div>
          <dl className="mt-2.5 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-[#4B5563]">Komponen</dt>
              <dd className="font-semibold text-[#181C20]">
                {action.replacementRequest.componentName} ({action.replacementRequest.componentCode})
              </dd>
            </div>
            <div>
              <dt className="text-[#4B5563]">Kuantitas &amp; Gudang</dt>
              <dd className="font-semibold tabular-nums text-[#181C20]">
                {action.replacementRequest.quantity} unit • {action.replacementRequest.warehouseName}
              </dd>
            </div>
            <div>
              <dt className="text-[#4B5563]">Waktu Permintaan</dt>
              <dd className="tabular-nums text-[#181C20]">
                {formatDateTime(action.replacementRequest.requestedAt)}
              </dd>
            </div>
            <div>
              <dt className="text-[#4B5563]">Waktu Diterima (Delivered)</dt>
              <dd className="tabular-nums text-[#181C20]">
                {formatDateTime(action.replacementRequest.deliveredAt)}
              </dd>
            </div>
          </dl>
        </div>
      )}

      {action.serviceBooking && (
        <div className="mt-3.5 border-l-2 border-border-strong bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#181C20]">
              Jadwal teknisi: <span>{action.serviceBooking.bookingReference}</span>
            </span>
            <ActionStatusBadge status={action.serviceBooking.status} />
          </div>
          <dl className="mt-2.5 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-[#4B5563]">Teknisi</dt>
              <dd className="font-semibold text-[#181C20]">
                {action.serviceBooking.technicianName}
              </dd>
            </div>
            <div>
              <dt className="text-[#4B5563]">Area Layanan</dt>
              <dd className="font-semibold tabular-nums text-[#181C20]">
                {action.serviceBooking.serviceArea}
              </dd>
            </div>
            <div>
              <dt className="text-[#4B5563]">Jadwal Kunjungan</dt>
              <dd className="font-semibold tabular-nums text-[#181C20]">
                {action.serviceBooking.scheduledDate} ({action.serviceBooking.timeWindow})
              </dd>
            </div>
            <div>
              <dt className="text-[#4B5563]">Waktu Selesai</dt>
              <dd className="tabular-nums text-[#181C20]">
                {formatDateTime(action.serviceBooking.completedAt)}
              </dd>
            </div>
          </dl>
        </div>
      )}

      {action.status === 'IN_PROGRESS' && (
        <div className="mt-4 border-t border-[#E2E0DA] pt-3.5">
          {isSupervisor ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#4B5563]">
                Konfirmasi secara manual setelah barang terkirim (DELIVERED) atau kunjungan teknisi selesai (COMPLETED).
              </p>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleMarkCompleted()}
                className="work-primary text-sm disabled:opacity-55"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>{submitting ? 'Menyimpan…' : 'Tandai selesai'}</span>
              </button>
            </div>
          ) : (
            <p className="text-xs text-[#4B5563]">
              Tindakan sedang berlangsung. Supervisor yang dapat menandainya selesai.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
