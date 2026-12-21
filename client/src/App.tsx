import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary';
import { LandingPage } from '@/pages/LandingPage';
import { useAuthStore } from '@/store/authStore';

// Route-level code splitting so initial `/` load stays fast and lean
const SequencingPage = lazy(() => import('@/pages/SequencingPage'));
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const BattlePage = lazy(() => import('@/pages/BattlePage'));
const CardStudioPage = lazy(() => import('@/pages/CardStudioPage'));
const LeaderboardPage = lazy(() => import('@/pages/LeaderboardPage'));
const MethodologyPage = lazy(() => import('@/pages/MethodologyPage'));
const AdminPage = lazy(() => import('@/pages/AdminPage'));
const Phase1LabPage = lazy(() =>
  import('@/pages/Phase1LabPage').then((m) => ({ default: m.Phase1LabPage })),
);
const AuthPage = lazy(() => import('@/pages/AuthPage'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 1,
    },
  },
});

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

function RouteFallback() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#030712] pt-20 text-slate-300">
      <div className="flex items-center gap-3 rounded-2xl border border-sky-300/15 bg-[#070E1E] px-5 py-3.5 text-xs font-mono-tabular">
        <Loader2 className="h-4 w-4 animate-spin text-sky-400" aria-hidden="true" />
        <span>Loading genome module...</span>
      </div>
    </main>
  );
}

export function App() {
  useEffect(() => {
    void useAuthStore.getState().hydrate();
  }, []);

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <ScrollToTop />
          <AppShell>
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/sequencing/:username" element={<SequencingPage />} />
                <Route path="/u/:username" element={<DashboardPage />} />
                <Route path="/u/:username/card" element={<CardStudioPage />} />
                <Route path="/battle" element={<BattlePage />} />
                <Route path="/battle/:a/:b" element={<BattlePage />} />
                <Route path="/leaderboard" element={<LeaderboardPage />} />
                <Route path="/leaderboard/:uniSlug" element={<LeaderboardPage />} />
                <Route path="/methodology" element={<MethodologyPage />} />
                <Route path="/admin" element={<AdminPage />} />
                <Route path="/lab" element={<Phase1LabPage />} />
                <Route path="/signup" element={<AuthPage initialMode="signup" />} />
                <Route path="/login" element={<AuthPage initialMode="login" />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </AppShell>
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
