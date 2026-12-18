import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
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

interface GeneFormulaDoc {
  id: string;
  title: string;
  weight: string;
  accent: string;
  icon: typeof Cpu;
  formula: string;
  summary: string;
  signals: string[];
}

const GENE_FORMULAS: GeneFormulaDoc[] = [
  {
    id: 'pci',
    title: 'Project Complexity Index (PCI)',
    weight: '25%',
    accent: '#38BDF8',
    icon: Cpu,
    formula: 'Mean(Top-5 Non-Fork Repos) across Size, Depth, Deps, README, Maturity & CI/Tests/Docker',
    summary:
      'Rewards real, complete engineering projects over shallow tutorial dumps. Only your top 5 non-fork projects shape your headline PCI so practice repos never drag you down.',
    signals: [
      'Source files (log scale, 20%) & folder depth (10%)',
      'Curated dependencies & architectural stack (15%)',
      'README quality rubric: structure, code blocks, setup & visuals (15%)',
      'Engineering maturity: CI workflows, automated tests, Docker, License & Releases',
    ],
  },
  {
    id: 'lvs',
    title: 'Learning Velocity Score (LVS)',
    weight: '20%',
    accent: '#60A5FA',
    icon: TrendingUp,
    formula: 'First-seen Languages (3.0) + Major Frameworks (2.0) + Ecosystem Topics (1.5) per year',
    summary:
      'Tracks how steadily you expand into new programming languages, production frameworks, and engineering domains across every active year on GitHub.',
    signals: [
      'Scans repo manifests & topics with canonical framework normalization',
      'Caps minor utility packages so bloated lockfiles cannot inflate velocity',
      'Drives the year-by-year Mutation badges on your 3D DNA & Evolution Timeline',
    ],
  },
  {
    id: 'collab',
    title: 'Collaboration DNA',
    weight: '20%',
    accent: '#34D399',
    icon: GitBranch,
    formula: '0.30·ExtPRs + 0.20·Community + 0.15·Reviews + 0.15·Collaborators + 0.10·Orgs + 0.10·Issues',
    summary:
      'Measures open-source teamwork and engineering citizenship using logarithmic scaling across merged external PRs, code reviews given, and active collaborators.',
    signals: [
      'Classifies working style: Maintainer, Open-Source Contributor, Team Player, or Lone Wolf',
      'Balances solo builders and enterprise/OSS maintainers fairly without star bias',
    ],
  },
  {
    id: 'consistency',
    title: 'Commit Consistency & Circadian Rhythm',
    weight: '15%',
    accent: '#F59E0B',
    icon: Clock,
    formula: 'Active-Weeks Ratio + Longest Streak + Low-Burstiness Bonus (Local Author Timezone)',
    summary:
      'Analyzes your 52-week contribution calendar and local commit timestamps (`authoredDate` timezone offsets) to classify your true biological coding rhythm.',
    signals: [
      'Preserves your exact local clock hour (never shifts Pakistan PKT into UTC)',
      'Computes inter-commit burstiness & Gini dispersion to spot steady builders vs sprinters',
      'Assigns rhythms: Night Owl, Early Bird, Streak Machine, Weekend Warrior, 9-to-5 Engineer',
    ],
  },
  {
    id: 'diversity',
    title: 'Language Diversity (Shannon Entropy)',
    weight: '10%',
    accent: '#A78BFA',
    icon: Layers,
    formula: 'Normalized Shannon Entropy H / log₂(N) weighted by 2-year recency half-life',
    summary:
      'Applies information-theoretic Shannon Entropy across your active programming languages after stripping markup/config noise (JSON, YAML, lockfiles).',
    signals: [
      '2-year recency half-life ensures your current engineering stack shines brightest',
      'Maps language families (Web, Systems, AI/Data, Mobile, Backend, Graphics, Polyglot)',
    ],
  },
  {
    id: 'impact',
    title: 'Community Impact & Reach',
    weight: '10%',
    accent: '#FB7185',
    icon: Activity,
    formula: 'logScore(1.5·OriginalStars + 2.5·OriginalForks + 1.2·Followers, scale=1200)',
    summary:
      'Captures organic community resonance on original non-fork repositories while capping viral outliers via logarithmic compression so students can still earn top grades.',
    signals: [
      'Forked repositories are strictly excluded from star/fork counts',
      'Weighted at 10% so great architecture & habits outweigh social popularity',
    ],
  },
];

const FAIRNESS_GUARDS = [
  {
    title: 'Top-5 Flagship Fairness Cap',
    body: 'Experimenting with homework, scratchpads, or hackathon prototypes will never hurt your Project Complexity score — only your top 5 non-fork repos define headline PCI.',
  },
  {
    title: 'Fork & Noise Exclusion',
    body: 'Forked repositories and auto-generated config/markup files (lockfiles, YAML, JSON) are filtered out so every language ring reflects code you genuinely wrote.',
  },
  {
    title: 'Bayesian Rarity Smoothing (α = 300)',
    body: 'Cold-start rarity shrinks toward an independent marginal prior (α = 300 virtual profiles) so early adopters receive grounded, statistically honest rarity percentages.',
  },
  {
    title: 'Logarithmic Anti-Spam Scaling',
    body: 'Stars, file counts, and commit spikes pass through smooth logarithmic curves — preventing automated commit-bot bursts or single viral meme repos from breaking the 0–100 scale.',
  },
];

