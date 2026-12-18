import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react';
import { solvioApi } from '../api/client';
import { AppShell } from '../components/AppShell';
import { ErrorBanner } from '../components/ErrorBanner';
import { CaseStatusBadge, CaseTypeTag } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import type { QueuePage } from '../api/viewModels';
import type { CaseStatus, CaseType } from '../types/domain';
import { formatDateTime } from '../utils/format';

const CASE_STATUSES: CaseStatus[] = [
  'OPEN',
  'INVESTIGATING',
  'WAITING_FOR_EVIDENCE',
  'AWAITING_APPROVAL',
  'NEEDS_MANUAL_REVIEW',
  'ACTION_IN_PROGRESS',
  'RESOLVED',
  'CLOSED',
];

const QUEUE_VIEWS = [
  { status: '', label: 'Semua kasus' },
  { status: 'OPEN', label: 'Siap diselidiki' },
  { status: 'WAITING_FOR_EVIDENCE', label: 'Menunggu bukti' },
  { status: 'AWAITING_APPROVAL', label: 'Menunggu keputusan' },
] as const;

export function CaseQueuePage() {
  const { session, handleAuthError } = useAuth();

  const [status, setStatus] = useState<CaseStatus | ''>('');
  const [caseType, setCaseType] = useState<CaseType | ''>('');
  const [searchInput, setSearchInput] = useState('');
  const [appliedQ, setAppliedQ] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [data, setData] = useState<QueuePage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const requestSequence = useRef(0);

  const fetchCases = useCallback(async () => {
    const sequence = ++requestSequence.current;
    setLoading(true);
    setError(null);
    try {
      const result = await solvioApi.listCases(session, {
        status,
        caseType,
        q: appliedQ,
        page,
        limit,
      });
      if (sequence === requestSequence.current) setData(result);
    } catch (err) {
      if (sequence === requestSequence.current && !handleAuthError(err)) {
        setError(err);
      }
    } finally {
      if (sequence === requestSequence.current) setLoading(false);
    }
  }, [session, status, caseType, appliedQ, page, limit, handleAuthError]);

  useEffect(() => {
    void fetchCases();
    return () => { requestSequence.current += 1; };
  }, [fetchCases]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setAppliedQ(searchInput);
  };

  const handleClearFilters = () => {
    setStatus('');
    setCaseType('');
    setSearchInput('');
    setAppliedQ('');
    setPage(1);
  };

  const hasActiveFilters = Boolean(status || caseType || appliedQ);

  return (
    <AppShell onDataReset={() => void fetchCases()}>
      <div className="space-y-5 sm:space-y-6">
        <header className="work-heading work-entry flex flex-col items-start gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="work-label mb-4 flex items-center gap-2 text-ink-muted">
              <span className="work-index" aria-hidden="true">01</span>
              Operasi purnajual
            </p>
            <h1 className="work-title">Antrean kasus</h1>
            <p className="mt-3 max-w-[52ch] text-sm leading-relaxed text-ink-muted">
              Temukan laporan komponen dan lihat kasus mana yang perlu ditindaklanjuti.
            </p>
          </div>
          <Link
            to="/cases/new"
            className="work-primary shrink-0 text-sm"
          >
            <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span>Buat kasus</span>
          </Link>
        </header>

        <div className="work-priorities" role="group" aria-label="Pintasan status kasus">
          {QUEUE_VIEWS.map((view) => (
            <button
              key={view.status}
              type="button"
              aria-pressed={status === view.status}
              onClick={() => {
                setStatus(view.status);
                setPage(1);
              }}
            >
              {view.label}
            </button>
          ))}
        </div>

        {/* Filter Bar */}
        <section
          aria-label="Filter dan pencarian case"
          className="work-card p-4 sm:p-5"
        >
          <form
            onSubmit={handleSearchSubmit}
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end"
          >
            <div className="min-w-0 sm:col-span-2 lg:col-span-1">
              <label htmlFor="queue-search" className="block text-xs font-semibold text-[#4B5563]">
                Cari kasus
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id="queue-search"
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Nomor kasus, pesanan, produk, atau komponen"
                  className="block w-full min-w-0 min-h-[48px] rounded-xl border border-border-strong bg-white px-3.5 py-2.5 text-sm shadow-inner placeholder:text-[#6B7280]"
                />
                <button
                  type="submit"
                  aria-label="Cari case"
                  className="inline-flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-xl border border-border-strong bg-surface-muted px-4 text-sm font-semibold text-ink hover:bg-[#f3e2c6]"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Cari</span>
                </button>
              </div>
            </div>

            <div className="min-w-0">
              <label htmlFor="filter-status" className="block text-xs font-semibold text-[#4B5563]">
                Status kasus
              </label>
              <select
                id="filter-status"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value as CaseStatus | '');
                  setPage(1);
                }}
                className="mt-1 block w-full min-h-[44px] rounded border border-[#C9C5BC] bg-white px-3 py-2 text-sm text-[#181C20]"
              >
                <option value="">Semua Status</option>
                {CASE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0">
              <label htmlFor="filter-type" className="block text-xs font-semibold text-[#4B5563]">
                Tipe keluhan
              </label>
              <select
                id="filter-type"
                value={caseType}
                onChange={(e) => {
                  setCaseType(e.target.value as CaseType | '');
                  setPage(1);
                }}
                className="mt-1 block w-full min-h-[44px] rounded border border-[#C9C5BC] bg-white px-3 py-2 text-sm text-[#181C20]"
              >
                <option value="">Semua Tipe</option>
                <option value="MISSING_COMPONENT">MISSING_COMPONENT</option>
                <option value="DAMAGED_COMPONENT">DAMAGED_COMPONENT</option>
              </select>
            </div>

            <div className="flex items-center justify-end">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded border border-[#E2E0DA] bg-[#F7F6F3] px-2.5 text-xs font-semibold text-[#4B5563] hover:text-[#181C20]"
                >
                  Reset
                </button>
              )}
            </div>
          </form>
        </section>

        {error != null && (
          <ErrorBanner error={error} onRetryOrRefresh={() => void fetchCases()} />
        )}

        {/* Data Area */}
        <section aria-label="Daftar kasus" aria-busy={loading} className="work-register">
          <div className="work-register-bar">
            <h2 className="text-sm font-bold">Daftar laporan</h2>
            {!loading && error == null && data && (
              <span className="text-xs font-semibold">{data.totalItems} kasus ditemukan</span>
            )}
          </div>
          {loading ? (
            <div className="p-8 text-center text-sm text-[#4B5563]" role="status">
              Memuat daftar case dari workspace...
            </div>
          ) : error != null ? null : !data || data.items.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-semibold text-[#181C20]">
                {hasActiveFilters
                  ? 'Tidak ada case yang sesuai dengan filter saat ini.'
                  : 'Belum ada case tercatat di antrean.'}
              </p>
              <p className="mt-1 text-xs text-[#4B5563]">
                {hasActiveFilters
                  ? 'Ubah kata kunci pencarian atau reset filter untuk melihat seluruh case.'
                  : 'Buat case baru dari order pelanggan untuk memulai investigasi KITO.'}
              </p>
              <div className="mt-4 flex justify-center gap-2">
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="inline-flex min-h-[44px] items-center rounded border border-[#C9C5BC] bg-[#F7F6F3] px-4 text-sm font-semibold text-[#181C20]"
                  >
                    Reset Filter
                  </button>
                ) : (
                  <Link
                    to="/cases/new"
                    className="work-primary text-sm"
                  >
                    + Buat Case Pertama
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="work-table-scroll hidden xl:block" role="region" aria-label="Tabel daftar kasus, geser ke samping untuk melihat semua kolom" tabIndex={0}>
                <table className="w-full min-w-[1020px] border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-[#E2E0DA] bg-[#F7F6F3] text-xs font-semibold text-[#4B5563]">
                      <th className="px-3 py-3">Nomor kasus</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-3 py-3">Pesanan &amp; klien</th>
                      <th className="px-3 py-3">Produk</th>
                      <th className="px-3 py-3">Komponen</th>
                      <th className="px-3 py-3">Tipe Keluhan</th>
                      <th className="px-3 py-3 text-right">Dibuat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E0DA]">
                    {data.items.map((item) => (
                      <tr key={item.id} className="transition-colors hover:bg-canvas focus-within:bg-canvas">
                        <td className="px-3 py-3 align-top font-semibold tabular-nums whitespace-nowrap">
                          <Link
                            to={`/cases/${item.id}`}
                            className="text-[#7B2F24] underline-offset-2 hover:underline"
                          >
                            {item.caseNumber}
                          </Link>
                        </td>
                        <td className="px-3 py-3 align-top">
                          <CaseStatusBadge status={item.status} />
                        </td>
                        <td className="px-3 py-3 align-top">
                          <div className="font-medium tabular-nums text-[#181C20]">
                            {item.orderNumber ?? 'Tidak tersedia'}
                          </div>
                          <div className="text-xs text-[#4B5563]">{item.customerCompany}</div>
                        </td>
                        <td className="px-3 py-3 align-top">
                          <div className="font-medium text-[#181C20]">{item.productName ?? 'Tidak tersedia'}</div>
                          <div className="text-xs tabular-nums text-[#4B5563]">
                            {item.productSku}
                          </div>
                        </td>
                        <td className="px-3 py-3 align-top">
                          {item.componentName ? (
                            <>
                              <div className="font-medium text-[#181C20]">{item.componentName}</div>
                              <div className="text-xs tabular-nums text-[#4B5563]">
                                {[item.componentCode, item.affectedQuantity != null ? `Jumlah: ${item.affectedQuantity}` : null].filter(Boolean).join(' · ')}
                              </div>
                            </>
                          ) : (
                            <span className="text-xs italic text-[#4B5563]">
                              Komponen belum tercatat
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3 align-top whitespace-nowrap">
                          <CaseTypeTag caseType={item.caseType} />
                        </td>
                        <td className="px-3 py-3 align-top text-right text-xs tabular-nums text-[#4B5563] whitespace-nowrap">
                          {formatDateTime(item.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card Stack (R-03: no horizontal overflow) */}
              <div className="divide-y divide-border xl:hidden">
                {data.items.map((item) => (
                  <article key={item.id} className="p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Link
                        to={`/cases/${item.id}`}
                        className="work-touch inline-flex items-center text-sm font-bold text-accent underline"
                      >
                        {item.caseNumber}
                      </Link>
                      <CaseStatusBadge status={item.status} />
                    </div>
                    <div className="text-xs text-[#4B5563] space-y-1">
                      <div>
                        <span className="font-semibold text-[#181C20] tabular-nums">
                          {item.orderNumber ?? 'Pesanan tidak tersedia'}
                        </span>{' '}
                        {item.customerCompany && `(${item.customerCompany})`}
                      </div>
                      <div className="font-medium text-[#181C20]">{item.productName}</div>
                      <div>
                        Komponen:{' '}
                        {item.componentName
                          ? [item.componentCode, item.componentName].filter(Boolean).join(' · ')
                          : 'Belum tercatat'}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <CaseTypeTag caseType={item.caseType} />
                      <span className="text-xs tabular-nums text-[#4B5563]">
                        {formatDateTime(item.createdAt)}
                      </span>
                    </div>
                  </article>
                ))}
              </div>

              {/* Pagination Bar */}
              <div className="flex flex-col gap-3 border-t border-[#E2E0DA] bg-[#F7F6F3] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-xs text-[#4B5563] tabular-nums">
                  Menampilkan {data.items.length} dari {data.totalItems} case (Halaman {data.page}{' '}
                  dari {data.totalPages})
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor="queue-limit" className="text-xs text-[#4B5563]">
                    Per halaman:
                  </label>
                  <select
                    id="queue-limit"
                    value={limit}
                    onChange={(e) => {
                      setLimit(Number(e.target.value));
                      setPage(1);
                    }}
                    className="min-h-[38px] rounded border border-[#C9C5BC] bg-white px-2 py-1 text-xs tabular-nums text-[#181C20]"
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={data.page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      aria-label="Halaman sebelumnya"
                      className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded border border-[#C9C5BC] bg-white px-2 text-xs font-medium text-[#181C20] hover:bg-[#F1EFEA] disabled:opacity-45"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={!(data.hasNext ?? data.page < data.totalPages)}
                      onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                      aria-label="Halaman berikutnya"
                      className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded border border-[#C9C5BC] bg-white px-2 text-xs font-medium text-[#181C20] hover:bg-[#F1EFEA] disabled:opacity-45"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </AppShell>
  );
}
