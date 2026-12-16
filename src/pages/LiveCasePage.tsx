import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { solvioApi } from '../api/client';
import type { components } from '../api/generated/solvio-v1';
import { AppShell } from '../components/AppShell';
import { ErrorBanner } from '../components/ErrorBanner';
import { CaseStatusBadge, CaseTypeTag } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

export function LiveCasePage() {
  const { caseId } = useParams();
  const { session, handleAuthError } = useAuth();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    caseId: string;
    attempt: number;
    detail?: components['schemas']['CaseDetail'];
    error?: unknown;
  }>();

  useEffect(() => {
    if (!caseId) return;
    const controller = new AbortController();
    void solvioApi.getLiveCase(session, caseId, controller.signal)
      .then((detail) => {
        if (!controller.signal.aborted) setResult({ caseId, attempt, detail });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted && !handleAuthError(error)) setResult({ caseId, attempt, error });
      });
    return () => controller.abort();
  }, [caseId, attempt, session, handleAuthError]);

  const current = result && result.caseId === caseId && result.attempt === attempt ? result : undefined;
  const detail = current?.detail;
  return (
    <AppShell>
      <Link to="/cases" className="work-touch inline-flex items-center text-sm font-semibold text-accent hover:underline">
        Kembali ke antrean
      </Link>
      {!current ? <p role="status" className="mt-4 text-sm">Memuat detail kasus dari Core…</p>
        : !detail ? <ErrorBanner error={current.error} onRetryOrRefresh={() => setAttempt((n) => n + 1)} />
        : (
          <>
            <header className="work-record mt-4 space-y-3">
              <h1 className="work-title wrap-anywhere">{detail.caseNumber}</h1>
              <div className="flex flex-wrap gap-2">
                <CaseStatusBadge status={detail.status} />
                <CaseTypeTag caseType={detail.caseType} />
              </div>
              <p className="text-sm text-ink-muted">{detail.order.orderNumber} · {detail.order.customerName}</p>
            </header>
            <section className="work-ledger-section mt-5" aria-labelledby="live-case-complaint">
              <h2 id="live-case-complaint" className="font-bold">Keluhan</h2>
              <p className="mt-2 wrap-anywhere">{detail.description}</p>
              <p className="mt-2 text-sm text-ink-muted">
                {[detail.orderItem.product?.name, detail.componentName, `${detail.affectedQuantity} unit terdampak`].filter(Boolean).join(' · ')}
              </p>
              {detail.evidenceRequestNote && <p className="mt-3 text-sm">{detail.evidenceRequestNote}</p>}
            </section>
            <p className="border-t border-border pt-4 text-sm text-ink-muted">
              Detail ini berasal dari Core. Bukti, investigasi KITO, dan tindakan Supervisor belum tersedia di mode live.
            </p>
          </>
        )}
    </AppShell>
  );
}
