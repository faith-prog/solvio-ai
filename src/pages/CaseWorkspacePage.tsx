import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, CheckSquare, Play, RefreshCw } from 'lucide-react';
import { solvioApi } from '../api/client';
import { AppShell } from '../components/AppShell';
import { ErrorBanner } from '../components/ErrorBanner';
import { KitoMascot } from '../components/KitoMascot';
import { CaseStatusBadge, CaseTypeTag, RunStatusBadge } from '../components/StatusBadge';
import { ActionFulfilmentCard } from '../components/workspace/ActionFulfilmentCard';
import { ActivityTimeline } from '../components/workspace/ActivityTimeline';
import { ContextBomCard } from '../components/workspace/ContextBomCard';
import { EvidenceCard } from '../components/workspace/EvidenceCard';
import { ProposalReviewCard } from '../components/workspace/ProposalReviewCard';
import { useAuth } from '../context/AuthContext';
import type { AgentRun, AgentRunStatus, CaseDetail } from '../types/domain';
import { formatDateTime } from '../utils/format';

const TERMINAL_RUN_STATUSES: AgentRunStatus[] = [
  'COMPLETED',
  'NEEDS_INPUT',
  'NEEDS_MANUAL_REVIEW',
  'FAILED',
  'CANCELLED',
];

function isActiveRunStatus(status: AgentRunStatus | undefined): boolean {
  return status === 'QUEUED' || status === 'RUNNING';
}

