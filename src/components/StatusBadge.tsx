import type {
  AgentRunStatus,
  CaseStatus,
  CaseType,
  EvidenceType,
  ProposalStatus,
  ReplacementRequestStatus,
  ResolutionActionStatus,
  ServiceBookingStatus,
} from '../types/domain';

type Tone = 'slate' | 'amber' | 'orange' | 'indigo' | 'crimson' | 'emerald' | 'zinc';

const TONE_CLASSES: Record<Tone, string> = {
  slate: 'bg-surface-muted text-ink border-border-strong',
  amber: 'bg-amber-100 text-amber-900 border-amber-300',
  orange: 'bg-orange-100 text-orange-900 border-orange-300',
  indigo: 'bg-surface-muted text-ink border-border-strong',
  crimson: 'bg-red-100 text-red-900 border-red-300',
  emerald: 'bg-[#edf0e5] text-approve-hover border-[#9baa7d]',
  zinc: 'bg-surface-muted text-ink-muted border-border',
};

const CASE_STATUS_META: Record<CaseStatus, { label: string; tone: Tone }> = {
  OPEN: { label: 'OPEN', tone: 'slate' },
  INVESTIGATING: { label: 'INVESTIGATING', tone: 'amber' },
  WAITING_FOR_EVIDENCE: { label: 'WAITING FOR EVIDENCE', tone: 'orange' },
  AWAITING_APPROVAL: { label: 'AWAITING APPROVAL', tone: 'amber' },
  NEEDS_MANUAL_REVIEW: { label: 'NEEDS MANUAL REVIEW', tone: 'crimson' },
  ACTION_IN_PROGRESS: { label: 'ACTION IN PROGRESS', tone: 'amber' },
  RESOLVED: { label: 'RESOLVED', tone: 'emerald' },
  CLOSED: { label: 'CLOSED', tone: 'zinc' },
};

const RUN_STATUS_META: Record<AgentRunStatus, { label: string; tone: Tone }> = {
  QUEUED: { label: 'QUEUED', tone: 'slate' },
  RUNNING: { label: 'RUNNING', tone: 'amber' },
  COMPLETED: { label: 'COMPLETED', tone: 'emerald' },
  NEEDS_INPUT: { label: 'NEEDS INPUT', tone: 'orange' },
  NEEDS_MANUAL_REVIEW: { label: 'NEEDS MANUAL REVIEW', tone: 'crimson' },
  FAILED: { label: 'FAILED', tone: 'crimson' },
  CANCELLED: { label: 'CANCELLED', tone: 'zinc' },
};

const PROPOSAL_STATUS_META: Record<ProposalStatus, { label: string; tone: Tone }> = {
  PENDING_APPROVAL: { label: 'PENDING APPROVAL', tone: 'amber' },
  APPROVED: { label: 'APPROVED', tone: 'emerald' },
  REJECTED: { label: 'REJECTED', tone: 'crimson' },
  STALE: { label: 'STALE', tone: 'orange' },
  EXECUTED: { label: 'EXECUTED', tone: 'emerald' },
};

const ACTION_STATUS_META: Record<
  ResolutionActionStatus | ReplacementRequestStatus | ServiceBookingStatus,
  { label: string; tone: Tone }
> = {
  CREATED: { label: 'CREATED', tone: 'slate' },
  IN_PROGRESS: { label: 'IN PROGRESS', tone: 'amber' },
  COMPLETED: { label: 'COMPLETED', tone: 'emerald' },
  FAILED: { label: 'FAILED', tone: 'crimson' },
  CANCELLED: { label: 'CANCELLED', tone: 'zinc' },
  REQUESTED: { label: 'REQUESTED', tone: 'amber' },
  DELIVERED: { label: 'DELIVERED', tone: 'emerald' },
  BOOKED: { label: 'BOOKED', tone: 'amber' },
};

export function CaseStatusBadge({ status }: { status: CaseStatus }) {
  const meta = CASE_STATUS_META[status];
  return (
    <span
      className={`work-status inline-flex items-center rounded-full border px-2.5 py-1 whitespace-nowrap text-xs font-bold tracking-tight ${TONE_CLASSES[meta.tone]}`}
    >
      {meta.label}
    </span>
  );
}

export function RunStatusBadge({ status }: { status: AgentRunStatus }) {
  const meta = RUN_STATUS_META[status];
  return (
    <span
      className={`work-status inline-flex items-center rounded-sm border px-2 py-0.5 text-xs font-semibold tracking-tight ${TONE_CLASSES[meta.tone]}`}
    >
      {meta.label}
    </span>
  );
}

export function ProposalStatusBadge({ status }: { status: ProposalStatus }) {
  const meta = PROPOSAL_STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-bold tracking-tight ${TONE_CLASSES[meta.tone]}`}
    >
      {meta.label}
    </span>
  );
}

export function ActionStatusBadge({
  status,
}: {
  status: ResolutionActionStatus | ReplacementRequestStatus | ServiceBookingStatus;
}) {
  const meta = ACTION_STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-bold tracking-tight ${TONE_CLASSES[meta.tone]}`}
    >
      {meta.label}
    </span>
  );
}

export function CaseTypeTag({ caseType }: { caseType: CaseType }) {
  const label = caseType === 'MISSING_COMPONENT' ? 'Komponen Hilang' : 'Komponen Rusak';
  return (
    <span className="inline-flex items-center rounded border border-border bg-surface-muted px-2 py-0.5 text-xs font-medium text-ink">
      {label}
    </span>
  );
}

export function EvidenceTypeTag({ evidenceType }: { evidenceType: EvidenceType }) {
  return (
    <span className="inline-flex items-center rounded border border-border bg-surface px-2 py-0.5 text-xs font-medium text-ink-muted">
      {evidenceType}
    </span>
  );
}
