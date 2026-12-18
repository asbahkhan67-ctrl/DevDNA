import { useMemo, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Dna, LogOut, ShieldCheck } from 'lucide-react';
import {
  FloatingNavbarSlot,
  type FloatingNavItem,
} from '@/components/slots/21st/FloatingNavbarSlot';
import { useAuthStore } from '@/store/authStore';

export interface AppShellProps {
  children: ReactNode;
  hideNavbar?: boolean;
}

/**
 * Global DevDNA Application Shell wiring our banked 21st.dev FloatingNavbarSlot
 * with React Router navigation and live Auth session status.
 */
export function AppShell({ children, hideNavbar = false }: AppShellProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const defaultHandle = user?.githubUsername ?? 'asbahkhan67-ctrl';
  const dashboardHref = `/u/${encodeURIComponent(defaultHandle)}`;
  const cardHref = `/u/${encodeURIComponent(defaultHandle)}/card`;

  const navItems = useMemo<FloatingNavItem[]>(
    () => [
      { label: 'Home', href: '/' },
      { label: 'Dashboard', href: dashboardHref },
      { label: 'Battle', href: '/battle' },
      { label: 'Leaderboard', href: '/leaderboard' },
      { label: 'Card', href: cardHref },
      { label: 'Methodology', href: '/methodology' },
    ],
    [dashboardHref, cardHref],
  );

  const activeHref =
    location.pathname.startsWith('/u/') && location.pathname.endsWith('/card')
      ? cardHref
      : location.pathname.startsWith('/u/')
        ? dashboardHref
        : location.pathname.startsWith('/battle')
          ? '/battle'
          : location.pathname.startsWith('/leaderboard')
            ? '/leaderboard'
            : location.pathname === '/methodology'
              ? '/methodology'
              : location.pathname;

  return (
    <div className="min-h-screen bg-[#030712] text-[#F3F6FC]">
      {!hideNavbar && (
        <FloatingNavbarSlot
          brandName="DevDNA"
          brandHref="/"
          brandIcon={<Dna className="h-4 w-4 stroke-[2.4]" aria-hidden="true" />}
          navItems={navItems}
          activeHref={activeHref}
          onNavigate={(href) => navigate(href)}
          ctaLabel={user ? undefined : 'Get Started'}
          onCtaClick={user ? undefined : () => navigate('/signup')}
          trailingSlot={
            user ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate(dashboardHref)}
                  title={`${user.fullName} · ${user.universityName}`}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-sky-400/25 bg-sky-500/10 px-3 py-1.5 text-xs font-medium text-sky-100 transition-colors hover:border-sky-400/50 hover:bg-sky-500/15"
                >
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-blue-600 text-[10px] font-bold text-[#030712]">
                    {user.fullName.charAt(0).toUpperCase()}
                  </span>
                  <span className="max-w-[115px] truncate font-mono-tabular">
                    @{user.githubUsername}
                  </span>
                  {user.githubVerified && (
                    <ShieldCheck className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void logout()}
                  aria-label="Sign out"
                  title="Sign out"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-slate-300 transition-colors hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-200"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : null
          }
        />
      )}
      {children}
    </div>
  );
}

export default AppShell;
