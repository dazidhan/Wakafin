import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { Navbar } from './components/layout/Navbar.jsx';
import { Footer } from './components/layout/Footer.jsx';
import { ProtectedRoute } from './components/layout/ProtectedRoute.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { CampaignDetailPage } from './pages/CampaignDetailPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { WakifDashboardPage } from './pages/WakifDashboardPage.jsx';
import { VerifyCertificatePage } from './pages/VerifyCertificatePage.jsx';

// Lazy-load heavy chunks (Recharts in Nazhir Dashboard & QR Certificate print view)
// so public pages and /verify/:code stay lightweight (< 2s render target).
const NazhirDashboardPage = lazy(() =>
  import('./pages/NazhirDashboardPage.jsx').then((m) => ({ default: m.NazhirDashboardPage }))
);
const CertificatePage = lazy(() =>
  import('./pages/CertificatePage.jsx').then((m) => ({ default: m.CertificatePage }))
);

function RouteFallback() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-12">
      <div className="h-8 w-48 animate-pulse rounded bg-surface-muted" />
      <div className="mt-4 h-64 w-full animate-pulse rounded-lg bg-surface-muted" />
    </main>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="flex min-h-[100dvh] flex-col bg-surface text-ink">
          <Navbar />
          <div className="flex-1">
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/campaigns/:slug" element={<CampaignDetailPage />} />
                <Route path="/verify/:code" element={<VerifyCertificatePage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route
                  path="/certificates/:code"
                  element={
                    <ProtectedRoute allowedRoles={['WAKIF', 'NAZHIR']}>
                      <CertificatePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['WAKIF', 'NAZHIR']}>
                      <WakifDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/nazhir"
                  element={
                    <ProtectedRoute allowedRoles={['NAZHIR']}>
                      <NazhirDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </div>
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
