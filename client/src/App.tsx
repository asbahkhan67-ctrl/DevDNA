import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppShell } from '@/components/layout/AppShell';
import { LandingPage } from '@/pages/LandingPage';
import { SequencingPage } from '@/pages/SequencingPage';
import { DashboardPage } from '@/pages/DashboardPage';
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
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppShell>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/sequencing/:username" element={<SequencingPage />} />
            <Route path="/u/:username" element={<DashboardPage />} />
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
