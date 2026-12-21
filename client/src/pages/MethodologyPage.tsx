import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Calculator,
  ChevronDown,
  ChevronUp,
  Clock,
  Cpu,
  Dna,
  GitBranch,
  Layers,
  Lock,
  Scale,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { TiltGlowCardSlot } from '@/components/slots/21st/TiltGlowCardSlot';
import { BorderBeam } from '@/components/ui/border-beam';

interface SkillGuideDoc {
  id: string;
  friendlyTitle: string;
  technicalName: string;
  weightPercent: number;
  accent: string;
  icon: typeof Cpu;
  plainEnglish: string;
  whatHelps: string[];
  formula: string;
  deepDive: string;
}

const SKILL_GUIDES: SkillGuideDoc[] = [
  {
    id: 'pci',
    friendlyTitle: 'Project Depth',
    technicalName: 'Project Complexity Index (PCI)',
    weightPercent: 25,
    accent: '#38BDF8',
    icon: Cpu,
    plainEnglish:
      'Measures how complete and well-structured your best original projects are. Small practice or homework repos never drag this score down—only your top 5 non-fork projects count.',
    whatHelps: [
      'Building full apps with organized folders and real code files',
      'Writing a helpful README with setup instructions or screenshots',
      'Adding polish like automated tests, CI checks, Docker, or a license',
    ],
    formula:
      'Mean(Top-5 Non-Fork Repos) × BreadthFactor, where each repo blends Size (20%), Depth (10%), Dependencies (15%), README (15%), Commit Maturity (15%), Engineering Flags (15%), and Community (10%).',
    deepDive:
      'File counts and dependencies pass through logarithmic curves so huge auto-generated repos cannot game the scale. Single-commit bulk uploads with 25+ files receive a 0.72× authenticity adjustment.',
  },
  {
    id: 'lvs',
    friendlyTitle: 'Learning Speed',
    technicalName: 'Learning Velocity Score (LVS)',
    weightPercent: 20,
    accent: '#60A5FA',
    icon: TrendingUp,
    plainEnglish:
      'Shows how actively you pick up new languages, frameworks, and tools over time. Every year you adopt new skills adds a glowing milestone to your timeline.',
    whatHelps: [
      'Exploring new programming languages across your repositories',
      'Using recognized frameworks (React, Next.js, Django, PyTorch, etc.)',
      'Expanding into new domains each active year on GitHub',
    ],
    formula:
      'Weighted annual novelty: New Languages (3.0) + Major Frameworks (2.0) + Ecosystem Topics (1.5) normalized per active year.',
    deepDive:
      'Package manifests (package.json, requirements.txt, Cargo.toml, go.mod) are normalized against a curated framework dictionary so minor helper packages never artificially inflate your score.',
  },
  {
    id: 'collab',
    friendlyTitle: 'Teamwork',
    technicalName: 'Collaboration DNA',
    weightPercent: 20,
    accent: '#34D399',
    icon: GitBranch,
    plainEnglish:
      'Reflects how much you collaborate with other developers through pull requests, code reviews, shared organizations, and open-source contributions.',
    whatHelps: [
      'Submitting pull requests to projects outside your own account',
      'Reviewing teammates’ code and discussing issues',
      'Building alongside collaborators or GitHub organizations',
    ],
    formula:
      '0.30·ExternalPRs + 0.20·ExternalRepos + 0.15·Reviews + 0.15·Collaborators + 0.10·Orgs + 0.10·Issues (each log-scaled to 0–100).',
    deepDive:
      'Logarithmic scaling ensures active students and team players earn strong grades without needing thousands of open-source PRs. Classifies working style into Lone Wolf, Team Player, Open-Source Contributor, or Maintainer.',
  },
  {
    id: 'consistency',
    friendlyTitle: 'Consistency',
    technicalName: 'Commit Consistency & Circadian Rhythm',
    weightPercent: 15,
    accent: '#F59E0B',
    icon: Clock,
    plainEnglish:
      'Tracks how steadily you show up to code across the year and discovers your natural coding schedule (like Early Bird, Night Owl, or Weekend Warrior).',
    whatHelps: [
      'Coding regularly across many weeks instead of one giant rush',
      'Building healthy multi-day commit streaks',
      'Steady progress across your repositories throughout the year',
    ],
    formula:
      'Active-Weeks Ratio + Log-Scaled Longest Streak + Low-Burstiness Bonus computed from local author timezone timestamps.',
    deepDive:
      'DevDNA reads the exact timezone offset inside each commit timestamp so your local clock hour is preserved accurately (never shifting your schedule to UTC). Inter-commit Gini dispersion distinguishes steady coders from deadline sprinters.',
  },
  {
    id: 'diversity',
    friendlyTitle: 'Skill Variety',
    technicalName: 'Language Diversity (Shannon Entropy)',
    weightPercent: 10,
    accent: '#A78BFA',
    icon: Layers,
    plainEnglish:
      'Shows how balanced your programming toolkit is across languages like TypeScript, Python, CSS, C++, or Rust—favoring languages you have used recently.',
    whatHelps: [
      'Using a healthy mix of languages instead of relying on just one',
      'Keeping multiple real skills active in recent projects',
      'Combining frontend, backend, styling, or systems languages naturally',
    ],
    formula:
      'Normalized Shannon Entropy H / log₂(N) across active languages weighted by a 2-year recency half-life.',
    deepDive:
      'Auto-generated config files (JSON, YAML, lockfiles) are filtered out, while real styling and scripting languages (CSS, HTML, SCSS, Shell) are included cleanly. Per-repo outlier byte caps prevent a single large repo from skewing your entire breakdown.',
  },
  {
    id: 'impact',
    friendlyTitle: 'Community Reach',
    technicalName: 'Community Impact & Reach',
    weightPercent: 10,
    accent: '#FB7185',
    icon: Activity,
    plainEnglish:
      'Measures how other people respond to your original work through GitHub stars, forks, and followers. It is intentionally capped at 10% so great code matters far more than popularity.',
    whatHelps: [
      'Sharing useful open-source projects people star or fork',
      'Documenting your work clearly so others can try it out',
      'Growing an organic developer following over time',
    ],
    formula:
      'logScore(1.5·OriginalStars + 2.5·OriginalForks + 1.2·Followers, scale = 1200).',
    deepDive:
      'Forked repositories are strictly excluded so stars belonging to other authors never count toward your score. Logarithmic compression prevents viral outliers from breaking the 0–100 scale.',
  },
];

