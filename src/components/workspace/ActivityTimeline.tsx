import { useMemo, useState } from 'react';
import type { TimelineCategory, TimelineEvent } from '../../types/domain';
import { formatDateTime } from '../../utils/format';

const CATEGORY_LABEL: Record<TimelineCategory, string> = {
  CASE_EVENT: 'Case',
  AGENT_EVENT: 'KITO Agent',
  PROPOSAL_EVENT: 'Proposal',
  APPROVAL_EVENT: 'Approval',
  ACTION_EVENT: 'Fulfilment',
};

export function ActivityTimeline({ events }: { events: TimelineEvent[] }) {
  const [filter, setFilter] = useState<'ALL' | 'AGENT' | 'DECISION'>('ALL');

  const sortedEvents = useMemo(() => {
    const ordered = [...events].sort(
      (a, b) => new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime()
    );
    if (filter === 'AGENT') {
      return ordered.filter((e) => e.category === 'AGENT_EVENT');
    }
    if (filter === 'DECISION') {
      return ordered.filter(
        (e) =>
          e.category === 'PROPOSAL_EVENT' ||
          e.category === 'APPROVAL_EVENT' ||
          e.category === 'ACTION_EVENT'
      );
    }
    return ordered;
  }, [events, filter]);

  return (
    <section
      id="riwayat"
      aria-labelledby="heading-timeline"
      className="work-card scroll-mt-28 overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-[#f7ecd9] px-5 py-4">
        <div>
          <h2 id="heading-timeline" className="text-lg font-bold tracking-tight">
            Riwayat kasus
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            {events.length} aktivitas · Terlama ke terbaru
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filter riwayat kasus">
          {(
            [
              { id: 'ALL', label: 'Semua' },
              { id: 'AGENT', label: 'KITO' },
              { id: 'DECISION', label: 'Keputusan' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={`work-touch min-h-[36px] rounded-sm border px-2.5 text-xs font-semibold ${
                filter === tab.id
                  ? 'border-transparent bg-[#2e1a0f] text-[#f7ead2]'
                  : 'border-[#E2E0DA] bg-[#F7F6F3] text-[#4B5563] hover:text-[#181C20]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {sortedEvents.length === 0 ? (
        <p className="p-4 text-xs text-ink-muted">
          {events.length ? 'Tidak ada aktivitas dalam kategori ini. Pilih Semua untuk melihat riwayat.' : 'Aktivitas akan muncul saat kasus diperbarui.'}
        </p>
      ) : (
        <ol className="work-timeline my-2 mr-4 !ml-5">
          {sortedEvents.map((evt) => (
            <li
              key={evt.id}
              className="work-timeline-item work-status text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-ink-muted">{CATEGORY_LABEL[evt.category]}</span>
                <time
                  dateTime={evt.occurredAt}
                  className="text-[11px] tabular-nums text-[#4B5563]"
                >
                  {formatDateTime(evt.occurredAt)}
                </time>
              </div>
              <div className="mt-1 text-sm font-semibold text-ink">{evt.title}</div>
              {evt.detail && (
                <p className="mt-1 leading-relaxed text-[#4B5563]">{evt.detail}</p>
              )}
              <div className="mt-1.5 text-[11px] text-[#4B5563]">
                Aktor: <span className="font-medium text-[#181C20]">{evt.actorLabel}</span>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