export function MethodologyPage() {
  return (
    <main className="min-h-screen bg-[#030712] pt-24 pb-24 text-[#F3F6FC]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-3xl border border-sky-300/14 bg-[#060C1B]/90 p-6 sm:p-10">
          <BorderBeam size={135} duration={11} colorFrom="#38BDF8" colorTo="#F59E0B" />

          <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1 font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.16em] text-sky-200">
            <Scale className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            Explainable Engineering Science
          </div>

          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
            How DevDNA <span className="text-gradient-dna">Scores Your Genome</span>
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
            No black boxes, no arbitrary star contests. Every 3D rung, coupler ring, rarity tier,
            and DevScore (0–1000) is computed deterministically by our open, unit-tested scoring
            engine inside <code className="font-mono-tabular text-sky-300">@devdna/shared</code>.
          </p>

          {/* Headline Equation Box */}
          <div className="mt-7 rounded-2xl border border-sky-400/25 bg-[#040915]/95 p-5">
            <span className="block font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-300">
              Composite Developer Score Formula (0 – 1000)
            </span>
            <p className="mt-2 overflow-x-auto font-mono-tabular text-sm font-semibold text-sky-100 sm:text-base">
              DevScore = 10 × (0.25·PCI + 0.20·LVS + 0.20·Collab + 0.15·Consistency +
              0.10·Diversity + 0.10·Impact)
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-mono-tabular text-slate-400">
              <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-0.5 text-sky-200">
                Grade S: ≥ 85
              </span>
              <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-0.5 text-emerald-200">
                Grade A: 70–84
              </span>
              <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-0.5 text-amber-200">
                Grade B: 55–69
              </span>
              <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-0.5 text-slate-300">
                Grade C: 40–54
              </span>
              <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-0.5 text-slate-400">
                Grade D: &lt; 40
              </span>
            </div>
          </div>
        </section>

        {/* 6 Gene Formulas Grid */}
        <section aria-label="Six Engineering Gene Formulas" className="mt-10">
          <div className="mb-5">
            <h2 className="font-display text-2xl font-bold text-white">
              The 6 Deterministic Engineering Genes
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Each gene outputs a 0–100 value, letter grade, percentile curve, and exact raw inputs
              visible in your Dashboard’s “How We Calculated This” drawer.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {GENE_FORMULAS.map((gene) => {
              const Icon = gene.icon;
              return (
                <TiltGlowCardSlot
                  key={gene.id}
                  accentColor={gene.accent}
                  contentClassName="flex h-full flex-col justify-between p-6"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#040915]"
                          style={{ color: gene.accent }}
                        >
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <h3 className="font-display text-lg font-bold text-white">
                          {gene.title}
                        </h3>
                      </div>
                      <span
                        className="rounded-full border border-white/15 bg-white/[0.05] px-2.5 py-1 font-mono-tabular text-xs font-bold"
                        style={{ color: gene.accent }}
                      >
                        Weight {gene.weight}
                      </span>
                    </div>

                    <div className="mt-4 rounded-xl border border-white/[0.07] bg-[#030712]/90 px-3.5 py-2.5 font-mono-tabular text-[11px] leading-relaxed text-sky-200">
                      {gene.formula}
                    </div>

                    <p className="mt-3.5 text-xs leading-relaxed text-slate-300">
                      {gene.summary}
                    </p>

                    <ul className="mt-4 space-y-1.5">
                      {gene.signals.map((sig) => (
                        <li
                          key={sig}
                          className="flex items-start gap-2 text-xs text-slate-400"
                        >
                          <span
                            className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{ backgroundColor: gene.accent }}
                          />
                          <span>{sig}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </TiltGlowCardSlot>
              );
            })}
          </div>
        </section>

        {/* Anti-Gaming Fairness & Rarity Section */}
        <section
          aria-label="Fairness Guards and Bayesian Rarity"
          className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12"
        >
          <div className="glass-panel rounded-3xl p-6 sm:p-7 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-amber-200">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Anti-Gaming &amp; Student Fairness
            </div>
            <h2 className="mt-3 font-display text-2xl font-bold text-white">
              Built to Reward Real Craft, Not Metrics Farming
            </h2>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {FAIRNESS_GUARDS.map((guard) => (
                <div
                  key={guard.title}
                  className="rounded-2xl border border-white/[0.08] bg-[#040915]/80 p-4"
                >
                  <h3 className="font-display text-sm font-bold text-white">
                    {guard.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                    {guard.body}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel flex flex-col justify-between rounded-3xl p-6 sm:p-7 lg:col-span-5">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-emerald-200">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Privacy &amp; Security First
              </div>
              <h2 className="mt-3 font-display text-2xl font-bold text-white">
                Public-Only Read Access
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                DevDNA only inspects public GitHub repositories, languages, commit timestamps, and
                public collaboration signals. We never request write permissions or read private
                codebases.
              </p>

              <ul className="mt-5 space-y-3 text-xs text-slate-300">
                <li className="flex items-start gap-2.5">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
                  <span>
                    <strong className="text-white">Zero plaintext passwords:</strong> Preview auth
                    uses salted Web Crypto PBKDF2-HMAC-SHA-256 (120,000 iterations); Phase 7 backend
                    uses bcryptjs + HTTP-only JWT.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Dna className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" aria-hidden="true" />
                  <span>
                    <strong className="text-white">Deterministic 3D Encoding:</strong> Your helix
                    twist rate, coupler ring colors, and glowing mutations map 1-to-1 to your real
                    scored genome.
                  </span>
                </li>
              </ul>
            </div>

            <div className="mt-6 flex flex-wrap gap-2.5 border-t border-white/[0.08] pt-5">
              <Link
                to="/u/asbahkhan67-ctrl"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 px-4 py-2.5 font-display text-xs font-bold text-[#030712] transition-transform hover:scale-[1.02]"
              >
                Explore Live Dashboard
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                to="/battle"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:border-sky-400/40 hover:text-white"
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