export function CaseWorkspacePage() {
  const { caseId } = useParams<{ caseId: string }>();
  const { session, isSupervisor, handleAuthError } = useAuth();

  const [caseDetail, setCaseDetail] = useState<CaseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const [startingRun, setStartingRun] = useState(false);
  const [closingCase, setClosingCase] = useState(false);
  const [polledRun, setPolledRun] = useState<AgentRun | null>(null);

  const pollTimerRef = useRef<number | null>(null);

  const fetchDetail = useCallback(async () => {
    if (!caseId) return;
    try {
      const detail = await solvioApi.getCaseDetail(session, caseId);
      setCaseDetail(detail);
      setPolledRun(detail.activeRun ?? detail.latestRun);
      setError(null);
    } catch (err) {
      if (!handleAuthError(err)) {
        setError(err);
      }
    } finally {
      setLoading(false);
    }
  }, [caseId, session, handleAuthError]);

  useEffect(() => {
    setLoading(true);
    void fetchDetail();
  }, [fetchDetail]);

  const activeRunId =
    caseDetail?.activeRun && isActiveRunStatus(caseDetail.activeRun.status)
      ? caseDetail.activeRun.id
      : polledRun && isActiveRunStatus(polledRun.status)
        ? polledRun.id
        : null;

  useEffect(() => {
    if (!caseId || !activeRunId) return;

    let cancelled = false;
    const tick = async () => {
      try {
        const updatedRun = await solvioApi.pollAgentRun(session, caseId, activeRunId);
        if (cancelled) return;
        setPolledRun(updatedRun);

        // Refresh full case detail so timeline and resulting state stay in sync
        const freshDetail = await solvioApi.getCaseDetail(session, caseId);
        if (cancelled) return;
        setCaseDetail(freshDetail);

        if (!TERMINAL_RUN_STATUSES.includes(updatedRun.status)) {
          pollTimerRef.current = window.setTimeout(() => void tick(), 900);
        }
      } catch (err) {
        if (!cancelled && !handleAuthError(err)) {
          setError(err);
        }
      }
    };

    pollTimerRef.current = window.setTimeout(() => void tick(), 800);

    return () => {
      cancelled = true;
      if (pollTimerRef.current !== null) {
        window.clearTimeout(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };
  }, [caseId, activeRunId, session, handleAuthError]);

  const handleStartInvestigation = async () => {
    if (!caseId) return;
    setError(null);
    setStartingRun(true);
    try {
      const run = await solvioApi.startAgentRun(session, caseId);
      setPolledRun(run);
      await fetchDetail();
    } catch (err) {
      if (!handleAuthError(err)) {
        setError(err);
        await fetchDetail();
      }
    } finally {
      setStartingRun(false);
    }
  };

  const handleCloseCase = async () => {
    if (!caseId) return;
    setError(null);
    setClosingCase(true);
    try {
      await solvioApi.closeCase(session, caseId);
      await fetchDetail();
    } catch (err) {
      if (!handleAuthError(err)) {
        setError(err);
      }
    } finally {
      setClosingCase(false);
    }
  };

  const canStartInvestigation =
    Boolean(caseDetail) &&
    (caseDetail?.status === 'OPEN' || caseDetail?.status === 'NEEDS_MANUAL_REVIEW') &&
    !activeRunId;

  const canSupervisorClose =
    isSupervisor && caseDetail?.status === 'RESOLVED';

  const currentRun = polledRun ?? caseDetail?.activeRun ?? caseDetail?.latestRun ?? null;
  const showResolutionFirst =
    caseDetail?.status === 'AWAITING_APPROVAL' || caseDetail?.status === 'ACTION_IN_PROGRESS' ||
    caseDetail?.status === 'RESOLVED' || caseDetail?.status === 'CLOSED';
  const proposal = caseDetail?.proposal ? <ProposalReviewCard
    key="proposal"
    caseDetail={caseDetail}
    onUpdated={fetchDetail}
    onStartNewInvestigation={handleStartInvestigation}
    startingNewRun={startingRun}
  /> : null;
  const fulfilment = caseDetail?.resolutionAction ? <ActionFulfilmentCard
    key="fulfilment"
    caseDetail={caseDetail}
    onUpdated={fetchDetail}
  /> : null;
  const resolutionSections = caseDetail?.status === 'AWAITING_APPROVAL'
    ? [proposal, fulfilment]
    : [fulfilment, proposal];
  const investigationEvents = caseDetail
    ? [...caseDetail.timeline]
        .filter((evt) => evt.category === 'AGENT_EVENT' || evt.category === 'PROPOSAL_EVENT')
        .sort((a, b) => new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime())
    : [];

  return (
    <AppShell onDataReset={() => void fetchDetail()}>
      {loading ? (
        <div
          role="status"
          className="rounded-md border border-border bg-surface p-8 text-center text-sm text-ink-muted"
        >
          Memuat workspace investigasi case...
        </div>
      ) : !caseDetail ? (
        <div className="space-y-4">
          <Link
            to="/cases"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-approve hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Kembali ke Case Queue
          </Link>
          <ErrorBanner error={error} onRetryOrRefresh={() => void fetchDetail()} />
        </div>
      ) : (
        <div className="space-y-5">
          <header id="ringkasan" key={caseDetail.id} className="work-record work-entry">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0 space-y-3">
                <Link
                  to="/cases"
                  className="work-touch inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Kembali ke antrean
                </Link>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="work-title wrap-anywhere">
                    {caseDetail.caseNumber}
                  </h1>
                  <span aria-live="polite" aria-atomic="true">
                    <CaseStatusBadge key={caseDetail.status} status={caseDetail.status} />
                  </span>
                  <CaseTypeTag caseType={caseDetail.caseType} />
                </div>
                <p className="line-clamp-2 max-w-[72ch] text-sm leading-relaxed text-ink-muted">
                  {caseDetail.description}
                </p>
                <div className="text-xs tabular-nums text-ink-muted">
                  Pesanan {caseDetail.order.orderNumber} · Dibuat oleh {caseDetail.createdByEmail} pada{' '}
                  {formatDateTime(caseDetail.createdAt)}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {canStartInvestigation && (
                  <button
                    type="button"
                    disabled={startingRun}
                    onClick={() => void handleStartInvestigation()}
                    className="work-primary text-xs disabled:opacity-55"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {startingRun
                        ? 'Memulai investigasi…'
                        : caseDetail.latestRun
                          ? 'Mulai investigasi baru'
                          : 'Mulai investigasi'}
                    </span>
                  </button>
                )}

                {canSupervisorClose && (
                  <button
                    type="button"
                    disabled={closingCase}
                    onClick={() => void handleCloseCase()}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded bg-brand-walnut px-4 py-2 text-xs font-semibold text-surface hover:bg-wood-oak disabled:opacity-55"
                  >
                    <CheckSquare className="h-4 w-4" aria-hidden="true" />
                    <span>{closingCase ? 'Menutup kasus…' : 'Tutup kasus'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void fetchDetail()}
                  aria-label="Muat ulang detail case"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-border-strong bg-surface-muted px-3 py-2 text-xs font-semibold text-ink hover:bg-surface-muted"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Muat ulang</span>
                </button>
              </div>
            </div>

          </header>

          {error != null && (
            <ErrorBanner
              error={error}
              onRetryOrRefresh={() => void fetchDetail()}
              onDismiss={() => setError(null)}
            />
          )}

          <nav className="work-section-nav" aria-label="Bagian kasus">
            <a href="#ringkasan">Ringkasan</a>
            <a href="#konteks">Konteks &amp; bukti</a>
            <a href="#investigasi">Investigasi KITO</a>
            <a href="#proposal">Proposal</a>
            <a href="#riwayat">Riwayat</a>
          </nav>

          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2 xl:grid-cols-[minmax(0,.95fr)_minmax(0,1.1fr)_minmax(0,1fr)]">
            <div className={`${showResolutionFirst ? 'order-2' : 'order-1'} min-w-0 space-y-5 lg:order-1`}>
              <ContextBomCard caseDetail={caseDetail} />
              <EvidenceCard caseDetail={caseDetail} onEvidenceUploaded={fetchDetail} />
            </div>

            <div className="order-3 min-w-0 space-y-5 lg:order-2">
              <section id="investigasi" aria-labelledby="heading-investigasi" className="work-ledger-section">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                  <div className="flex items-center gap-3">
                    <KitoMascot size={38} variant="investigator" className="shrink-0" />
                    <div>
                      <h2 id="heading-investigasi" className="text-base font-bold text-ink">KITO — Hasil investigasi</h2>
                      <p className="mt-0.5 text-xs text-ink-muted" aria-live="polite">
                        {currentRun
                          ? currentRun.currentStepLabel || (currentRun.failureMessage ?? `Status run: ${currentRun.status}`)
                          : 'Belum dijalankan untuk kasus ini.'}
                      </p>
                    </div>
                  </div>
                  {currentRun ? (
                    <RunStatusBadge key={currentRun.status} status={currentRun.status} />
                  ) : (
                    <span className="rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink-muted">
                      Belum dijalankan
                    </span>
                  )}
                </div>

                {currentRun && (
                  <p className="mt-3 text-[11px] tabular-nums text-ink-muted">
                    Run ID: <span className="break-all font-semibold text-ink">{currentRun.id}</span>
                    {activeRunId ? ' · Investigasi aktif, halaman diperbarui otomatis.' : ''}
                  </p>
                )}

                {investigationEvents.length > 0 ? (
                  <ol className="mt-2 divide-y divide-[#ead9bf]">
                    {investigationEvents.map((evt) => {
                      const needsAttention = /tidak tersedia|tidak cukup|manual review|bukti tambahan|gagal|out of stock/i.test(`${evt.title} ${evt.detail ?? ''}`);
                      return (
                        <li key={evt.id} className="flex items-start gap-3 py-3.5">
                          {needsAttention ? (
                            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
                          ) : (
                            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#4c612e]" aria-hidden="true" />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                              <span className="text-sm font-bold text-ink">{evt.title}</span>
                              <time dateTime={evt.occurredAt} className="text-[11px] tabular-nums text-ink-muted">
                                {formatDateTime(evt.occurredAt)}
                              </time>
                            </div>
                            {evt.detail && <p className="mt-1 text-xs leading-relaxed text-ink-muted">{evt.detail}</p>}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                ) : (
                  <div className="mt-4 rounded-xl border border-dashed border-border-strong bg-surface p-4 text-sm leading-relaxed text-ink-muted">
                    Mulai investigasi untuk mencocokkan daftar komponen, bukti, stok gudang, dan jadwal teknisi.
                    {canStartInvestigation && (
                      <button
                        type="button"
                        disabled={startingRun}
                        onClick={() => void handleStartInvestigation()}
                        className="work-primary mt-3 text-xs disabled:opacity-55"
                      >
                        <Play className="h-4 w-4" aria-hidden="true" />
                        <span>{startingRun ? 'Memulai investigasi…' : 'Mulai investigasi'}</span>
                      </button>
                    )}
                  </div>
                )}
              </section>

              <ActivityTimeline events={caseDetail.timeline} />
            </div>

            <div className={`${showResolutionFirst ? 'order-1' : 'order-2'} min-w-0 lg:order-3 lg:col-span-2 xl:col-span-1`}>
              <div className="space-y-5 xl:sticky xl:top-24">
                {resolutionSections.some(Boolean) ? resolutionSections : (
                  <section id="proposal" aria-labelledby="heading-proposal-empty" className="work-ledger-section">
                    <h2 id="heading-proposal-empty" className="text-base font-bold text-ink">Proposal resolusi</h2>
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                      Belum ada proposal. Proposal KITO akan muncul di sini setelah investigasi selesai,
                      lengkap dengan dasar rekomendasi dan tindakan yang perlu disetujui.
                    </p>
                  </section>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
