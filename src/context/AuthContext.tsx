import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getApiMode, setApiMode, solvioApi, type ApiMode } from '../api/client';
import { SolvioApiError } from '../api/errors';
import type { AuthSession, AuthUser } from '../types/domain';

const SESSION_KEY = 'solvio_auth_session_v2';
const LEGACY_SESSION_KEY = 'solvio_auth_session_v1';
type StoredSession = { mode: ApiMode; session: AuthSession };

interface AuthContextValue {
  session: AuthSession | null;
  user: AuthUser | null;
  isSupervisor: boolean;
  checkingSession: boolean;
  sessionNotice: string | null;
  clearSessionNotice: () => void;
  login: (email: string, password: string, mode: ApiMode) => Promise<AuthSession>;
  logout: (notice?: string) => void;
  handleAuthError: (err: unknown) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function loadStoredSession(): StoredSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    const mode = getApiMode();
    const legacy = sessionStorage.getItem(LEGACY_SESSION_KEY);
    const stored = raw ? JSON.parse(raw) as StoredSession | null
      : legacy && mode === 'mock' ? { mode, session: JSON.parse(legacy) as AuthSession } : null;
    const session = stored?.session;
    if (stored?.mode !== mode || typeof session?.accessToken !== 'string' || !session.user ||
      !(Date.parse(session.expiresAt) > Date.now()) ||
      ((mode === 'mock') !== session.accessToken.startsWith('mock_tok_'))) {
      sessionStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(LEGACY_SESSION_KEY);
      return null;
    }
    return stored;
  } catch {
    sessionStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(LEGACY_SESSION_KEY);
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [stored] = useState(loadStoredSession);
  const [session, setSession] = useState<AuthSession | null>(stored?.mode === 'mock' ? stored.session : null);
  const [checkingSession, setCheckingSession] = useState(stored?.mode === 'live');
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  const login = useCallback(async (email: string, password: string, mode: ApiMode) => {
    const next = await solvioApi.login(email, password, mode);
    setApiMode(mode);
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ mode, session: next } satisfies StoredSession));
    sessionStorage.removeItem(LEGACY_SESSION_KEY);
    setSession(next);
    setSessionNotice(null);
    return next;
  }, []);

  const logout = useCallback((notice?: string) => {
    sessionStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(LEGACY_SESSION_KEY);
    setSession(null);
    if (notice) {
      setSessionNotice(notice);
    }
  }, []);

  const clearSessionNotice = useCallback(() => {
    setSessionNotice(null);
  }, []);

  const handleAuthError = useCallback(
    (err: unknown): boolean => {
      if (
        err instanceof SolvioApiError &&
        (err.status === 401 || err.code === 'UNAUTHENTICATED' || err.code === 'TOKEN_EXPIRED')
      ) {
        logout(
          err.code === 'TOKEN_EXPIRED'
            ? 'Sesi Anda telah kedaluwarsa (TOKEN_EXPIRED). Silakan masuk kembali.'
            : 'Sesi tidak valid atau telah berakhir (UNAUTHENTICATED). Silakan masuk kembali.'
        );
        return true;
      }
      return false;
    },
    [logout]
  );

  useEffect(() => {
    if (stored?.mode !== 'live') return;
    const controller = new AbortController();
    void solvioApi.getMe(stored.session, controller.signal)
      .then((user) => {
        if (controller.signal.aborted) return;
        if (!(Date.parse(stored.session.expiresAt) > Date.now())) {
          logout('Sesi Anda telah kedaluwarsa. Silakan masuk kembali.');
          return;
        }
        const verified = { ...stored.session, user };
        sessionStorage.setItem(SESSION_KEY, JSON.stringify({ mode: 'live', session: verified } satisfies StoredSession));
        setSession(verified);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted && !handleAuthError(error)) {
          setSessionNotice('Sesi tidak dapat diverifikasi ke Core. Periksa koneksi lalu coba masuk lagi.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setCheckingSession(false);
      });
    return () => controller.abort();
  }, [stored, handleAuthError, logout]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      isSupervisor: session?.user.role === 'SUPERVISOR',
      checkingSession,
      sessionNotice,
      clearSessionNotice,
      login,
      logout,
      handleAuthError,
    }),
    [session, checkingSession, sessionNotice, clearSessionNotice, login, logout, handleAuthError]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider');
  }
  return ctx;
}
