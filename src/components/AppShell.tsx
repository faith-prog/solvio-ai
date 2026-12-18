import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useMatch, useNavigate } from 'react-router-dom';
import { FolderKanban, LogOut, Menu, PlusCircle, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { getApiMode, setApiMode, type ApiMode } from '../api/client';
import { mockEngine, type MockSimulationFlags } from '../api/mockEngine';
import { useAuth } from '../context/AuthContext';
import type { ApiErrorCode } from '../types/domain';
import { KitoMascot } from './KitoMascot';

interface AppShellProps {
  children: ReactNode;
  onDataReset?: () => void;
}

export function AppShell({ children, onDataReset }: AppShellProps) {
  const { user, isSupervisor, logout } = useAuth();
  const navigate = useNavigate();
  const caseMatch = useMatch('/cases/:caseId');
  const queueMatch = useMatch('/cases');
  const queueCurrent = queueMatch ? 'page' : caseMatch && caseMatch.params.caseId !== 'new' ? 'location' : undefined;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [simPanelOpen, setSimPanelOpen] = useState(false);
  const apiMode = getApiMode();
  const [simFlags, setSimFlags] = useState<MockSimulationFlags>(() =>
    mockEngine.getSimulationFlags()
  );

  const mobileTriggerRef = useRef<HTMLButtonElement>(null);
  const simTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (simPanelOpen) {
          setSimPanelOpen(false);
          simTriggerRef.current?.focus();
        }
        if (mobileMenuOpen) {
          setMobileMenuOpen(false);
          mobileTriggerRef.current?.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [simPanelOpen, mobileMenuOpen]);

  const handleToggleApiMode = (mode: ApiMode) => {
    if (mode === apiMode) return;
    setApiMode(mode);
    logout('Mode data berubah. Masuk lagi untuk melanjutkan.');
    navigate('/login', { replace: true });
  };

  const updateSimFlag = (patch: Partial<MockSimulationFlags>) => {
    const next = mockEngine.setSimulationFlags(patch);
    setSimFlags(next);
  };

  const handleResetDemo = () => {
    mockEngine.resetDemoData();
    setSimFlags(mockEngine.getSimulationFlags());
    setSimPanelOpen(false);
    if (onDataReset) {
      onDataReset();
    } else {
      navigate('/cases');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass =
    'work-nav inline-flex min-h-[46px] items-center gap-2.5 px-3.5 text-sm font-semibold';

  return (
    <div className="work-shell bg-canvas text-ink">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-4 focus:z-50 focus:bg-surface focus:p-3">
        Langsung ke konten
      </a>
      <header className="work-rail sticky top-0 z-30 self-start">
        <div className="flex min-h-16 items-center justify-between gap-3 px-4 lg:h-full lg:flex-col lg:items-stretch lg:px-3.5 lg:pt-7 lg:pb-5">
          <div className="flex min-w-0 items-center gap-6 lg:flex-col lg:items-stretch lg:gap-13">
            <Link
              to="/cases"
              className="work-rail-action work-control flex min-h-[44px] items-center gap-2.5 rounded-sm py-1 pr-2 lg:px-2"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-[#c49a5c]/60 bg-[#fff3dc]/10 shadow-inner">
                <KitoMascot size={30} variant="badge" />
              </span>
              <div className="leading-tight">
                <span className="work-brand block text-xl">
                  Solvio.AI
                </span>
                <span className="work-rail-note hidden text-[11px] font-medium lg:block">
                  WoodCraft Care Portal
                </span>
              </div>
            </Link>

            <nav aria-label="Navigasi utama" className="hidden flex-col gap-1.5 lg:flex">
              <Link to="/" className="work-landing-link mb-2">Kembali ke WoodCraft</Link>
              <Link to="/cases" aria-current={queueCurrent} className={navLinkClass}>
                <FolderKanban className="h-[18px] w-[18px] shrink-0" strokeWidth={1.8} aria-hidden="true" />
                Antrean kasus
              </Link>
              <NavLink to="/cases/new" className={navLinkClass}>
                <PlusCircle className="h-[18px] w-[18px] shrink-0" strokeWidth={1.8} aria-hidden="true" />
                Buat kasus
              </NavLink>
            </nav>
          </div>

          <div className="flex items-center gap-2 lg:flex-col lg:items-stretch lg:gap-4">
            <div className="relative">
              <button
                ref={simTriggerRef}
                type="button"
                aria-label={apiMode === 'mock' ? 'Pengaturan data demo' : 'Pengaturan Live API'}
                aria-expanded={simPanelOpen}
                onClick={() => {
                  setMobileMenuOpen(false);
                  setSimPanelOpen((prev) => !prev);
                }}
                className="work-rail-action work-touch inline-flex min-h-[44px] items-center justify-center gap-2 rounded-sm border border-[#7d5232] px-2.5 py-1.5 text-xs font-semibold lg:w-full lg:justify-start"
              >
                <SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                <span className="hidden sm:inline">
                  {apiMode === 'mock' ? 'Data demo' : 'Live API'}
                </span>
              </button>

              {simPanelOpen && (
                <div
                  role="region"
                  aria-label="Pengaturan API dan Simulasi MVP"
                  className="work-disclosure fixed inset-x-4 top-18 z-40 max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-md border border-border-strong bg-surface p-4 text-ink shadow-lg sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-80 lg:top-auto lg:right-auto lg:bottom-0 lg:left-full lg:ml-3"
                >
                  <div className="flex items-center justify-between border-b border-border pb-2.5">
                    <h2 className="text-sm font-bold text-ink">
                      API dan simulasi
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setSimPanelOpen(false);
                        simTriggerRef.current?.focus();
                      }}
                      aria-label="Tutup panel simulasi"
                      className="work-touch inline-flex h-8 w-8 items-center justify-center rounded text-ink-muted hover:bg-surface-muted"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-3 space-y-3 text-xs">
                    <div>
                      <span className="block font-semibold text-ink mb-1.5">
                        Sumber koneksi
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleApiMode('mock')}
                          className={`min-h-[36px] rounded border px-2 py-1 font-medium ${
                            apiMode === 'mock'
                              ? 'border-[#7D5232] bg-[#7D5232] text-white'
                              : 'border-border bg-surface-muted text-ink'
                          }`}
                        >
                          Demo lokal
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleApiMode('live')}
                          className={`min-h-[36px] rounded border px-2 py-1 font-medium ${
                            apiMode === 'live'
                              ? 'border-[#7D5232] bg-[#7D5232] text-white'
                              : 'border-border bg-surface-muted text-ink'
                          }`}
                        >
                          Core API
                        </button>
                      </div>
                    </div>

                    {apiMode === 'mock' && (
                      <>
                        <div className="border-t border-border pt-3">
                          <label className="flex items-start gap-2">
                            <input
                              type="checkbox"
                              checked={simFlags.forceNextApproveStale}
                              onChange={(e) =>
                                updateSimFlag({ forceNextApproveStale: e.target.checked })
                              }
                              className="mt-0.5 h-4 w-4 accent-approve"
                            />
                            <span>
                              <strong className="block text-ink">
                                Simulasi 409 PROPOSAL_STALE
                              </strong>
                              <span className="text-ink-muted">
                                Approve berikutnya mengembalikan 409 dan case kembali OPEN.
                              </span>
                            </span>
                          </label>
                        </div>

                        <div>
                          <label
                            htmlFor="sim-outcome-select"
                            className="block font-semibold text-ink mb-1"
                          >
                            Hasil Investigasi KITO Berikutnya
                          </label>
                          <select
                            id="sim-outcome-select"
                            value={simFlags.forceNextOutcome}
                            onChange={(e) =>
                              updateSimFlag({
                                forceNextOutcome: e.target.value as MockSimulationFlags['forceNextOutcome'],
                              })
                            }
                            className="w-full min-h-[36px] rounded border border-border-strong bg-surface px-2 py-1 text-xs text-ink"
                          >
                            <option value="AUTO">Otomatis sesuai BOM, bukti &amp; stok</option>
                            <option value="EVIDENCE_REQUEST">Paksa NEEDS_INPUT (Minta Evidence)</option>
                            <option value="MANUAL_REVIEW">Paksa NEEDS_MANUAL_REVIEW</option>
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor="sim-error-select"
                            className="block font-semibold text-ink mb-1"
                          >
                            Simulasi Error Run Berikutnya
                          </label>
                          <select
                            id="sim-error-select"
                            value={simFlags.forceNextRunError ?? ''}
                            onChange={(e) =>
                              updateSimFlag({
                                forceNextRunError: (e.target.value || null) as ApiErrorCode | null,
                              })
                            }
                            className="w-full min-h-[36px] rounded border border-border-strong bg-surface px-2 py-1 text-xs text-ink"
                          >
                            <option value="">Normal (Tanpa error simulasi)</option>
                            <option value="RATE_LIMITED">429 RATE_LIMITED</option>
                            <option value="AGENT_DISPATCH_FAILED">502 AGENT_DISPATCH_FAILED</option>
                          </select>
                        </div>

                        <div className="border-t border-border pt-3">
                          <button
                            type="button"
                            onClick={handleResetDemo}
                            className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded border border-border-strong bg-surface-muted px-3 py-1.5 font-semibold text-ink hover:bg-surface-muted"
                          >
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                            Kembalikan data demo
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            {user && (
              <div className="hidden flex-col gap-1 rounded-2xl border border-[#c49a5c]/35 bg-[#fff3dc]/8 p-2.5 lg:flex">
                <div className="flex items-center gap-2.5 px-1 leading-snug">
                  <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-[#f3e2c6] text-xs font-bold text-[#4a2b17]">
                    {user.fullName.split(' ').map((part) => part[0]).slice(0, 2).join('')}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold">{user.fullName}</div>
                    <div className="work-rail-note mt-0.5 text-[11px]">{isSupervisor ? 'Supervisor' : 'Customer Service'}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Keluar dari akun"
                  className="work-rail-action inline-flex min-h-[44px] items-center gap-2 rounded-sm px-2 text-xs font-semibold"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Keluar</span>
                </button>
              </div>
            )}

            <button
              ref={mobileTriggerRef}
              type="button"
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
                onClick={() => {
                  setSimPanelOpen(false);
                  setMobileMenuOpen((prev) => !prev);
                }}
              className="work-rail-action inline-flex min-h-[44px] items-center gap-1.5 rounded-sm border border-[#7d5232] px-3 py-2 text-xs font-semibold lg:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Menu</span>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="work-disclosure border-t border-border bg-surface px-4 py-3 text-ink lg:hidden">
            <nav aria-label="Navigasi mobile" className="flex flex-col gap-2">
              <Link to="/" onClick={() => setMobileMenuOpen(false)} className={navLinkClass}>Kembali ke WoodCraft</Link>
              <Link
                to="/cases"
                aria-current={queueCurrent}
                onClick={() => setMobileMenuOpen(false)}
                className={navLinkClass}
              >
                Antrean
              </Link>
              <NavLink
                to="/cases/new"
                onClick={() => setMobileMenuOpen(false)}
                className={navLinkClass}
              >
                Buat kasus
              </NavLink>
              {user && (
                <div className="mt-1 flex items-center justify-between border-t border-border pt-3">
                  <div>
                    <div className="text-sm font-semibold text-ink">{user.fullName}</div>
                    <div className="text-xs text-ink-muted">
                      {user.email} ({isSupervisor ? 'SUPERVISOR' : 'CS'})
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-border-strong px-3 text-xs font-semibold text-ink"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Keluar
                  </button>
                </div>
              )}
            </nav>
          </div>
        )}
      </header>

      <main id="main-content" tabIndex={-1} className="mx-auto w-full min-w-0 max-w-[1560px] px-4 py-5 sm:px-7 lg:px-9 lg:py-8 2xl:px-12">
        {children}
      </main>
    </div>
  );
}
