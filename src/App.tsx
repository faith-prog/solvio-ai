import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { LandingPage } from './pages/LandingPage';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CaseQueuePage } from './pages/CaseQueuePage';
import { CaseWorkspacePage } from './pages/CaseWorkspacePage';
import { CreateCasePage } from './pages/CreateCasePage';
import { LoginPage } from './pages/LoginPage';
import { LiveCasePage } from './pages/LiveCasePage';
import { getApiMode } from './api/client';

function RequireAuth({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { user, checkingSession } = useAuth();
  if (checkingSession) return <main className="p-6" role="status">Memverifikasi sesi dengan Core…</main>;
  if (!user) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  }
  return <>{children}</>;
}

function CaseRoute() {
  return getApiMode() === 'live' ? <LiveCasePage /> : <CaseWorkspacePage />;
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/cases"
            element={
              <RequireAuth>
                <CaseQueuePage />
              </RequireAuth>
            }
          />
          <Route
            path="/cases/new"
            element={
              <RequireAuth>
                <CreateCasePage />
              </RequireAuth>
            }
          />
          <Route
            path="/cases/:caseId"
            element={
              <RequireAuth>
                <CaseRoute />
              </RequireAuth>
            }
          />
          <Route path="*" element={<Navigate to="/cases" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
