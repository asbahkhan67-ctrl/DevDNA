import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppShell } from '@/components/layout/AppShell';
import { useAuthStore } from '@/store/authStore';
import { LandingPage } from '@/pages/LandingPage';
import { SequencingPage } from '@/pages/SequencingPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { BattlePage } from '@/pages/BattlePage';
import { CardStudioPage } from '@/pages/CardStudioPage';
import { LeaderboardPage } from '@/pages/LeaderboardPage';
import { MethodologyPage } from '@/pages/MethodologyPage';
import { Phase1LabPage } from '@/pages/Phase1LabPage';
import { AuthPage } from '@/pages/AuthPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 1,
    },
  },
});

export function App() {
  useEffect(() => {
    void useAuthStore.getState().hydrate();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppShell>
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
            <Route path="/lab" element={<Phase1LabPage />} />
            <Route path="/signup" element={<AuthPage initialMode="signup" />} />
            <Route path="/login" element={<AuthPage initialMode="login" />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
