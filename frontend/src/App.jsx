import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { Navbar } from './components/layout/Navbar.jsx';
import { Footer } from './components/layout/Footer.jsx';
import { ProtectedRoute } from './components/layout/ProtectedRoute.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { VerifySearchPage } from './pages/VerifySearchPage.jsx';
import { VerifyCertificatePage } from './pages/VerifyCertificatePage.jsx';

// Lazy-load heavy/secondary chunks so initial landing and /verify/:code stay lightweight (< 2s render target).
const CampaignDetailPage = lazy(() =>
  import('./pages/CampaignDetailPage.jsx').then((m) => ({ default: m.CampaignDetailPage }))
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage.jsx').then((m) => ({ default: m.AboutPage }))
);
const ProjectMapPage = lazy(() =>
  import('./pages/ProjectMapPage.jsx').then((m) => ({ default: m.ProjectMapPage }))
);
const WakifDashboardPage = lazy(() =>
  import('./pages/WakifDashboardPage.jsx').then((m) => ({ default: m.WakifDashboardPage }))
);
const NazhirDashboardPage = lazy(() =>
  import('./pages/NazhirDashboardPage.jsx').then((m) => ({ default: m.NazhirDashboardPage }))
);
const SuperAdminDashboardPage = lazy(() =>
  import('./pages/SuperAdminDashboardPage.jsx').then((m) => ({
    default: m.SuperAdminDashboardPage,
  }))
);
const CertificatePage = lazy(() =>
  import('./pages/CertificatePage.jsx').then((m) => ({ default: m.CertificatePage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage.jsx').then((m) => ({ default: m.NotFoundPage }))
);
const NazhirApplicationPage = lazy(() =>
  import('./pages/NazhirApplicationPage.jsx').then((m) => ({
    default: m.NazhirApplicationPage,
  }))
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
                <Route path="/peta-program" element={<ProjectMapPage />} />
                <Route path="/tentang-kami" element={<AboutPage />} />
                <Route path="/verify" element={<VerifySearchPage />} />
                <Route path="/verify/:code" element={<VerifyCertificatePage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route
                  path="/certificates/:code"
                  element={
                    <ProtectedRoute allowedRoles={['WAKIF', 'NAZHIR', 'SUPER_ADMIN']}>
                      <CertificatePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['WAKIF', 'NAZHIR', 'SUPER_ADMIN']}>
                      <WakifDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/ajukan-nazhir"
                  element={
                    <ProtectedRoute allowedRoles={['WAKIF', 'NAZHIR', 'SUPER_ADMIN']}>
                      <NazhirApplicationPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/nazhir"
                  element={
                    <ProtectedRoute allowedRoles={['NAZHIR', 'SUPER_ADMIN']}>
                      <NazhirDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                      <SuperAdminDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<NotFoundPage />} />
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
