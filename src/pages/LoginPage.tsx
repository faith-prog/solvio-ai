import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { safeReturnTo } from '../utils/returnTo';
import { DEMO_ACCOUNTS } from '../api/mockData';
import { getApiMode, setApiMode, type ApiMode } from '../api/client';
import { ErrorBanner } from '../components/ErrorBanner';
import { KitoMascot } from '../components/KitoMascot';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { user, login, sessionNotice, clearSessionNotice, checkingSession } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = safeReturnTo(searchParams.get('next'));

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [mode, setMode] = useState<ApiMode>(getApiMode);

  if (checkingSession) return <main className="p-6" role="status">Memverifikasi sesi dengan Core…</main>;

  if (user) {
    return <Navigate to={returnTo} replace />;
  }

  const handleQuickFill = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
    clearSessionNotice();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password, mode);
      navigate(returnTo, { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-dvh place-items-center bg-[#e9d6ba] p-3 sm:p-6" style={{ backgroundImage: "var(--wood-light)" }}>
      <main className="work-login grid w-full max-w-[1520px] overflow-hidden bg-surface md:min-h-[min(800px,calc(100dvh-3rem))]">
        <header className="work-plate flex flex-col justify-between gap-9 p-6 sm:p-9 lg:p-14">
          <Link to="/" className="text-xl font-bold tracking-[-.06em]">Solvio.AI <span className="block text-xs font-normal tracking-normal">Kembali ke WoodCraft</span></Link>
          <div>
            <h1 className="work-login-title work-entry max-w-[12ch]">Meja kerja purnajual furnitur</h1>
            <p className="work-rail-note mt-5 max-w-[39ch] text-sm leading-relaxed sm:text-base">
              Telusuri komponen yang hilang atau rusak, dari laporan pertama sampai kasus selesai.
            </p>
          </div>
          <figure className="flex items-end gap-4">
            <div className="work-specimen w-27 shrink-0 sm:w-52">
              <KitoMascot size={170} variant="investigator" />
            </div>
            <figcaption className="max-w-[15ch] pb-2 text-xs work-rail-note">
              <strong className="mb-1 block text-lg tracking-tight text-[#F5EAD2]">KITO</strong>
              Agen investigasi komponen
            </figcaption>
          </figure>
        </header>
        <div className="work-login-form my-auto min-w-0 p-6 sm:p-9 lg:px-14 lg:py-16">
          <h2 className="text-3xl font-bold tracking-[-.055em] lg:text-4xl">Masuk ke Solvio</h2>

        {sessionNotice && (
          <div
            role="status"
            className="mt-4 rounded border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900"
          >
            {sessionNotice}
          </div>
        )}

        {error != null && (
          <div className="mt-4">
            <ErrorBanner error={error} onDismiss={() => setError(null)} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <label className="block text-sm font-medium">
            Sumber data
            <select
              value={mode}
              disabled={submitting}
              onChange={(event) => {
                const next = event.target.value === 'live' ? 'live' : 'mock';
                setApiMode(next);
                setMode(next);
                setEmail('');
                setPassword('');
                setError(null);
                clearSessionNotice();
              }}
              className="mt-1.5 block min-h-[48px] w-full rounded-xl border border-border-strong bg-white/80 px-3.5 py-2.5 shadow-inner"
            >
              <option value="mock">Data demo</option>
              <option value="live">Live API (Core)</option>
            </select>
          </label>
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-[#181C20]">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@perusahaan.local"
              className="mt-1.5 block w-full min-h-[48px] rounded-xl border border-[#B89169] bg-white px-3.5 py-2.5 text-sm text-[#2E211A] placeholder:text-[#6B5848] shadow-inner focus:border-[#7D5232]"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-[#181C20]">
              Kata sandi
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              className="mt-1.5 block w-full min-h-[44px] rounded border border-[#B89169] bg-white px-3 py-2 text-sm text-[#2E211A] placeholder:text-[#6B5848] focus:border-[#7D5232]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="work-primary w-full text-sm disabled:opacity-60"
          >
            {submitting ? 'Memeriksa akun…' : 'Masuk'}
          </button>
        </form>

        {mode === 'mock' && <section
          aria-label="Pengisian cepat akun demo MVP"
          className="mt-9 border-t border-border pt-5"
        >
          <h3 className="text-sm font-semibold">Akun demo</h3>
          <p className="mt-1 text-xs text-[#4B5563]">
            Pilih peran untuk mengisi email dan kata sandi demo.
          </p>
          <div className="mt-3 grid gap-2.5">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.user.id}
                type="button"
                onClick={() => handleQuickFill(acc.user.email, acc.password)}
                className="flex min-h-[56px] w-full flex-wrap items-center justify-between gap-x-3 rounded-xl border border-border bg-white/70 px-4 py-2.5 text-left shadow-sm hover:border-border-strong hover:bg-surface-muted"
              >
                <span className="text-xs font-bold text-[#181C20]">
                  {acc.user.role === 'SUPERVISOR' ? 'Supervisor' : 'Customer Service'}
                </span>
                <span className="text-[11px] text-[#4B5563]">{acc.user.email}</span>
              </button>
            ))}
          </div>
        </section>}
        </div>
      </main>
    </div>
  );
}
