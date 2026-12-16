import { useState, type FormEvent } from 'react';
import { Check, CheckCircle2, Copy, Play, ShieldAlert, X } from 'lucide-react';
import { solvioApi } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import type {
  CaseDetail,
  EnrichedShipAction,
  EnrichedTechnicianAction,
} from '../../types/domain';
import { formatDateTime } from '../../utils/format';
import { ErrorBanner } from '../ErrorBanner';
import { ProposalStatusBadge } from '../StatusBadge';

interface ProposalReviewCardProps {
  caseDetail: CaseDetail;
  onUpdated: () => Promise<void> | void;
  onStartNewInvestigation: () => Promise<void> | void;
  startingNewRun: boolean;
}

export function ProposalReviewCard({
  caseDetail,
  onUpdated,
  onStartNewInvestigation,
  startingNewRun,
}: ProposalReviewCardProps) {
  const { session, isSupervisor, handleAuthError } = useAuth();
  const proposal = caseDetail.proposal;

  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<unknown>(null);
  const [copiedDraft, setCopiedDraft] = useState(false);

  if (!proposal) return null;

  const isShip = proposal.proposalType === 'SHIP_REPLACEMENT_COMPONENT';
  const shipAction = isShip ? (proposal.action as EnrichedShipAction) : null;
  const techAction = !isShip ? (proposal.action as EnrichedTechnicianAction) : null;

  const handleApprove = async () => {
    setActionError(null);
    setSubmitting(true);
    try {
      await solvioApi.approveProposal(session, proposal.id);
      await onUpdated();
    } catch (err) {
      if (!handleAuthError(err)) {
        setActionError(err);
        // Refresh case immediately so 409 PROPOSAL_STALE reflects OPEN + STALE state
        await onUpdated();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async (e: FormEvent) => {
    e.preventDefault();
    if (rejectReason.trim().length < 3) return;
    setActionError(null);
    setSubmitting(true);
    try {
      await solvioApi.rejectProposal(session, proposal.id, rejectReason);
      setRejectOpen(false);
      setRejectReason('');
      await onUpdated();
    } catch (err) {
      if (!handleAuthError(err)) {
        setActionError(err);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(proposal.customerMessageDraft);
      setCopiedDraft(true);
      setTimeout(() => setCopiedDraft(false), 1800);
    } catch {
      // Clipboard blocked in restricted browser context
    }
  };

  const canSupervisorReview =
    isSupervisor &&
    proposal.status === 'PENDING_APPROVAL' &&
    caseDetail.status === 'AWAITING_APPROVAL';

  return (
    <section
      id="proposal"
      aria-labelledby="heading-proposal"
      className="work-ledger-section"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E0DA] pb-3">
        <div>
          <h2 id="heading-proposal" className="text-sm font-bold text-[#181C20]">
            Proposal Resolusi KITO
          </h2>
          <div className="mt-0.5 text-xs font-medium text-[#4B5563]">
            {shipAction ? 'Pengiriman komponen' : techAction ? 'Kunjungan teknisi' : proposal.proposalType}
            {' · '}Investigasi <span className="wrap-anywhere">{proposal.runId}</span>
          </div>
        </div>
        <ProposalStatusBadge status={proposal.status} />
      </div>

      {actionError != null && (
        <div className="mt-3">
          <ErrorBanner error={actionError} onDismiss={() => setActionError(null)} />
        </div>
      )}

      {/* Stale Proposal Explicit Recovery */}
      {proposal.status === 'STALE' && (
        <div
          role="alert"
          className="mt-3.5 rounded border border-orange-300 bg-orange-50 p-3.5 text-xs text-orange-950"
        >
          <div className="flex items-start gap-2">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-orange-800" aria-hidden="true" />
            <div className="space-y-2">
              <p className="font-bold text-orange-900">
                Proposal Kedaluwarsa (409 PROPOSAL_STALE)
              </p>
              <p className="leading-relaxed">
                {proposal.staleReason ||
                  'Data stok gudang atau ketersediaan slot teknisi berubah setelah proposal ini disusun, sehingga sistem mengembalikan case ke status OPEN.'}
              </p>
              {caseDetail.status === 'OPEN' && !caseDetail.activeRun && (
                <button
                  type="button"
                  disabled={startingNewRun}
                  onClick={() => void onStartNewInvestigation()}
                  className="work-primary text-xs disabled:opacity-55"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {startingNewRun
                      ? 'Memulai investigasi…'
                      : 'Mulai investigasi baru'}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="mt-5 space-y-5 text-sm">
        <div className="rounded-xl border border-border bg-[#fdf6ea] p-4">
          <h3 className="work-label text-ink-muted">Tindakan yang disarankan</h3>
          <p className="mt-2 text-lg font-bold leading-snug tracking-tight text-ink">{proposal.summary}</p>
        </div>

        {/* Enriched Action Details */}
        {shipAction && (
          <dl className="work-readout grid grid-cols-1 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-[#4B5563]">Komponen Pengganti</dt>
              <dd className="font-semibold text-[#181C20]">
                {shipAction.componentName} ({shipAction.componentCode})
              </dd>
            </div>
            <div>
              <dt className="text-[#4B5563]">Kuantitas Pengiriman</dt>
              <dd className="font-bold tabular-nums text-[#181C20]">{shipAction.quantity} unit</dd>
            </div>
            <div>
              <dt className="text-[#4B5563]">Gudang Sumber</dt>
              <dd className="font-semibold text-[#181C20]">
                {shipAction.warehouseName} ({shipAction.warehouseCity})
              </dd>
            </div>
            <div>
              <dt className="text-[#4B5563]">Stok Tersedia di Gudang</dt>
              <dd className="font-bold tabular-nums text-[#1D6F63]">
                {shipAction.availableStock} unit
              </dd>
            </div>
          </dl>
        )}

        {techAction && (
          <dl className="work-readout grid grid-cols-1 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-[#4B5563]">Teknisi Ditugaskan</dt>
              <dd className="font-semibold text-[#181C20]">{techAction.technicianName}</dd>
            </div>
            <div>
              <dt className="text-[#4B5563]">Area Layanan</dt>
              <dd className="font-semibold tabular-nums text-[#181C20]">
                {techAction.serviceArea}
              </dd>
            </div>
            <div>
              <dt className="text-[#4B5563]">Jadwal Slot</dt>
              <dd className="font-bold tabular-nums text-[#181C20]">
                {techAction.scheduledDate} ({techAction.timeWindow})
              </dd>
            </div>
            {techAction.componentName && (
              <div>
                <dt className="text-[#4B5563]">Komponen Terkait</dt>
                <dd className="font-semibold text-[#181C20]">{techAction.componentName}</dd>
              </div>
            )}
          </dl>
        )}

        <div>
          <h3 className="work-label text-ink-muted">Dasar rekomendasi</h3>
          <p className="mt-1 text-sm leading-relaxed text-ink">{proposal.rationale}</p>
        </div>

        <div>
          <h3 className="work-label text-ink-muted">Fakta pendukung</h3>
          <ul className="mt-2 space-y-1.5 text-[13px] leading-snug text-ink">
            {proposal.supportingFacts.map((fact, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4c612e]" aria-hidden="true" />
                <span>{fact}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Supervisor Approval / Rejection Controls */}
        {canSupervisorReview && (
          <div className="space-y-3 border-t border-[#ead9bf] pt-4">
            <div role="note" className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
              <p>
                <strong>Perlu persetujuan Supervisor.</strong>{' '}
                Approval akan membuat reservasi dan permintaan penggantian di sistem.
                Ini belum mengirim barang dan belum menandai kasus selesai.
              </p>
            </div>
            {!rejectOpen ? (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleApprove()}
                  className="work-approve text-sm disabled:opacity-55"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  {submitting ? 'Memproses…' : 'Setujui dan jalankan'}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setRejectOpen(true)}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[.7rem] border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-800 hover:bg-red-50 disabled:opacity-55"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  Tolak proposal
                </button>
              </div>
            ) : (
              <form onSubmit={handleReject} className="space-y-2.5 rounded border border-red-200 bg-red-50/50 p-3">
                <label
                  htmlFor="reject-reason-input"
                  className="block text-xs font-bold text-[#181C20]"
                >
                  Alasan Penolakan (wajib minimal 3 karakter) <span className="text-red-700">*</span>
                </label>
                <textarea
                  id="reject-reason-input"
                  rows={3}
                  required
                  minLength={3}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Jelaskan alasan penolakan atau instruksi tindak lanjut..."
                  className="block w-full rounded border border-[#C9C5BC] bg-white px-3 py-2 text-xs text-[#181C20]"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    disabled={submitting || rejectReason.trim().length < 3}
                    className="inline-flex min-h-[40px] items-center rounded bg-red-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50"
                  >
                    {submitting ? 'Menolak...' : 'Konfirmasi Reject'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRejectOpen(false);
                      setRejectReason('');
                    }}
                    className="inline-flex min-h-[40px] items-center rounded border border-[#C9C5BC] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#181C20]"
                  >
                    Batal
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        <div className="rounded-xl border border-border bg-surface-muted/70 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#4B5563]">
              Draf pesan pelanggan
            </span>
            <button
              type="button"
              onClick={() => void handleCopyMessage()}
              className="inline-flex min-h-[32px] items-center gap-1 rounded border border-[#C9C5BC] bg-white px-2.5 text-[11px] font-semibold text-[#181C20] hover:bg-[#F1EFEA]"
            >
              {copiedDraft ? (
                <>
                  <Check className="h-3 w-3 text-[#1D6F63]" aria-hidden="true" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  <span>Salin</span>
                </>
              )}
            </button>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#181C20]">
            {proposal.customerMessageDraft}
          </p>
        </div>

        {proposal.status === 'REJECTED' && proposal.rejectionReason && (
          <div className="rounded border border-red-300 bg-red-50 p-3 text-xs text-red-900">
            <div className="font-bold">Alasan Penolakan Supervisor:</div>
            <p className="mt-1">{proposal.rejectionReason}</p>
            {proposal.reviewedByEmail && (
              <div className="mt-1 text-[11px] tabular-nums text-red-800">
                Ditolak oleh {proposal.reviewedByEmail} pada {formatDateTime(proposal.reviewedAt)}
              </div>
            )}
          </div>
        )}

        {!isSupervisor && proposal.status === 'PENDING_APPROVAL' && (
          <p className="border-t border-[#E2E0DA] pt-3 text-xs text-[#4B5563]">
            Menunggu keputusan Supervisor.
          </p>
        )}
      </div>
    </section>
  );
}
