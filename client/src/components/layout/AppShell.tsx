import { useMemo, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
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
 * Global DevDNA Application Shell wiring our banked 21st.dev FloatingNavbarSlot,
 * accessible keyboard skip-to-content navigation, live Auth session status,
 * and a clean academic & route footer on standard pages.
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

  const hideFooter =
    location.pathname === '/signup' ||
    location.pathname === '/login' ||
    location.pathname.startsWith('/sequencing/');

  return (
    <div className="flex min-h-screen flex-col bg-[#070D1A] text-[#F3F6FC]">
      {/* Accessible keyboard skip link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-xl focus:border focus:border-sky-400 focus:bg-[#040A18] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-sky-200 focus:outline-none"
      >
        Skip to main content
      </a>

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
                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    className="hidden rounded-full border border-amber-400/40 bg-amber-400/15 px-2.5 py-1 font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-amber-200 transition-colors hover:bg-amber-400/25 sm:inline-flex"
                  >
                    Admin
                  </Link>
                )}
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

      <div id="main-content" className="flex-1">
        {children}
      </div>

      {!hideFooter && (
        <footer className="border-t border-sky-200/[0.12] bg-[#060B16]/95 py-9 text-xs text-slate-300">
          <div className="mx-auto flex max-w-[1380px] flex-col gap-5 px-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
            <div className="flex max-w-md flex-col gap-1.5">
              <div className="flex items-center gap-2 font-display text-sm font-bold text-white">
                <Dna className="h-4 w-4 text-sky-400" aria-hidden="true" />
                <span>DevDNA</span>
                <span className="font-mono-tabular text-[10px] font-medium text-sky-300/90">
                  · Visual GitHub Profile Explorer
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-400">
                Turn any public GitHub profile into an easy-to-read 3D code genome, plain-English
                skill summary, and shareable developer card.
              </p>
            </div>

            <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link to="/" className="transition-colors hover:text-sky-300">
                Home
              </Link>
              <Link to={dashboardHref} className="transition-colors hover:text-sky-300">
                Dashboard
              </Link>
              <Link to="/battle" className="transition-colors hover:text-sky-300">
                DNA Battle
              </Link>
              <Link to="/leaderboard" className="transition-colors hover:text-sky-300">
                Leaderboard
              </Link>
              <Link to={cardHref} className="transition-colors hover:text-sky-300">
                Card Studio
              </Link>
              <Link to="/methodology" className="transition-colors hover:text-sky-300">
                Methodology
              </Link>
              <Link to="/lab" className="transition-colors hover:text-sky-300">
                3D Lab
              </Link>
              <Link to="/admin" className="transition-colors hover:text-amber-300">
                Admin
              </Link>
            </nav>
          </div>
        </footer>
      )}
    </div>
  );
}

export default AppShell;
