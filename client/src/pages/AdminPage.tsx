import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Swords,
  Trash2,
  Users,
} from 'lucide-react';
import { LanguageIcon } from '@/components/icons/LanguageIcon';
import { BorderBeam } from '@/components/ui/border-beam';
import {
  adminApi,
  type AdminOverviewResponse,
} from '@/services/devdnaClient';
import { useAuthStore } from '@/store/authStore';
import { cn } from '@/lib/utils';

export function AdminPage() {
  const user = useAuthStore((s) => s.user);
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [busyHandle, setBusyHandle] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [devSearch, setDevSearch] = useState('');

  // Add University form state
  const [uniName, setUniName] = useState('');
  const [uniSlug, setUniSlug] = useState('');
  const [uniDomain, setUniDomain] = useState('');
  const [uniCity, setUniCity] = useState('');
  const [uniCountry, setUniCountry] = useState('Pakistan');
  const [uniSaving, setUniSaving] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    setErrorCode(null);
    const res = await adminApi.getOverview();
    if (res.ok) {
      setOverview(res);
    } else {
      setOverview(null);
      setErrorCode(res.code);
      setErrorMsg(res.message);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview, user]);

  const filteredDevs = useMemo(() => {
    if (!overview) return [];
    const q = devSearch.trim().toLowerCase();
    if (!q) return overview.developers;
    return overview.developers.filter(
      (d) =>
        d.username.toLowerCase().includes(q) ||
        d.displayName.toLowerCase().includes(q) ||
        d.universityName.toLowerCase().includes(q) ||
        d.primaryLanguage.toLowerCase().includes(q),
    );
  }, [overview, devSearch]);

  const handleToggleVisibility = async (username: string, nextHidden: boolean) => {
    setBusyHandle(username);
    setActionMsg(null);
    const res = await adminApi.setDeveloperVisibility(username, nextHidden);
    if (res.ok) {
      setActionMsg(
        nextHidden
          ? `Hidden @${username} from public leaderboards.`
          : `Restored @${username} to public leaderboards.`,
      );
      await loadOverview();
    } else {
      setActionMsg(res.message ?? 'Could not update visibility.');
    }
    setBusyHandle(null);
  };

  const handleReanalyze = async (username: string) => {
    setBusyHandle(username);
    setActionMsg(null);
    const res = await adminApi.reanalyzeDeveloper(username);
    if (res.ok) {
      setActionMsg(`Re-crawled live GitHub profile for @${username}.`);
      await loadOverview();
    } else {
      setActionMsg(res.message ?? 'Could not re-crawl profile.');
    }
    setBusyHandle(null);
  };

  const handleDeleteDeveloper = async (username: string) => {
    setBusyHandle(username);
    setConfirmDelete(null);
    setActionMsg(null);
    const res = await adminApi.deleteDeveloper(username);
    if (res.ok) {
      setActionMsg(`Deleted cached genome record for @${username}.`);
      await loadOverview();
    } else {
      setActionMsg(res.message ?? 'Could not delete developer record.');
    }
    setBusyHandle(null);
  };

  const handleAddUniversity = async (event: FormEvent) => {
    event.preventDefault();
    setUniSaving(true);
    setActionMsg(null);
    const autoSlug =
      uniSlug.trim() ||
      uniName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

    const res = await adminApi.addUniversity({
      name: uniName.trim(),
      slug: autoSlug,
      domain: uniDomain.trim(),
      city: uniCity.trim(),
      country: uniCountry.trim(),
      featured: false,
    });

    if (res.ok) {
      setActionMsg(`Added university "${uniName.trim()}" (${autoSlug}).`);
      setUniName('');
      setUniSlug('');
      setUniDomain('');
      setUniCity('');
      await loadOverview();
    } else {
      setActionMsg(res.message ?? 'Could not add university. Check form fields.');
    }
    setUniSaving(false);
  };

  return (
    <main className="min-h-screen bg-[#030712] pt-24 pb-24 text-[#F3F6FC]">
      <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <section className="relative overflow-hidden rounded-3xl border border-sky-300/14 bg-[#060C1B]/90 p-6 sm:p-8">
          <BorderBeam size={130} duration={10} colorFrom="#38BDF8" colorTo="#F59E0B" />

          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1 font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.16em] text-sky-200">
                <ShieldCheck className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                Role-Protected Moderation Console
              </div>
              <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                DevDNA <span className="text-gradient-dna">Admin Panel</span>
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-300">
                Inspect live database &amp; GitHub API health, moderate leaderboard visibility,
                trigger force re-scans, and manage verified university registries.
              </p>
            </div>

            {overview && (
              <button
                type="button"
                onClick={() => void loadOverview()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-sky-400/40 hover:text-white"
              >
                <RefreshCw className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                Refresh Telemetry
              </button>
            )}
          </div>
        </section>

        {/* Loading State */}
        {loading && (
          <div className="mt-8 flex items-center justify-center rounded-3xl border border-white/10 bg-[#060C1B]/70 py-20">
            <div className="flex items-center gap-3 text-sm text-slate-300">
              <Loader2 className="h-5 w-5 animate-spin text-sky-400" aria-hidden="true" />
              <span>Verifying admin privileges &amp; loading system overview...</span>
            </div>
          </div>
        )}

        {/* Access Restricted / RBAC Guard */}
        {!loading && !overview && (
          <section
            aria-label="Admin access control"
            className="mx-auto mt-10 max-w-xl rounded-3xl border border-amber-400/25 bg-[#060D1E]/90 p-7 text-center shadow-[0_24px_70px_rgba(0,0,0,0.7)]"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/35 bg-amber-400/10 text-amber-300">
              {errorCode === 'BACKEND_OFFLINE' ? (
                <AlertTriangle className="h-7 w-7" aria-hidden="true" />
              ) : (
                <Lock className="h-7 w-7" aria-hidden="true" />
              )}
            </div>
            <span className="mt-4 inline-block rounded-full border border-white/10 bg-white/[0.04] px-3 py-0.5 font-mono-tabular text-[10px] uppercase tracking-widest text-amber-300">
              {errorCode ?? 'RBAC_PROTECTED'}
            </span>
            <h2 className="mt-2 font-display text-2xl font-bold text-white">
              {errorCode === 'BACKEND_OFFLINE'
                ? 'Express API Offline'
                : 'Administrator Sign-In Required'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              {errorMsg ?? 'Admin privileges are required to view moderation tools.'}
            </p>

            <div className="mt-5 rounded-2xl border border-sky-400/20 bg-sky-500/[0.06] p-4 text-left text-xs leading-relaxed text-slate-300">
              <strong className="text-sky-200">How RBAC works in DevDNA:</strong>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-400">
                <li>
                  All <code className="font-mono-tabular text-sky-300">/api/admin/*</code> routes
                  enforce <code className="font-mono-tabular text-sky-300">HttpOnly</code> JWT +
                  live database <code className="font-mono-tabular text-sky-300">role: &apos;admin&apos;</code>{' '}
                  checks.
                </li>
                <li>
                  In local development, signing up with{' '}
                  <code className="font-mono-tabular text-amber-200">admin@umw.edu.pk</code> (or
                  any email in <code className="font-mono-tabular text-sky-300">ADMIN_EMAILS</code>
                  ) grants admin access.
                </li>
              </ul>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 px-5 py-2.5 font-display text-xs font-bold text-[#030712]"
              >
                Log In
              </Link>
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-5 py-2.5 text-xs font-semibold text-slate-200 hover:border-sky-400/40 hover:text-white"
              >
                Create Admin Account
              </Link>
            </div>
          </section>
        )}

        {/* Authenticated Admin Console */}
        {!loading && overview && (
          <div className="mt-8 space-y-8">
            {actionMsg && (
              <div
                role="status"
                className="flex items-center gap-2.5 rounded-2xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-200"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{actionMsg}</span>
              </div>
            )}

            {/* Telemetry Strip */}
            <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="glass-panel rounded-2xl p-5">
                <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[10px] uppercase tracking-wider text-slate-400">
                  <Database className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                  Storage &amp; Crawler
                </span>
                <div className="mt-2 font-display text-lg font-bold capitalize text-white">
                  {overview.telemetry.dbMode} · {overview.telemetry.githubApi}
                </div>
                <span className="text-[11px] text-slate-400">
                  {overview.telemetry.populationObservations} genotype observations
                </span>
              </div>

              <div className="glass-panel rounded-2xl p-5">
                <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[10px] uppercase tracking-wider text-slate-400">
                  <ShieldAlert className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  Sequenced Profiles
                </span>
                <div className="mt-2 font-mono-tabular text-3xl font-bold text-white">
                  {overview.telemetry.totalDevelopers}
                </div>
                <span className="text-[11px] text-slate-400">
                  {overview.telemetry.hiddenDevelopers} hidden from leaderboard
                </span>
              </div>

              <div className="glass-panel rounded-2xl p-5">
                <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[10px] uppercase tracking-wider text-slate-400">
                  <Users className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  Registered Users
                </span>
                <div className="mt-2 font-mono-tabular text-3xl font-bold text-white">
                  {overview.telemetry.totalUsers}
                </div>
                <span className="text-[11px] text-slate-400">
                  JWT + bcryptjs secured
                </span>
              </div>

              <div className="glass-panel rounded-2xl p-5">
                <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[10px] uppercase tracking-wider text-slate-400">
                  <Swords className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                  Campuses &amp; Battles
                </span>
                <div className="mt-2 font-mono-tabular text-3xl font-bold text-white">
                  {overview.telemetry.totalUniversities}
                  <span className="ml-2 text-sm font-normal text-slate-400">
                    / {overview.telemetry.totalBattles} battles
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">Active campus registry</span>
              </div>
            </section>

            {/* Profile Moderation Table */}
            <section className="glass-panel overflow-hidden rounded-3xl">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5">
                <div>
                  <h2 className="font-display text-lg font-bold text-white">
                    Sequenced Developer Moderation
                  </h2>
                  <p className="text-xs text-slate-400">
                    Hide flagged profiles from campus leaderboards, force a fresh GitHub crawl, or
                    purge cache entries.
                  </p>
                </div>

                <label className="relative block w-full sm:w-64">
                  <span className="sr-only">Filter sequenced profiles</span>
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={devSearch}
                    onChange={(e) => setDevSearch(e.target.value)}
                    placeholder="Filter @handle, stack..."
                    maxLength={50}
                    className="h-9 w-full rounded-xl border border-white/12 bg-[#040915] pr-3 pl-9 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                </label>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 bg-white/[0.02] font-mono-tabular text-[10px] uppercase tracking-wider text-slate-400">
                      <th className="px-5 py-3">Developer</th>
                      <th className="px-4 py-3">Stack</th>
                      <th className="px-4 py-3">DevScore</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {filteredDevs.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                          No sequenced live profiles yet. Visit{' '}
                          <Link
                            to="/sequencing/asbahkhan67-ctrl"
                            className="text-sky-300 underline"
                          >
                            /sequencing/asbahkhan67-ctrl
                          </Link>{' '}
                          to scan a live GitHub profile.
                        </td>
                      </tr>
                    ) : (
                      filteredDevs.map((dev) => {
                        const busy = busyHandle === dev.username;
                        return (
                          <tr key={dev.username} className="hover:bg-white/[0.02]">
                            <td className="px-5 py-3.5">
                              <Link
                                to={`/u/${encodeURIComponent(dev.username)}`}
                                className="font-semibold text-white hover:text-sky-300"
                              >
                                {dev.displayName}
                              </Link>
                              <div className="font-mono-tabular text-[11px] text-slate-400">
                                @{dev.username} · {dev.universityName}
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <span className="inline-flex items-center gap-1.5 text-slate-200">
                                <LanguageIcon language={dev.primaryLanguage} size={15} />
                                {dev.primaryLanguage}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 font-mono-tabular font-semibold text-sky-200">
                              {dev.devScore}/1000
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={cn(
                                  'inline-flex rounded-full border px-2.5 py-0.5 font-mono-tabular text-[10px] font-semibold',
                                  dev.hidden
                                    ? 'border-rose-400/35 bg-rose-500/15 text-rose-200'
                                    : 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200',
                                )}
                              >
                                {dev.hidden ? 'Hidden' : 'Visible'}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    void handleToggleVisibility(dev.username, !dev.hidden)
                                  }
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:border-sky-400/40 disabled:opacity-50"
                                >
                                  {dev.hidden ? (
                                    <>
                                      <Eye className="h-3 w-3 text-emerald-300" />
                                      Restore
                                    </>
                                  ) : (
                                    <>
                                      <EyeOff className="h-3 w-3 text-amber-300" />
                                      Hide
                                    </>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void handleReanalyze(dev.username)}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:border-sky-400/40 disabled:opacity-50"
                                >
                                  <RefreshCw
                                    className={cn('h-3 w-3 text-sky-300', busy && 'animate-spin')}
                                  />
                                  Re-Crawl
                                </button>
                                {confirmDelete === dev.username ? (
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => void handleDeleteDeveloper(dev.username)}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-400/50 bg-rose-500/20 px-2.5 py-1.5 text-[11px] font-bold text-rose-100"
                                  >
                                    Confirm Delete
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => setConfirmDelete(dev.username)}
                                    aria-label={`Delete ${dev.username}`}
                                    className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] p-1.5 text-slate-400 hover:border-rose-400/40 hover:text-rose-200 disabled:opacity-50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Bottom 2-Column: University Registry + Registered Users */}
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <section className="glass-panel rounded-3xl p-6 lg:col-span-6">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-amber-300" aria-hidden="true" />
                  <h2 className="font-display text-lg font-bold text-white">
                    University Registry ({overview.universities.length})
                  </h2>
                </div>

                <form onSubmit={handleAddUniversity} className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    value={uniName}
                    onChange={(e) => setUniName(e.target.value)}
                    placeholder="University Name"
                    maxLength={90}
                    className="h-10 rounded-xl border border-white/12 bg-[#040915] px-3 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none sm:col-span-2"
                  />
                  <input
                    type="text"
                    value={uniSlug}
                    onChange={(e) => setUniSlug(e.target.value)}
                    placeholder="slug (auto-generated)"
                    maxLength={64}
                    className="h-10 rounded-xl border border-white/12 bg-[#040915] px-3 font-mono-tabular text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    value={uniDomain}
                    onChange={(e) => setUniDomain(e.target.value)}
                    placeholder="domain (e.g. pieas.edu.pk)"
                    maxLength={80}
                    className="h-10 rounded-xl border border-white/12 bg-[#040915] px-3 font-mono-tabular text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    value={uniCity}
                    onChange={(e) => setUniCity(e.target.value)}
                    placeholder="City"
                    maxLength={60}
                    className="h-10 rounded-xl border border-white/12 bg-[#040915] px-3 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    value={uniCountry}
                    onChange={(e) => setUniCountry(e.target.value)}
                    placeholder="Country"
                    maxLength={60}
                    className="h-10 rounded-xl border border-white/12 bg-[#040915] px-3 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={uniSaving}
                    className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-sky-400 px-4 font-display text-xs font-bold text-[#030712] hover:bg-sky-300 disabled:opacity-60 sm:col-span-2"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    {uniSaving ? 'Saving Campus...' : 'Register University'}
                  </button>
                </form>

                <ul className="mt-5 max-h-64 space-y-2 overflow-y-auto pr-1 text-xs">
                  {overview.universities.map((u) => (
                    <li
                      key={u.slug}
                      className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-slate-100">{u.name}</div>
                        <div className="font-mono-tabular text-[10px] text-slate-400">
                          {u.domain} · {u.city}, {u.country}
                        </div>
                      </div>
                      {u.featured && (
                        <span className="shrink-0 rounded-full border border-amber-400/40 bg-amber-400/15 px-2 py-0.5 font-mono-tabular text-[10px] text-amber-200">
                          Featured
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </section>

              <section className="glass-panel rounded-3xl p-6 lg:col-span-6">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                  <h2 className="font-display text-lg font-bold text-white">
                    Registered Accounts ({overview.users.length})
                  </h2>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Password hashes are strictly excluded from all admin queries.
                </p>

                <ul className="mt-4 max-h-[380px] space-y-2 overflow-y-auto pr-1 text-xs">
                  {overview.users.map((acct) => (
                    <li
                      key={acct.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate font-semibold text-white">
                            {acct.fullName}
                          </span>
                          <span
                            className={cn(
                              'rounded-full border px-2 py-0.5 font-mono-tabular text-[10px] uppercase',
                              acct.role === 'admin'
                                ? 'border-amber-400/45 bg-amber-400/15 text-amber-200'
                                : 'border-white/12 bg-white/[0.04] text-slate-300',
                            )}
                          >
                            {acct.role ?? 'user'}
                          </span>
                        </div>
                        <div className="mt-0.5 truncate font-mono-tabular text-[11px] text-slate-400">
                          {acct.email} · @{acct.githubUsername}
                        </div>
                      </div>
                      <span className="shrink-0 truncate text-[11px] text-slate-400">
                        {acct.universityName.split('—')[0]?.trim()}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

export default AdminPage;
