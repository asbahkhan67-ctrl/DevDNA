import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Award,
  Building2,
  Globe2,
  GraduationCap,
  Search,
  Sparkles,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import {
  LeaderboardPodiumSlot,
  type LeaderboardPodiumEntry,
} from '@/components/slots/21st/LeaderboardPodiumSlot';
import {
  LeaderboardSlot,
  type LeaderboardEntry,
} from '@/components/slots/21st/LeaderboardSlot';
import { LanguageIcon } from '@/components/icons/LanguageIcon';
import { BorderBeam } from '@/components/ui/border-beam';
import { NumberTicker } from '@/components/ui/number-ticker';
import { UNIVERSITIES } from '@/services/devdnaClient';
import {
  getCampusLeaderboard,
  type CampusLeaderboardRow,
} from '@/services/previewCampus';
import { useAuthStore } from '@/store/authStore';
import { cn } from '@/lib/utils';

const VALID_SCOPES = new Set<string>([
  'university-of-mianwali',
  'pakistan',
  'global',
  ...UNIVERSITIES.map((u) => u.slug),
]);

const PRIMARY_TABS: Array<{ id: string; label: string; icon: typeof GraduationCap }> = [
  { id: 'university-of-mianwali', label: 'University of Mianwali', icon: GraduationCap },
  { id: 'pakistan', label: 'Pakistan Universities', icon: Building2 },
  { id: 'global', label: 'Global All-Stars', icon: Globe2 },
];