const SIMPLE_GUARDS = [
  {
    title: 'Practice Repos Never Hurt You',
    plain:
      'Only your top 5 original projects shape your Project Depth score, so class assignments and quick experiments are completely safe.',
    math: 'Top-5 non-fork mean × breadth factor (0.78–1.06) eliminates penalty from scratchpad repos.',
  },
  {
    title: 'Forks & Noise Are Filtered Out',
    plain:
      'Forked repos and auto-generated lockfiles are excluded so every color on your DNA represents real code you actually wrote.',
    math: 'Strict !repo.isFork filtering + non-code ignore list + 400 KB single-repo language cap.',
  },
  {
    title: 'Honest Rarity Estimates',
    plain:
      'Your "1 in X developers" rarity badge uses smooth statistical estimates rather than exaggerated numbers.',
    math: 'Bayesian Dirichlet smoothing (α = 300 virtual prior profiles) shrinks cold-start genotypes toward empirical marginals.',
  },
  {
    title: 'No Star Farming or Bot Tricks',
    plain:
      'Huge sudden spikes in commits or viral stars taper off gently so real, steady engineering always wins.',
    math: 'All unbounded counters pass through smooth logarithmic saturation curves before normalization.',
  },
];

export function MethodologyPage() {
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});
  const [showHeadlineMath, setShowHeadlineMath] = useState(false);
  const [showFairnessMath, setShowFairnessMath] = useState(false);

  const allExpanded = SKILL_GUIDES.every((g) => expandedCards[g.id]);

  const toggleCard = (id: string) => {
    setExpandedCards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleAllFormulas = () => {
    const next = !allExpanded;
    const map: Record<string, boolean> = {};
    for (const g of SKILL_GUIDES) map[g.id] = next;
    setExpandedCards(map);
    setShowHeadlineMath(next);
    setShowFairnessMath(next);
  };

  return (
    <main className="min-h-screen bg-[#070D1A] pt-24 pb-24 text-[#F1F5F9]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Beginner-Friendly Hero */}
        <section className="relative overflow-hidden rounded-3xl border border-sky-200/18 bg-[#0E172A]/95 p-6 shadow-[0_20px_50px_rgba(2,6,23,0.55)] sm:p-10">
          <BorderBeam size={135} duration={11} colorFrom="#38BDF8" colorTo="#F59E0B" />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/12 px-3 py-1 font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.16em] text-sky-200">
              <Scale className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              How DevDNA Works
            </div>

            <button
              type="button"
              onClick={toggleAllFormulas}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-sky-300/30 bg-[#14223B] px-3.5 py-1.5 text-xs font-semibold text-sky-200 transition-colors hover:border-sky-300/60 hover:text-white"
            >
              <Calculator className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              {allExpanded ? 'Switch to Simple View' : 'Explore All Math & Formulas'}
            </button>
          </div>

          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
            How We Turn GitHub Into <span className="text-gradient-dna">Your Code DNA</span>
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-200 sm:text-base">
            Raw GitHub profiles can be confusing at a glance. DevDNA reads public repositories and
            coding activity, turns them into <strong>6 easy-to-read skills</strong> (each scored
            0–100), and combines them into a single <strong>0–1000 Developer Score</strong>—with
            zero guesswork.
          </p>

          {/* 3-Step Plain-English Flow */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              {
                step: '1. Scan Public Repos',
                desc: 'We inspect your public original projects, languages, READMEs, and commit timing—never private code.',
              },
              {
                step: '2. Score 6 Core Skills',
                desc: 'We grade Project Depth, Learning Speed, Teamwork, Consistency, Skill Variety, and Reach from 0 to 100.',
              },
              {
                step: '3. Build Your 3D DNA',
                desc: 'Every unique repository becomes a glowing ring on your 3D strand, plus an instant summary and share card.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-sky-200/12 bg-[#131F36]/85 p-4"
              >
                <span className="block font-display text-sm font-bold text-sky-200">
                  {item.step}
                </span>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">{item.desc}</p>
              </div>
            ))}
          </div>

          {/* Simple Letter Grade Guide + Optional Formula Toggle */}
          <div className="mt-6 rounded-2xl border border-sky-300/20 bg-[#0A1222] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="block font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-300">
                  Quick Grade Guide
                </span>
                <p className="mt-1 text-xs text-slate-300">
                  Every skill gets a simple letter grade so you immediately know where you shine.
                </p>
              </div>

              <button
                type="button"
                aria-expanded={showHeadlineMath}
                onClick={() => setShowHeadlineMath((v) => !v)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-sky-300/25 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-500/20"
              >
                <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                {showHeadlineMath ? 'Hide Score Formula' : 'View Exact Score Formula'}
                {showHeadlineMath ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2 text-xs font-medium">
              <span className="rounded-full border border-sky-400/30 bg-sky-500/12 px-3 py-1 text-sky-100">
                Grade S (85+) · Standout
              </span>
              <span className="rounded-full border border-emerald-400/30 bg-emerald-500/12 px-3 py-1 text-emerald-100">
                Grade A (70–84) · Strong
              </span>
              <span className="rounded-full border border-amber-400/30 bg-amber-500/12 px-3 py-1 text-amber-100">
                Grade B (55–69) · Solid
              </span>
              <span className="rounded-full border border-slate-400/25 bg-white/[0.06] px-3 py-1 text-slate-200">
                Grade C (40–54) · Growing
              </span>
              <span className="rounded-full border border-slate-500/25 bg-white/[0.04] px-3 py-1 text-slate-300">
                Grade D (&lt; 40) · Getting Started
              </span>
            </div>

            {showHeadlineMath && (
              <div className="mt-4 rounded-xl border border-sky-400/25 bg-[#070D1A] p-4">
                <span className="block font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.16em] text-sky-300">
                  Exact Composite Developer Score Equation (0 – 1000)
                </span>
                <p className="mt-1.5 overflow-x-auto font-mono-tabular text-xs font-semibold text-sky-100 sm:text-sm">
                  DevScore = 10 × (0.25·ProjectDepth + 0.20·LearningSpeed + 0.20·Teamwork +
                  0.15·Consistency + 0.10·SkillVariety + 0.10·CommunityReach)
                </p>
                <p className="mt-2 text-xs text-slate-400">
                  Computed deterministically in <code className="text-sky-300">@devdna/shared</code>{' '}
                  — the same GitHub data always produces the exact same score.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* 6 Beginner-Friendly Skills Grid with Expandable Calculation Details */}
        <section aria-label="Six Core Developer Skills" className="mt-10">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">
                The 6 Skills Behind Your Score
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                Start with the plain-English overview below—or open any card to inspect the exact
                math behind it.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {SKILL_GUIDES.map((skill) => {
              const Icon = skill.icon;
              const isOpen = Boolean(expandedCards[skill.id]);
              return (
                <TiltGlowCardSlot
                  key={skill.id}
                  accentColor={skill.accent}
                  contentClassName="flex h-full flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-200/15 bg-[#15223B]"
                          style={{ color: skill.accent }}
                        >
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div>
                          <h3 className="font-display text-lg font-bold text-white">
                            {skill.friendlyTitle}
                          </h3>
                          <span className="block text-[11px] text-slate-400">
                            Makes up {skill.weightPercent}% of your Developer Score
                          </span>
                        </div>
                      </div>
                      <span
                        className="shrink-0 rounded-full border border-sky-200/15 bg-white/[0.06] px-2.5 py-1 font-mono-tabular text-xs font-bold"
                        style={{ color: skill.accent }}
                      >
                        {skill.weightPercent}%
                      </span>
                    </div>

                    {/* Visual weight indicator bar */}
                    <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${skill.weightPercent * 3.2}%`,
                          backgroundColor: skill.accent,
                        }}
                      />
                    </div>

                    <p className="mt-4 text-sm leading-relaxed text-slate-200">
                      {skill.plainEnglish}
                    </p>

                    <div className="mt-4">
                      <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        What improves this score
                      </span>
                      <ul className="mt-2 space-y-1.5">
                        {skill.whatHelps.map((tip) => (
                          <li
                            key={tip}
                            className="flex items-start gap-2 text-xs leading-relaxed text-slate-300"
                          >
                            <span
                              className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                              style={{ backgroundColor: skill.accent }}
                            />
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Optional Expandable Technical Formula Drawer */}
                  <div className="mt-5 border-t border-sky-200/12 pt-3.5">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => toggleCard(skill.id)}
                      className="inline-flex w-full cursor-pointer items-center justify-between rounded-xl border border-sky-200/15 bg-[#121E35] px-3.5 py-2 text-xs font-semibold text-sky-200 transition-colors hover:border-sky-300/40 hover:text-white"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Calculator className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                        {isOpen ? 'Hide Calculation Details' : 'Explore Calculation Details'}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="mt-3 space-y-2.5 rounded-xl border border-sky-300/20 bg-[#081020] p-3.5">
                        <span className="block font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                          Technical Metric: {skill.technicalName}
                        </span>
                        <div className="rounded-lg border border-white/10 bg-[#050B16] px-3 py-2 font-mono-tabular text-[11px] leading-relaxed text-sky-200">
                          {skill.formula}
                        </div>
                        <p className="text-xs leading-relaxed text-slate-300">{skill.deepDive}</p>
                      </div>
                    )}
                  </div>
                </TiltGlowCardSlot>
              );
            })}
          </div>
        </section>

        {/* Fairness & Privacy Section */}
        <section
          aria-label="Fairness Rules and Privacy"
          className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12"
        >
          <div className="glass-panel rounded-3xl p-6 sm:p-7 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/12 px-3 py-1 font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-amber-200">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Built to Be Fair
              </div>
              <button
                type="button"
                aria-expanded={showFairnessMath}
                onClick={() => setShowFairnessMath((v) => !v)}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-sky-300 hover:text-sky-200"
              >
                {showFairnessMath ? 'Hide technical notes' : 'Show technical notes'}
                {showFairnessMath ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            <h2 className="mt-3 font-display text-2xl font-bold text-white">
              Rewarding Real Coding—Not Vanity Numbers
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">
              Students, beginners, and open-source maintainers are all judged fairly on the code
              they actually build.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {SIMPLE_GUARDS.map((guard) => (
                <div
                  key={guard.title}
                  className="rounded-2xl border border-sky-200/14 bg-[#121D33]/90 p-4"
                >
                  <h3 className="font-display text-sm font-bold text-white">{guard.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{guard.plain}</p>
                  {showFairnessMath && (
                    <p className="mt-2.5 rounded-lg border border-sky-300/15 bg-[#081020] px-2.5 py-2 font-mono-tabular text-[11px] leading-relaxed text-sky-200">
                      {guard.math}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel flex flex-col justify-between rounded-3xl p-6 sm:p-7 lg:col-span-5">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/12 px-3 py-1 font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-emerald-200">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Safe &amp; Read-Only
              </div>
              <h2 className="mt-3 font-display text-2xl font-bold text-white">
                Public GitHub Data Only
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                DevDNA only looks at information already public on GitHub. We never ask for write
                permissions and never touch private repositories.
              </p>

              <ul className="mt-5 space-y-3 text-xs leading-relaxed text-slate-200">
                <li className="flex items-start gap-2.5">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
                  <span>
                    <strong className="text-white">Protected accounts:</strong> Passwords are
                    always salted &amp; hashed securely, and login sessions use HTTP-only cookies.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Dna className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" aria-hidden="true" />
                  <span>
                    <strong className="text-white">1-to-1 Visual Honesty:</strong> Every colored
                    ring on your 3D DNA represents a real, distinct repository or language strand
                    from your profile.
                  </span>
                </li>
              </ul>
            </div>

            <div className="mt-6 flex flex-wrap gap-2.5 border-t border-sky-200/12 pt-5">
              <Link
                to="/u/asbahkhan67-ctrl"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 px-4 py-2.5 font-display text-xs font-bold text-[#030712] transition-transform hover:scale-[1.02]"
              >
                Explore Live Dashboard
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                to="/battle"
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200/20 bg-[#132038] px-4 py-2.5 text-xs font-semibold text-slate-100 transition-colors hover:border-sky-400/50 hover:text-white"
              >
                Try DNA Battle
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

export default MethodologyPage;