export function LeaderboardPage() {
  const { uniSlug } = useParams<{ uniSlug?: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  const normalizedSlug = (uniSlug ?? 'university-of-mianwali').trim().toLowerCase();
  const isKnownScope = VALID_SCOPES.has(normalizedSlug);
  const activeScope = isKnownScope ? normalizedSlug : 'university-of-mianwali';

  const [searchQuery, setSearchQuery] = useState('');

  const leaderboard = useMemo(
    () => getCampusLeaderboard(activeScope, user, searchQuery),
    [activeScope, user, searchQuery],
  );

  const topTwoHandles = useMemo(() => {
    const first = leaderboard.podium[0]?.userId ?? 'asbahkhan67-ctrl';
    const second = leaderboard.podium[1]?.userId ?? 'ayesha-umw';
    return { first, second };
  }, [leaderboard.podium]);

  const handleSelectScope = (nextScope: string) => {
    setSearchQuery('');
    if (nextScope === 'university-of-mianwali') {
      navigate('/leaderboard');
    } else {
      navigate(`/leaderboard/${encodeURIComponent(nextScope)}`);
    }
  };

  const handlePodiumSelect = (entry: LeaderboardPodiumEntry) => {
    navigate(`/u/${encodeURIComponent(entry.userId)}`);
  };

  const handleTableSelect = (entry: LeaderboardEntry) => {
    const row = entry as CampusLeaderboardRow;
    const handle = row.username || entry.handle.replace(/^@+/, '');
    navigate(`/u/${encodeURIComponent(handle)}`);
  };

  const highlightId = user ? user.githubUsername.toLowerCase() : 'asbahkhan67-ctrl';

  return (
    <main className="min-h-screen bg-[#070D1A] pt-24 pb-24 text-[#F8FAFC]">
      <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
        {/* Hero Header */}
        <section className="relative overflow-hidden rounded-3xl border border-sky-200/18 bg-[#0E172A]/95 p-6 shadow-[0_18px_46px_rgba(2,6,23,0.5)] sm:p-8">
          <BorderBeam size={130} duration={10} colorFrom="#F59E0B" colorTo="#38BDF8" />

          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-400/10 px-3 py-1 font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-200">
                <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                Campus &amp; Global Rankings
              </div>
              <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {leaderboard.stats.scopeLabel}
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-300">
                Every developer score is calculated live by DevDNA’s deterministic 6-gene engine.
                Click any podium medal or table row to inspect their full 3D DNA strand.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Link
                to={`/battle/${encodeURIComponent(topTwoHandles.first)}/${encodeURIComponent(topTwoHandles.second)}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/15 px-4 py-2.5 text-xs font-semibold text-sky-100 transition-colors hover:bg-sky-500/25"
              >
                <Swords className="h-3.5 w-3.5" aria-hidden="true" />
                Battle #1 vs #2
              </Link>
              <Link
                to="/signup"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-2.5 font-display text-xs font-bold text-[#030712] shadow-[0_0_22px_rgba(245,158,11,0.3)] transition-transform hover:scale-[1.02]"
              >
                <Award className="h-3.5 w-3.5" aria-hidden="true" />
                Claim Your Campus Rank
              </Link>
            </div>
          </div>

          {/* Primary Scope Tabs + Campus Selector */}
          <div className="mt-6 flex flex-col gap-3 border-t border-white/[0.08] pt-5 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              {PRIMARY_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeScope === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleSelectScope(tab.id)}
                    className={cn(
                      'inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-all',
                      active
                        ? 'border-sky-400/55 bg-sky-500/15 text-white shadow-[0_0_20px_rgba(56,189,248,0.18)]'
                        : 'border-white/10 bg-[#040915] text-slate-300 hover:border-sky-400/35 hover:text-white',
                    )}
                  >
                    <Icon
                      className={cn(
                        'h-3.5 w-3.5',
                        active ? 'text-amber-300' : 'text-slate-400',
                      )}
                      aria-hidden="true"
                    />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="sr-only" htmlFor="campus-select">
                Filter by university
              </label>
              <select
                id="campus-select"
                value={
                  activeScope === 'pakistan' || activeScope === 'global'
                    ? ''
                    : activeScope
                }
                onChange={(e) => {
                  if (e.target.value) handleSelectScope(e.target.value);
                }}
                className="h-10 cursor-pointer rounded-xl border border-white/12 bg-[#040915] px-3.5 py-2 text-xs leading-tight text-slate-200 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
              >
                <option value="">Switch Specific Campus...</option>
                {UNIVERSITIES.map((u) => (
                  <option key={u.slug} value={u.slug} className="bg-[#040915]">
                    {u.name} ({u.city})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {!isKnownScope && (
            <div
              role="alert"
              className="mt-4 flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Unknown campus filter. Showing featured{' '}
                <strong>University of Mianwali</strong> leaderboard instead.
              </span>
            </div>
          )}
        </section>

        {/* Campus Telemetry Strip */}
        <section
          aria-label="Campus Aggregate Statistics"
          className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4"
        >
          <div className="glass-panel rounded-2xl p-4 sm:p-5">
            <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[10px] uppercase tracking-wider text-slate-400">
              <Users className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              Sequenced Genomes
            </span>
            <div className="mt-2 font-mono-tabular text-2xl font-bold text-white sm:text-3xl">
              <NumberTicker
                key={`count-${activeScope}-${leaderboard.stats.activeGenomes}`}
                value={leaderboard.stats.activeGenomes}
              />
            </div>
            <span className="text-[11px] text-slate-400">Verified public builders</span>
          </div>

          <div className="glass-panel rounded-2xl p-4 sm:p-5">
            <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[10px] uppercase tracking-wider text-slate-400">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              Mean DevScore
            </span>
            <div className="mt-2 flex items-baseline gap-1 font-mono-tabular text-2xl font-bold text-sky-200 sm:text-3xl">
              <NumberTicker
                key={`mean-${activeScope}-${leaderboard.stats.meanScore}`}
                value={leaderboard.stats.meanScore}
              />
              <span className="text-xs font-normal text-slate-500">/1000</span>
            </div>
            <span className="text-[11px] text-slate-400">Campus benchmark average</span>
          </div>

          <div className="glass-panel rounded-2xl p-4 sm:p-5">
            <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[10px] uppercase tracking-wider text-slate-400">
              <Trophy className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              Peak Score
            </span>
            <div className="mt-2 flex items-baseline gap-1 font-mono-tabular text-2xl font-bold text-amber-300 sm:text-3xl">
              <NumberTicker
                key={`peak-${activeScope}-${leaderboard.stats.topScore}`}
                value={leaderboard.stats.topScore}
              />
              <span className="text-xs font-normal text-slate-500">pts</span>
            </div>
            <span className="text-[11px] text-slate-400">
              Held by {leaderboard.podium[0]?.handle ?? '@asbahkhan67-ctrl'}
            </span>
          </div>

          <div className="glass-panel rounded-2xl p-4 sm:p-5">
            <span className="block font-mono-tabular text-[10px] uppercase tracking-wider text-slate-400">
              Dominant Language
            </span>
            <div className="mt-2 flex items-center gap-2.5">
              <LanguageIcon language={leaderboard.stats.topLanguage} size={28} />
              <span className="truncate font-display text-xl font-bold text-white sm:text-2xl">
                {leaderboard.stats.topLanguage}
              </span>
            </div>
            <span className="mt-0.5 block text-[11px] text-slate-400">
              Most frequent primary stack
            </span>
          </div>
        </section>

        {/* Top-3 Sculpted Podium Stage (Banked 21st.dev Slot #14) */}
        {leaderboard.podium.length > 0 && (
          <section
            aria-label="Top Three Ranked Developers Podium"
            className="mt-8 overflow-hidden rounded-3xl border border-amber-400/15 bg-[radial-gradient(ellipse_75%_75%_at_50%_18%,rgba(245,158,11,0.13),#050A18_68%)] px-4 pt-8 pb-0 sm:px-8"
          >
            <div className="mb-6 text-center">
              <span className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-300">
                Podium Honors · {leaderboard.stats.scopeLabel}
              </span>
              <p className="mt-1 text-xs text-slate-400">
                Click any top-3 developer pedestal to inspect their live 3D DNA.
              </p>
            </div>

            <LeaderboardPodiumSlot
              rankings={leaderboard.podium}
              size="lg"
              valueSuffix=" pts"
              onSelectRanking={handlePodiumSelect}
            />
          </section>
        )}

        {/* Full Sortable Ranking Table (Banked 21st.dev Slot #9) */}
        <section aria-label="Full Leaderboard Rankings Table" className="mt-8">
          <LeaderboardSlot
            entries={leaderboard.rows}
            title={`${leaderboard.stats.scopeLabel} — Full Roster`}
            subtitle="Click any column header to re-sort by DevScore, commit streak, or weekly momentum. Click a row to open their 3D Genome Dashboard."
            highlightId={highlightId}
            onSelectEntry={handleTableSelect}
            emptyMessage={
              searchQuery
                ? `No developers match "${searchQuery}" in this campus scope.`
                : 'No sequenced genomes in this university yet — be the first to claim #1!'
            }
            headerRight={
              <label className="relative block w-full sm:w-64">
                <span className="sr-only">Search developers by name, handle, or language</span>
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter name, @handle, stack..."
                  maxLength={60}
                  className="h-9 w-full rounded-xl border border-white/12 bg-[#040915] pr-3 pl-9 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
                />
              </label>
            }
          />
        </section>
      </div>
    </main>
  );
}

export default LeaderboardPage;
