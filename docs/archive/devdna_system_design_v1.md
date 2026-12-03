# DevDNA — System Design

> *"Your code has a genome. We sequence it."*

This document is a blueprint, not code. It covers **what to build, how the pieces connect, how every number gets calculated, and how it should look and feel**, so you can build it step by step.

---

## Table of Contents
1. [Product Principles](#1-product-principles)
2. [High-Level Architecture](#2-high-level-architecture)
3. [Tech Stack](#3-tech-stack)
4. [The Analysis Pipeline (Data In)](#4-the-analysis-pipeline-data-in)
5. [Scoring Engine (The Science)](#5-scoring-engine-the-science)
6. [DNA Visual Encoding (The Art)](#6-dna-visual-encoding-the-art)
7. [Frontend: Pages, UX Flows & 21st.dev Components](#7-frontend-pages-ux-flows--21stdev-components)
8. [Design System](#8-design-system)
9. [Data Model](#9-data-model)
10. [API Design](#10-api-design)
11. [Caching, Rate Limits & Jobs](#11-caching-rate-limits--jobs)
12. [Sharing System (Cards, OG, Badges)](#12-sharing-system-cards-og-badges)
13. [University Leaderboard](#13-university-leaderboard)
14. [Improvement Plan Engine](#14-improvement-plan-engine)
15. [Security, Privacy & Ethics](#15-security-privacy--ethics)
16. [Performance Budget](#16-performance-budget)
17. [Project Structure](#17-project-structure)
18. [Build Roadmap](#18-build-roadmap)
19. [Risks & Mitigations](#19-risks--mitigations)

---

## 1. Product Principles

| Principle | What it means in practice |
|---|---|
| **Every pixel is data** | Nothing in the helix is just for looks. Every color, length, glow and twist maps to a real metric, and hovering explains it. |
| **Wow in the first 3 seconds** | The landing page helix is already alive. Typing a username "sequences" it live, with no boring spinner. |
| **Same input, same DNA** | Rendering is seeded by the username plus the data, so a profile always looks the same until the person's GitHub activity changes. |
| **Explainable scores** | Every score links to a "How we calculated this" drawer. No black boxes, because students will share these on their CVs. |
| **Encouraging, never shaming** | Weak areas are shown as "dormant genes" with a growth plan. They are never framed as failures. |
| **Shareable by design** | Every screen can be screenshotted. Every profile has a pretty OG image, a downloadable card and a README badge. |

---

## 2. High-Level Architecture

```mermaid
flowchart LR
    subgraph Client["Browser (Next.js App)"]
        UI["React UI + 21st.dev components"]
        R3F["3D Helix (React Three Fiber)"]
        CARD["Card Exporter (html-to-image)"]
    end

    subgraph Edge["Vercel Edge / Serverless"]
        API["Route Handlers (REST + SSE)"]
        OG["OG Image + SVG Badge (Satori)"]
        RL["Rate Limiter"]
    end

    subgraph Workers["Worker Service (Railway / Fly.io)"]
        Q["BullMQ Job Queue"]
        ING["Ingestion Worker"]
        SCORE["Scoring Engine (pure TS package)"]
        POP["Population Stats Cron"]
    end

    subgraph Data["Data Layer"]
        PG[("PostgreSQL (Neon / Supabase)")]
        RD[("Redis (Upstash): cache, locks, queue, rate limits")]
        BLOB[("Object Storage: card PNGs")]
    end

    GH["GitHub GraphQL v4 + REST v3"]
    LLM["Gemini API (narrative only)"]

    UI --> API
    R3F --> UI
    API --> RL --> RD
    API --> Q
    Q --> ING --> GH
    ING --> SCORE --> PG
    SCORE --> LLM
    POP --> PG
    API --> PG
    API --> RD
    OG --> PG
    CARD --> BLOB
```

**Key idea:** the web tier stays thin and fast. All the heavy GitHub crawling happens in a **separate worker** because big profiles can take 20–90 seconds to analyze, which is longer than serverless functions are allowed to run. The browser watches progress live over **Server-Sent Events (SSE)**.

---

## 3. Tech Stack

### Frontend
| Concern | Choice | Why |
|---|---|---|
| Framework | **Next.js 15 (App Router) + TypeScript** | Mixes SSR, ISR and streaming. Built-in OG image support. Native home for shadcn and 21st.dev. |
| Styling | **Tailwind CSS v4 + shadcn/ui** | 21st.dev components are shadcn-registry based, so they drop straight in. |
| Component source | **21st.dev** (installed through the shadcn CLI) | Premium animated components (see §7). |
| Motion | **Motion (Framer Motion)** for UI, **GSAP + Lenis** for scroll storytelling | Motion handles micro-interactions. GSAP handles timeline and scroll choreography. |
| 3D | **React Three Fiber + drei + @react-three/postprocessing** | Instanced helix, bloom glow and raycast hover. |
| Charts | **Recharts** (shadcn charts) + **visx** for custom ones | Radar charts, rhythm heat-clocks, timelines. |
| State / Data | **TanStack Query** + **Zustand** (UI state such as hovered gene or battle mode) | Caching, SSE integration, simple global state. |
| Card export | **html-to-image** (client) + **Satori / `next/og`** (server) | Client exports a high-res PNG. Server makes the social preview image. |

### Backend
| Concern | Choice |
|---|---|
| API | Next.js Route Handlers (Node runtime for DB work, Edge for OG and badges) |
| Worker | Node service running **BullMQ** (alternative: **Inngest** if you want to stay fully serverless) |
| Database | **PostgreSQL** (Neon or Supabase) + **Drizzle ORM** |
| Cache / Queue / Locks | **Redis** (Upstash, or the Railway Redis plugin for BullMQ) |
| Auth | **Auth.js** with the **GitHub OAuth** provider (optional login: unlocks the leaderboard, private-safe refresh and higher API quota) |
| Email OTP (university verification) | Resend |
| LLM (optional) | **Gemini Flash** writes the friendly Improvement Plan text, *grounded on deterministic scores* |
| Hosting | Vercel (web) + Railway or Fly (worker + Redis) + Neon (Postgres) |
| Observability | Sentry (errors), PostHog (product analytics + funnels), Axiom/Logtail (logs) |

---

## 4. The Analysis Pipeline (Data In)

### 4.1 End-to-end sequence

```mermaid
sequenceDiagram
    participant U as User
    participant W as Web (Next.js)
    participant R as Redis
    participant Q as Queue
    participant K as Worker
    participant G as GitHub API
    participant D as Postgres

    U->>W: Enters "octocat"
    W->>R: Cached snapshot fresh (< 24h)?
    alt Cache hit
        R-->>W: Snapshot
        W-->>U: Instant dashboard
    else Cache miss
        W->>R: Acquire lock analyze:octocat
        W->>Q: Enqueue job
        W-->>U: jobId + open SSE stream
        K->>G: Stage 1 Profile + repos (GraphQL)
        K-->>U: progress "Extracting genome..."
        K->>G: Stage 2 Languages + contributions
        K->>G: Stage 3 Commit history sample (timestamps)
        K->>G: Stage 4 Repo trees + manifests + READMEs (top N)
        K->>G: Stage 5 PRs, reviews, external contributions
        K->>K: Score + build genotype + rarity
        K->>D: Save snapshot
        K->>R: Cache snapshot, release lock
        K-->>U: done, redirect to /u/octocat
    end
```

### 4.2 What to fetch and from where

Use **GraphQL v4 wherever you can**: one query replaces dozens of REST calls.

| Stage | Data | Source | Notes |
|---|---|---|---|
| 1. Profile | name, avatar, bio, createdAt, followers, company, location, orgs | GraphQL `user` | |
| 1. Repos | all owned public repos: name, isFork, stars, forks, createdAt, pushedAt, diskUsage, topics, license, primaryLanguage | GraphQL `user.repositories` (paginate 100 per page) | Mark forks separately. They count for interest but not authorship. |
| 2. Languages | bytes per language per repo | GraphQL `repository.languages(first: 20)` with `edges.size` | Gives the **Language Genome**. |
| 2. Contributions | yearly totals, contribution calendar, commits by repo, PR contributions, review contributions | GraphQL `contributionsCollection(from, to)`, one call **per year** since account creation | The calendar is daily only, with no hour of day. |
| 3. Commit timestamps | `authoredDate` of the user's commits | GraphQL `defaultBranchRef.target.history(author: {id})` | ⭐ `authoredDate` is a **GitTimestamp that keeps the author's original timezone offset**. That gives the *true local hour* needed for Night Owl detection. Sample up to ~1,500 commits spread across the top 30 repos. |
| 4. Complexity | file tree, folder depth | REST `GET /repos/{o}/{r}/git/trees/{sha}?recursive=1` | Only for the **top 15 repos** (ranked by size × recency × stars). This controls cost. |
| 4. Dependencies | `package.json`, `requirements.txt`, `pyproject.toml`, `pom.xml`, `go.mod`, `Cargo.toml`, `Gemfile`, `composer.json`, `pubspec.yaml` | GraphQL `object(expression: "HEAD:package.json")` | Parse the dependency list. This also tells **Learning Velocity** about tools (React, Docker, TensorFlow…). |
| 4. README | content | GraphQL `object(expression: "HEAD:README.md")` | Feeds the README quality score. |
| 4. Signals | CI (`.github/workflows`), tests folder, Dockerfile, license | Already in the tree | Maturity signals. |
| 5. Collaboration | PRs authored (state, base repo owner), reviews, issues, contributors count on own repos | GraphQL `user.pullRequests`, `contributionsCollection.pullRequestReviewContributions`, `repository.mentionableUsers` / REST contributors | "External PR" means the base repo owner is not the user. |

### 4.3 GitHub API budget strategy
- **Token used:** if the visitor is logged in with GitHub OAuth, use **their** token (5,000 points/hr for them). Otherwise use a **GitHub App installation token** owned by DevDNA.
- **Do not rotate pools of personal tokens to dodge limits.** That breaks GitHub's Terms of Service. Scale through caching and a GitHub App instead.
- **Cost guards:** stop paginating at sensible caps (300 repos, 1,500 commits, 15 trees). Mark the snapshot as `sampled: true` and say so in the UI.
- **Conditional requests:** store ETags for REST calls. A `304` reply does not count against the rate limit.
- **Incremental refresh:** on re-analysis, only fetch repos whose `pushedAt` is newer than the last snapshot.
- Read `X-RateLimit-Remaining` and GraphQL `rateLimit { cost remaining resetAt }`. When the budget runs low, the queue pauses itself and the UI shows *"High demand, you're #12 in line"*.

### 4.4 Normalized intermediate model ("Raw Genome")

The worker writes one normalized JSON document, `RawGenome`, before scoring. Think of it as an interface contract:

- `profile` → identity fields
- `repos[]` → per-repo facts (languages map, tree stats, deps list, readme stats, ci/test/docker flags, stars, forks, contributors, created/pushed dates, isFork)
- `commits[]` → `{ repo, localHour, weekday, date, additions?, deletions? }`
- `yearly[]` → `{ year, contributions, languagesSeen, depsSeen, prs, reviews }`
- `collab` → `{ externalPRs, externalPRsMerged, reviews, issues, orgs, uniqueCollaborators }`
- `meta` → `{ sampled, fetchedAt, apiCost, version }`

Scoring is a **pure function**: `RawGenome → DnaProfile`. That makes it unit-testable and lets you change the formulas and re-score every user without hitting GitHub again.

---

## 5. Scoring Engine (The Science)

Each **gene** ends with a 0–100 score. Raw values are turned into scores in two layers:
1. **Absolute curve** (log or sigmoid) so the score makes sense even with few users.
2. **Population percentile** once the population is big enough (> 2,000 profiles). Final score = 50% curve + 50% percentile, with more weight moving to the percentile as the population grows.

### 5.1 🧬 Language Genome
- **Bytes per language** summed over non-fork repos, **weighted by recency**: weight = 0.5^(yearsSinceLastPush / 2), a half-life of 2 years.
- Leave out noise languages (HTML, CSS, Jupyter Notebook, Makefile, Dockerfile, Shell) from the *dominance* calculation, but still display them. Keep this as a configurable list.
- **Diversity score** = normalized Shannon entropy:

$$
D = \frac{-\sum_i p_i \ln p_i}{\ln N}
$$

where $p_i$ is the share of language $i$ and $N$ is the number of languages with at least 1% share.
- **Output:** ordered list of `{ language, percent, color (GitHub Linguist color), firstSeenYear }` plus `diversity` and `dominantFamily` (Web, Systems, Data/ML, Mobile, Functional, …).

### 5.2 🕐 Commit Rhythm
Build a **7×24 matrix** of commits by local hour and weekday, plus a daily time series.

| Label | Rule (evaluate in order, most specific first) |
|---|---|
| 🦉 **Night Owl** | ≥ 40% of commits between 22:00 and 04:00 |
| 🌅 **Early Bird** | ≥ 35% of commits between 05:00 and 09:00 |
| ⚡ **Deadline Sprinter** | High burstiness: Gini of daily commits ≥ 0.75 **and** ≥ 30% of commits fall in a few short 2–3 day bursts |
| 🗓️ **Weekend Warrior** | ≥ 45% of commits on Saturday or Sunday |
| 🏃 **Streak Machine** | Longest streak ≥ 30 days **or** ≥ 60% of weeks active |
| 💼 **9-to-5 Engineer** | ≥ 55% on weekdays between 09:00 and 18:00 |
| 🌊 **Free Spirit** | Fallback: an even spread with no strong pattern |

- **Burstiness** B = (σ − μ) / (σ + μ) over inter-commit gaps. B is about 1 for bursty work and about −1 for very regular work.
- **Consistency score** (0–100) = weighted mix of active-weeks ratio, the inverse of burstiness, and the longest streak.
- The label is shown with a **confidence** value. If confidence is low, show the second label too: *"Night Owl × Weekend Warrior"*.

### 5.3 🚀 Learning Velocity Score (LVS)
"New things per year", where *things* means languages, frameworks/libraries (from manifests) and repo topics.

1. For every tech token, record `firstSeenYear` (the earliest repo creation date where it appears).
2. `newPerYear[y]` = the number of tokens first seen in year y. Weights: language 3, major framework 2, other dependency 0.5, topic 0.5.
3. LVS raw = a recency-weighted average over the last 3 active years (weights 0.5 / 0.3 / 0.2).
4. Convert it with a log curve, then a percentile.
5. **Bonus outputs** for the Evolution Timeline: a list of "mutations" per year (*"2023: + Rust, + Docker, + Tailwind"*).

The curated framework dictionary (around 300 entries such as react, next, django, pytorch…) lives in `packages/scoring/dictionaries`, so a random tiny dependency does not count as a big skill gain.

### 5.4 🏗️ Project Complexity Index (PCI)
**Per-repo score (0–100)**, a weighted sum of normalized features:

| Feature | Normalization | Weight |
|---|---|---|
| Source file count (excluding vendor, lock and build files) | log₁₀ curve, ~500 files = max | 20% |
| Max / average folder depth | capped at 6 | 10% |
| Dependency count | log curve | 15% |
| README quality (below) | 0–1 | 15% |
| Commit count on repo and active span (weeks) | log curve | 15% |
| Maturity flags: CI, tests, Dockerfile, license, releases | +points each | 15% |
| Community: stars, forks, contributors | log curve | 10% |

**README quality** = length (sweet spot 300–3,000 words) + number of headings + install/usage sections + images or GIFs + badges + code blocks + links. Each part is capped.

**Repo tiers:** 🧪 *Practice* (< 30) · 🔧 *Project* (30–65) · 🚀 *Product* (> 65)

**User-level PCI** = mean of the **top 5** repo scores × a breadth factor based on how many repos are Project tier or above. Using the top 5 means a pile of tutorial repos never pulls a student's score down.

### 5.5 🤝 Collaboration DNA
| Signal | Weight |
|---|---|
| External PRs merged (to repos you don't own) | 30% |
| PR reviews given | 15% |
| Unique collaborators on own repos | 15% |
| Stars + forks received (log) | 20% |
| Org memberships and org repo contributions | 10% |
| Issues opened or commented on others' repos | 10% |

Apply a log curve, then the percentile. Also output a **collaboration style**: *Lone Wolf*, *Team Player*, *Open-Source Contributor*, *Maintainer* (owns a repo with many outside contributors).

### 5.6 ⭐ Developer Score (headline number)
A weighted composite, shown with **0–1000 points** (it feels more game-like than 0–100):

$$
\text{DevScore} = 10 \times (0.25\,\text{PCI} + 0.20\,\text{LVS} + 0.20\,\text{Collab} + 0.15\,\text{Consistency} + 0.10\,\text{Diversity} + 0.10\,\text{Impact})
$$

*Impact* = log(stars + forks + followers), turned into a percentile.

Every score object stores `{ value, percentile, inputs, explanation[] }`, so the UI can show the "How we calculated this" drawer.

### 5.7 💎 Rarity Rating
Rarity answers: *"What % of DevDNA users share your exact gene combination?"*

1. **Genotype:** turn the profile into a discrete code, for example:
   `TS-PY | NIGHT_OWL | PCI:HIGH | LVS:MID | COLLAB:LOW | DIV:HIGH`
   - Top 2 language families (about 12 buckets)
   - Rhythm label (7 options)
   - Each score bucketed into LOW / MID / HIGH using population terciles
2. **Exact-match frequency:** `share = count(genotype) / totalProfiles`.
3. **Smoothing (cold start fix):** with small populations almost everyone is "unique", which feels fake. Use **Bayesian smoothing** with a prior from the product of independent marginal probabilities:

$$
\hat{p} = \frac{n_g + \alpha \cdot p_{\text{prior}}}{N + \alpha}
$$

where $p_{\text{prior}} = \prod_k P(\text{gene}_k)$ and α ≈ 500.
4. **Display:** *"Only 1.8% of developers share your DNA"* plus a tier badge:

| Tier | Share |
|---|---|
| ⚪ Common | > 15% |
| 🟢 Uncommon | 5–15% |
| 🔵 Rare | 1–5% |
| 🟣 Epic | 0.2–1% |
| 🟠 Legendary | < 0.2% |

5. **Population stats cron** (hourly): recompute marginals, terciles, percentile tables and genotype counts into a `population_stats` table, so lookups are O(1).
6. **Seeding:** before launch, pre-analyze about 3–5k profiles (yourselves, classmates, opted-in beta users, and well-known open-source developers through GitHub's search API within its limits). That way rarity and percentiles mean something on day one.

### 5.8 🏷️ Developer Archetype (the personality label)
`[Rhythm adjective] + [Language-family noun] + [Strength title]`, for example:
- 🦉 *"Nocturnal Full-Stack Architect"* (Night Owl, Web family, high PCI)
- ⚡ *"Sprinting Data Alchemist"* (Deadline Sprinter, Python/ML, high LVS)
- 🤝 *"Steady Systems Diplomat"* (Streak, Rust/C, high Collab)

Each archetype gets a short flavor-text line and an accent gradient that the card uses.

---

## 6. DNA Visual Encoding (The Art)

This is the signature visual, so it needs the most design care.

### 6.1 Encoding map

| Visual property | Data | Detail |
|---|---|---|
| **Vertical axis (bottom → top)** | **Time** | Bottom = first year on GitHub, top = today. The helix doubles as the **Evolution Timeline**. Year markers float beside the strand. |
| **Base pair (rung) color** | **Language** | Each rung's color is the language that was dominant in that time slice (Linguist colors, adjusted for the dark theme). The genome map legend shows percentages. |
| **Number of rungs per year** | **Activity volume** | More commits/contributions mean denser rungs (log scale, 4–24 rungs per year). |
| **Rung length / thickness** | **Project complexity** | Long, thick rungs come from Product-tier repos. Short, thin rungs come from practice repos. |
| **Twist rate (turns per year)** | **Learning velocity** | Years with many new techs twist tighter. Mutation years spark a small particle burst. |
| **Glow pulse** | **Commit rhythm** | The helix "breathes" with the user's 24h activity curve, pulsing brightest at their peak hour. Night Owls glow blue-violet, Early Birds glow warm amber. |
| **Cross-links / satellites** | **Collaboration** | Thin light filaments arc out to small "partner nodes" (orgs or repos they contributed to). More collaboration means more filaments. |
| **Floating particles** | **Stars & forks** | A starfield density around the strand. |
| **Strand material** | **Rarity tier** | Common = matte glass. Rare = iridescent. Legendary = holographic foil shader. |

### 6.2 Interaction
- **Hover a rung:** raycast hit, the rung scales up and an info card appears showing *"2023 · TypeScript · `devdna-web` (Product tier, PCI 78) · 142 commits"*.
- **Click a rung:** the camera tweens to it and the side panel scrolls to that year in the timeline.
- **Drag** rotates the helix (OrbitControls with limited polar angle). **Scroll** scrubs through time.
- **Legend chips** (languages) highlight only that language's rungs. Everything else dims to 15% opacity.
- **Battle mode:** two helices side by side. Each gene band flashes in the winner's color when you hover the comparison row.

### 6.3 Rendering approach
- **`InstancedMesh`** for rungs and backbone spheres: one draw call for 500+ elements.
- Backbone strands use a **TubeGeometry** along a helical `CatmullRomCurve3`. A custom shader material adds a fresnel rim, color gradient and rarity effect.
- **Postprocessing:** a subtle bloom plus a little chromatic aberration. Use `AdaptiveDpr` and `PerformanceMonitor` to cut effects on weak GPUs.
- **Deterministic seed:** hash(username) drives small randomness (phase offset, particle positions), so the helix always looks the same for a user.
- **Fallbacks:**
  - `prefers-reduced-motion`: a static helix with no auto-rotation and no pulse.
  - No WebGL or low-end mobile: an **SVG 2D helix** built from the same data (also used for the card and OG image).
  - **Accessible data table** behind a "View as table" toggle (screen readers).

---

## 7. Frontend: Pages, UX Flows & 21st.dev Components

### 7.1 Route map

| Route | Purpose | Rendering |
|---|---|---|
| `/` | Landing + username search | Static + client hero |
| `/sequencing/[jobId]` | Live analysis screen (SSE) | Client |
| `/u/[username]` | Full DNA dashboard (public, shareable) | **ISR** (revalidate on new snapshot) |
| `/u/[username]/card` | Card studio (choose theme or format, download, share) | Client |
| `/battle` → `/battle/[a]/vs/[b]` | DNA Battle | ISR, cached per pair |
| `/leaderboard` · `/leaderboard/[uniSlug]` | University leaderboards | ISR every 10 min |
| `/methodology` | How every score works (builds trust) | Static MDX |
| `/me` | Logged-in: claim university, privacy settings, refresh, delete | Client, auth required |
| `/api/og/[username]` · `/api/badge/[username].svg` | Social image and README badge | Edge |

### 7.2 User journey

```mermaid
flowchart TD
    A["Landing: living helix hero"] -->|types username| B{"Cached?"}
    B -->|yes| D["Dashboard /u/username"]
    B -->|no| C["Sequencing screen: live stages via SSE"]
    C -->|done, morph transition| D
    D --> E["Card Studio"]
    D --> F["Battle: challenge a friend"]
    D --> G["Improvement Plan"]
    D --> H["Login with GitHub: claim university"]
    H --> I["University Leaderboard"]
    E --> J["Download PNG / share to LinkedIn, X, README badge"]
    F --> J
```

### 7.3 Page-by-page design and 21st.dev component picks

> [!NOTE]
> These components come from the 21st.dev catalog (IDs included so you can find them fast). Install each one with `npx shadcn@latest add "https://21st.dev/r/<author>/<slug>"`. Treat them as **starting points**: restyle everything to the DevDNA tokens in §8 so the result feels like one product, not a collage.

#### 🏠 Landing (`/`)
**Layout:** a full-viewport hero. On the left: headline *"What's your Developer DNA?"*, the username input with a GitHub icon, and "Try: torvalds · gaearon · sindresorhus" chips. On the right: a slowly rotating **sample 3D helix**. Below the fold: a 3-step "How it works", a bento of features, a live counter (*"12,483 genomes sequenced"*), a leaderboard teaser and an FAQ.

| Section | 21st.dev component | Usage |
|---|---|---|
| Hero background | **hero anim 1** (pogotka, `24401`) silk WebGL shader *or* **Hero background** (athenasolutionscompany, `36492`) cursor-reactive mesh | Recolor to the DevDNA violet/cyan palette and keep it very subtle behind the helix. |
| Hero structure | **Hero Section with Animated Grid** (shadcnui-blocks, `27704`) | Announcement badge (*"New: DNA Battles ⚔️"*) + headline + CTA layout. |
| Cursor flair (desktop only) | **DNA Helix Cursor** (felix-au, `44778`) | On-brand double-helix cursor trail **inside the hero only**. Turn off for reduced motion. |
| Features | **Bento Grid** (kokonutd, `622`) or (manuarora700, `1197`) | 5 tiles: Helix · Genome Map · Rhythm · Rarity · Battle, each with a mini looping preview. |
| Live counter | **Number Ticker** (danielpetho, `20459`) | Genomes sequenced and universities ranked. |
| Leaderboard teaser | **First Place Leaderboard** (nayan_radadiya6, `6549`) | Top 3 universities as a podium. |
| Feature cards hover | **Card Spotlight** (manuarora700, `986`) | Cursor-tracked radial glow. |

#### 🧪 Sequencing screen (`/sequencing/[jobId]`)
This turns waiting into a show. Center: a **Helix Loader**. Below it: a stage stepper fed by SSE events. Each stage reveals a real teaser fact as it completes: *"Found 47 repos · 9 languages"*, *"Detected peak hour: 1 AM 🦉"*.

| Element | 21st.dev component |
|---|---|
| Center loader | **Helix Loader** (elements-, `19897`), "dna" variant, recolored |
| Stage progress | **Animated Progress Stepper** (shadcnspace, `28558`): spring line, traveling dot, icon→check morph |
| Fact reveals | Motion `AnimatePresence` + a typewriter or text-scramble effect |

Stages: `Fetching profile → Extracting genome → Reading commit rhythm → Measuring complexity → Mapping collaboration → Calculating rarity → Assembling helix`. When the job finishes, the loader helix **morphs** (shared layout animation) into the dashboard helix.

#### 🧬 Dashboard (`/u/[username]`): the main experience
**Layout (desktop):** a sticky left column (40%) holds the **3D helix**. The right column (60%) scrolls through the sections. Scrolling the right side scrubs the helix camera through time (GSAP ScrollTrigger + Lenis).

**Layout (mobile):** the helix sits at the top at 50vh, then collapses to a mini strand sticky in the header while sections scroll below.

Section order:
1. **Identity header:** avatar, name, archetype title with a gradient, rarity badge, DevScore odometer, and buttons for *Share card* / *Battle me* / *Refresh*.
2. **Score bento:** six gene cards (PCI, LVS, Collab, Consistency, Diversity, Impact), each with its number, percentile ring and an info button that opens the calculation drawer.
3. **Language Genome Map:** a segmented genome bar (like a chromosome band) + legend chips + a donut. Hovering a chip highlights the helix.
4. **Commit Rhythm:** a **24h radial "heat clock"** (custom visx), a weekday bar chart, the contribution calendar, and the rhythm label with confidence.
5. **Skill radar:** the six genes on a radar chart, with an option to overlay the "average CS student" or "your university average".
6. **Top Projects:** repo cards with tier badges, PCI score, the stack chips detected from manifests, and README quality.
7. **Evolution Timeline:** a year-by-year scroll. Each year shows new languages and tools ("mutations"), the top repo, and a contribution count.
8. **Rarity deep-dive:** your genotype code, a visual of "1 in X developers", and the genes that make you rare.
9. **Improvement Plan:** "Dormant genes" with 3–5 personalized quests (see §14).
10. **Footer CTA:** Battle a friend · Get your card · Join your university leaderboard.

| Section | 21st.dev component | Notes |
|---|---|---|
| DevScore | **Number Ticker** (danielpetho, `20459`) or **Animated Number** (ikascom, `44926`) | Counts up to the score when it scrolls into view. |
| Rarity badge | **Animated Border** (kevingirelli, `35188`) | Glowing light travels around the badge. Speed and color depend on tier. |
| Score bento | **Stats Bento** (uilayout.contact, `25311`) + **Spotlight Card** (jahed, `2487`) | Mixed-size cards, hue tied to each gene color. |
| Skill radar | **Radar Chart** (arihantcodes, `29837`): animated, two series, glow | The 2-series support also powers Battle mode. |
| Contribution calendar | **GitHub Activity Grid** (wensity, `31352`) or **Activity Heatmap Calendar** (dhxwhy, `36571`) | dhxwhy's version **morphs squares into weekday/month bars**, which fits the rhythm story perfectly. |
| Evolution Timeline | **Scroll animated timeline** (ibrandify, `35029`) for vertical, or **Product Timeline** (hyperiux, `26930`) for horizontal GSAP + Lenis | Each milestone shows mutation chips. |
| Repo cards | **3D tilt card** (avanishverma4, `8426`) | Subtle tilt only, max 6°. |
| Calculation drawer | shadcn **Sheet** + **Accordion** | "Inputs → formula → result" explanation. |
| Tooltips / hovercards | shadcn **HoverCard** + **Tooltip** | Used for helix rungs and chips. |

#### ⚔️ DNA Battle (`/battle/[a]/vs/[b]`)
**Layout:** a split screen with a glowing vertical "VS" seam in the middle. Two helices face each other (mirrored). Below them is a **category-by-category reveal**: each row (Languages, Complexity, Velocity, Collaboration, Consistency, Rarity) animates in one after another. Bars fill toward the center, and the winner's side lights up in their color. At the end comes a **final verdict** card (*"@alice wins 4–2 · Complementary DNA: 73% compatible, you'd make a great hackathon duo"*).

| Element | 21st.dev component |
|---|---|
| Overlay radar | **Radar Chart** (arihantcodes, `29837`), two series |
| Category rows | **Rank Bars** (eugeneshilow, `29452`) adapted to a diverging, center-out layout |
| Winner rows | **Us vs Them Comparison** (olewandowski1, `21217`) structure, restyled as ✔ per category |
| Optional reveal | **Compare Slider** (diceui, `20284`) to drag between the two helix renders |

Fun extra: a **"DNA Compatibility %"** score (how well the two skill sets complement each other) makes battles collaborative instead of only competitive.

#### 🪪 Card Studio (`/u/[username]/card`)
A **Spotify Wrapped-style card** in three formats: **Story 1080×1920**, **Post 1080×1350** and **LinkedIn/OG 1200×627**.

Card content: the 2D helix (SVG), archetype title, DevScore, rarity tier, top 3 languages with %, rhythm label + peak hour, best repo, a QR code or short link (`devdna.dev/u/name`) and university if claimed.

| Element | 21st.dev component |
|---|---|
| Interactive preview | **Holo Card** (kedhareswer, `27319`): WebGL2 diffraction foil, 4 finishes, flip, keyboard support. Use the finish to show **rarity tier** (Legendary = full foil). |
| Alternative | **HolographicCard** (dhileepkumargm, `9217`) for a lighter, CSS-only version |
| Theme picker | shadcn **ToggleGroup** with themes: *Helix Dark*, *Wrapped Gradient*, *Terminal Green*, *Paper Light* |

The interactive card is only a **preview**. The **export** uses a flat, static DOM version of the card (no WebGL), because WebGL can't be reliably captured as an image.

#### 🏆 Leaderboard (`/leaderboard`, `/leaderboard/[uni]`)
- Top: a podium for the top 3 universities (by average DevScore of their top 25 students, so big schools don't win just by size).
- University page: a student ranking table with filters for **overall / per gene / per language / graduation year**, a "You are here" sticky row, and weekly rank movement arrows.

| Element | 21st.dev component |
|---|---|
| Podium | **First Place Leaderboard** (nayan_radadiya6, `6549`) |
| Ranking table | **Leaderboard Table** (arihantcodes, `30672`): medals, avatars, streaks, weekly movement |
| Search universities | shadcn **Command** (combobox) |

---

## 8. Design System

> [!NOTE]
> The local UI/UX design database could not be queried because Python is not installed on this machine. The direction below is based on general best practices for dark, data-heavy creative products, not on a database match.

### 8.1 Aesthetic direction: *"Bioluminescent Lab"*
A dark, deep-space laboratory look. Glowing data floats in darkness, accented with soft glass panels and thin luminous lines. Think *scientific instrument meets Spotify Wrapped*. Use glassmorphism **only** on floating panels (tooltips, drawers), never on every card.

### 8.2 Color tokens (semantic)

| Token | Value | Use |
|---|---|---|
| `--bg` | `#07070D` | Page background (near-black with a blue tint) |
| `--surface` | `#0F0F1A` | Cards |
| `--surface-2` | `#161626` | Raised or hover state |
| `--border` | `rgba(255,255,255,0.08)` | Hairlines |
| `--text` | `#EDEDF5` | Primary text (contrast > 15:1) |
| `--text-muted` | `#9A9AB5` | Secondary text (≥ 4.5:1 on surface) |
| `--primary` | `#8B5CF6` (violet) | Brand, CTAs, Strand A |
| `--accent` | `#22D3EE` (cyan) | Strand B, highlights, links |
| `--plasma` | `#F472B6` (pink) | Mutations, rarity sparkles |
| `--success / --warn / --danger` | `#34D399 / #FBBF24 / #F87171` | States |
| **Gene colors** | PCI `#8B5CF6` · LVS `#22D3EE` · Collab `#34D399` · Consistency `#FBBF24` · Diversity `#F472B6` · Impact `#60A5FA` | Used consistently everywhere (bento, radar, battle) |
| **Rarity colors** | Common `#A1A1AA` · Uncommon `#4ADE80` · Rare `#60A5FA` · Epic `#C084FC` · Legendary `#FB923C` → gold gradient | Badges, card foil |
| **Language colors** | GitHub Linguist colors, **lightened by ~12%** for dark-background contrast | Genome |

Signature gradient: `linear-gradient(135deg, #8B5CF6 0%, #22D3EE 100%)` for the brand, the helix backbone and the CTA hover.

### 8.3 Typography
| Role | Font | Notes |
|---|---|---|
| Display / headings | **Space Grotesk** (600–700) | Techy and geometric, with personality |
| Body / UI | **Inter** (400–500) | Highly readable at 14–16px |
| Data / numbers / genotype codes | **JetBrains Mono** (tabular numerals) | Lab-instrument feel. Numbers don't jitter while ticking. |

Scale: 12 / 14 / 16 / 20 / 24 / 32 / 48 / 72 (the hero only). Body line-height 1.5, headings 1.1.

### 8.4 Spacing, radius, elevation
- 4px base grid: 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96.
- Radius: 8 (inputs), 16 (cards), 24 (hero panels), full (chips).
- Elevation comes from **glow, not shadow**: `0 0 0 1px var(--border), 0 0 40px -12px <gene color @ 40%>`.

### 8.5 Motion tokens
| Token | Value | Use |
|---|---|---|
| `fast` | 150ms ease-out | Hover, press |
| `base` | 250ms `cubic-bezier(.2,.8,.2,1)` | Panels, tooltips |
| `slow` | 600ms spring (stiffness 120, damping 20) | Section reveals |
| `cinematic` | 1.2–2s GSAP timeline | Sequencing → dashboard morph, battle reveals |
| Stagger | 40–60ms | Lists, chips, bento |

Rules: exits are faster than entrances. Only animate transform and opacity. Respect `prefers-reduced-motion` everywhere (turn off auto-rotate, pulse and parallax, and keep simple fades). Avoid more than one "hero" animation on screen at once.

### 8.6 Accessibility checklist
- Never use color alone: language rungs also get **labels on hover**, the legend has text percentages, and battle winners show ✔ icons as well as color.
- Keyboard: helix rungs can be reached with arrow keys (a focus ring on the rung plus an `aria-live` announcement). The card and holo components keep their keyboard flip.
- All icon buttons have `aria-label`. Text contrast is ≥ 4.5:1. Touch targets are ≥ 44px.
- The "View as table" alternative is available for every chart.

---

## 9. Data Model

```mermaid
erDiagram
    DEVELOPER ||--o{ SNAPSHOT : has
    SNAPSHOT ||--o{ REPO_STAT : contains
    SNAPSHOT ||--|| SCORE_SET : produces
    DEVELOPER ||--o| ACCOUNT : "claimed by"
    ACCOUNT ||--o| UNIVERSITY_MEMBERSHIP : has
    UNIVERSITY ||--o{ UNIVERSITY_MEMBERSHIP : includes
    DEVELOPER ||--o{ BATTLE : "participates"
    GENOTYPE_COUNT }o--|| POPULATION_STATS : "aggregated in"

    DEVELOPER {
        bigint github_id PK
        string login
        string name
        string avatar_url
        timestamp gh_created_at
        uuid latest_snapshot_id
        bool opted_out
    }
    SNAPSHOT {
        uuid id PK
        bigint github_id FK
        int scoring_version
        jsonb raw_genome
        jsonb dna_render_data
        bool sampled
        int api_cost
        timestamp created_at
    }
    SCORE_SET {
        uuid snapshot_id PK
        int dev_score
        float pci
        float lvs
        float collab
        float consistency
        float diversity
        float impact
        string rhythm_label
        string archetype
        string genotype
        float rarity_share
        string rarity_tier
        jsonb languages
        jsonb explanations
        jsonb improvement_plan
    }
    REPO_STAT {
        uuid id PK
        uuid snapshot_id FK
        string name
        float pci
        string tier
        jsonb languages
        jsonb stack
        float readme_quality
        int stars
    }
    ACCOUNT {
        uuid id PK
        bigint github_id FK
        string email
        jsonb privacy_settings
    }
    UNIVERSITY {
        uuid id PK
        string slug
        string name
        string country
        string[] email_domains
    }
    UNIVERSITY_MEMBERSHIP {
        uuid account_id FK
        uuid university_id FK
        int grad_year
        bool verified
        timestamp verified_at
    }
    BATTLE {
        uuid id PK
        bigint a_github_id
        bigint b_github_id
        jsonb result
        timestamp created_at
    }
    POPULATION_STATS {
        int scoring_version PK
        jsonb percentile_tables
        jsonb marginals
        jsonb terciles
        int total_profiles
        timestamp computed_at
    }
    GENOTYPE_COUNT {
        string genotype PK
        int count
    }
```

**Notes**
- Key on **`github_id`**, not `login`, because usernames can change. Keep a `login → github_id` lookup in Redis.
- `scoring_version` lets you improve the formulas later and **re-score from `raw_genome` without calling GitHub again**.
- `dna_render_data` is the pre-computed, compact JSON the helix needs (rungs, colors, lengths, years), so the client doesn't recalculate it.
- Leaderboard query: a **materialized view** `leaderboard_university`, refreshed every 10 minutes.

---

## 10. API Design

| Method | Endpoint | Purpose | Auth | Cache |
|---|---|---|---|---|
| `POST` | `/api/analyze` `{ username, force? }` | Start or reuse an analysis. Returns `{ status: "ready" \| "queued", jobId?, username }` | none (rate-limited) | lock + dedupe |
| `GET` | `/api/analyze/[jobId]/stream` | **SSE** stage events: `{ stage, progress, teaser }` and then `done` | none | none |
| `GET` | `/api/profile/[username]` | Latest `DnaProfile` (scores, render data, plan) | none | Redis 24h + CDN `s-maxage` |
| `GET` | `/api/profile/[username]/history` | Snapshot list for "growth since last time" | none | 1h |
| `GET` | `/api/battle?a=&b=` | Comparison result (analyzes either user if missing) | none | pair cache 24h |
| `GET` | `/api/leaderboard?uni=&gene=&lang=&year=&cursor=` | Paginated ranking | none | 10 min |
| `GET` | `/api/universities?q=` | University search | none | 1 day |
| `POST` | `/api/me/university` `{ universityId, email, gradYear }` | Start verification (sends OTP) | GitHub login | none |
| `POST` | `/api/me/university/verify` `{ code }` | Confirm membership | GitHub login | none |
| `PATCH` | `/api/me/privacy` | Hide from leaderboard, hide rarity, etc. | GitHub login | none |
| `DELETE` | `/api/me` | Delete all data plus an opt-out flag | GitHub login | purge |
| `GET` | `/api/og/[username]` | 1200×630 PNG for social previews | none | CDN 1 day |
| `GET` | `/api/badge/[username].svg?style=` | README badge (score + rarity + mini helix) | none | CDN 6h |

**Error contract:** `{ error: { code: "USER_NOT_FOUND" | "RATE_LIMITED" | "GITHUB_UNAVAILABLE" | "OPTED_OUT" | "EMPTY_PROFILE", message, retryAfter? } }`. Every code has its own friendly illustrated empty state in the UI (for example, an "empty petri dish" for users with no public repos).

---

## 11. Caching, Rate Limits & Jobs

| Layer | Strategy |
|---|---|
| **Profile cache** | Redis `profile:{github_id}`, TTL 24h, then stale-while-revalidate: serve the old data instantly and refresh in the background. |
| **Page cache** | `/u/[username]` uses ISR. The worker calls `revalidatePath` when a new snapshot lands. |
| **Job dedupe** | Redis `SET lock:analyze:{login} NX EX 300`. If 50 people search the same viral user at once, only one job runs and everyone subscribes to the same SSE channel. |
| **Refresh cooldown** | Manual refresh at most once per 6h per profile (once per hour for the profile owner when logged in). |
| **Rate limiting** | Upstash Ratelimit: 10 analyses per hour per IP when anonymous, 30 when logged in. Read endpoints are generous. |
| **Queue priorities** | `high`: logged-in owner refresh. `normal`: new searches. `low`: battle opponent auto-analysis, seeding, re-score jobs. |
| **Retries** | Exponential backoff for GitHub 5xx and secondary rate limits (honor `Retry-After`). After 3 failures, save a **partial snapshot** and flag the missing genes as "unsequenced". |
| **Progress transport** | The worker publishes to Redis pub/sub channel `job:{id}`, and the SSE route relays it to the browser. |

---

## 12. Sharing System (Cards, OG, Badges)

```mermaid
flowchart LR
    S["DnaProfile + dna_render_data"] --> A["Client Card DOM (static SVG helix)"]
    S --> B["Satori / next-og (Edge)"]
    S --> C["SVG Badge renderer (Edge)"]
    A -->|html-to-image at 2x| P["PNG download (Story / Post / LinkedIn)"]
    B --> O["OG meta image for /u/username and /battle"]
    C --> R["README embed via markdown snippet"]
    O --> L["Rich previews on LinkedIn, X, WhatsApp, Discord"]
```

- **One-click share:** use the native **Web Share API** on mobile (it can share the PNG file directly). On desktop, use intent URLs (LinkedIn `shareArticle`, X `intent/tweet`) with prefilled text such as *"I'm a 🦉 Nocturnal Full-Stack Architect, Rare DNA (top 2.1%). What's yours? devdna.dev/u/me"*. The OG image makes the post look great automatically.
- **LinkedIn tip:** LinkedIn can't attach images through a URL intent, so the flow is: (1) download the PNG, (2) open LinkedIn's post composer, (3) show a little guide toast. The profile link alone still produces a rich OG preview.
- **README badge:** a "Copy Markdown" button gives `[![DevDNA](https://devdna.dev/api/badge/name.svg)](https://devdna.dev/u/name)`. Offer styles: `compact`, `full` (mini helix + 3 stats) and `strand` (animated SVG helix only).
- **CV mode:** a print-friendly, light-theme card variant with a QR code.

---

## 13. University Leaderboard

### 13.1 Joining flow
1. Log in with GitHub (Auth.js). This proves you own the GitHub account.
2. Pick your university from a searchable list (seeded from the open **Hipo `university-domains-list`** dataset: name, country and email domains).
3. Verify with a **university email OTP**: the email domain must match the university's domains. *Fallback:* manual review using a student ID upload. Store a verified flag, not the document.
4. Choose graduation year and visibility (public, or only visible to verified peers).

### 13.2 Ranking rules
- **Student ranking:** DevScore, with filters per gene, language and graduation year.
- **University ranking:** average DevScore of the **top 25 verified students** (with a minimum of 10 students to appear). That keeps it fair between big and small schools.
- **Anti-gaming:**
  - Commit spam (thousands of tiny same-day commits) is damped because PCI is top-k based and Consistency uses weekly activity, not raw commit counts.
  - Repos with a single giant initial commit (copy-paste uploads) get a lower "authorship confidence".
  - Forks don't count toward complexity.
  - Anomaly flag: a sudden DevScore jump of more than 200 points in a week goes to manual review.
- **Weekly rank movement** comes from a weekly snapshot of the leaderboard view.

---

## 14. Improvement Plan Engine

A **hybrid** approach: deterministic rules decide *what* to suggest, and the LLM (optional) only decides *how to say it*.

1. **Find dormant genes:** the 2–3 lowest-percentile genes, plus pattern rules, for example:
   - Collab < 30th percentile → *"Make your first external PR: here are 3 'good first issue' repos in **TypeScript** (your top language)"*. These come from the GitHub search API, cached per language.
   - Average README quality < 0.4 → *"Upgrade the README on `project-x` (your highest-PCI repo): add Install, Usage and a screenshot GIF"*.
   - No CI in any repo → *"Add a GitHub Actions test workflow to `project-x`"*.
   - LVS low → *"Learn one adjacent tech: you know React, so try Next.js or React Native"*. This uses an **adjacency graph** in the tech dictionary.
   - Consistency low or burstiness high → *"Try a 30-day 'one meaningful commit a week' streak"*.
   - Diversity very low → *"Build one small project in a different language family"*.
2. **Quest format:** each suggestion becomes a "quest" with `{ gene, title, why, steps[], estimatedEffort, expectedScoreGain }`. Showing *"+40 DevScore"* gives people a reason to come back and re-sequence.
3. **LLM narrative (optional):** send Gemini Flash **only the structured scores and quests** (never raw code) and ask it to write a warm 3-sentence summary. Cache it per snapshot. If the LLM is down, use template text.
4. **Progress loop:** on re-analysis, show *"Since last time: Collab +18, new mutation: Docker 🧬"*. This is the retention hook.

---

## 15. Security, Privacy & Ethics

| Area | Decision |
|---|---|
| **Data scope** | Public GitHub data only. Never request repo scopes that grant private access. The OAuth scope is `read:user` (and `user:email` only when needed). |
| **Tokens** | OAuth tokens are encrypted at rest (AES-GCM, key in a secrets manager) and used only for that user's own analyses. The GitHub App private key lives only in the worker environment. |
| **Opt-out** | Anyone can block their username from being analyzed (`opted_out = true`) after GitHub login. It is respected everywhere, including battles, the leaderboard and OG images. |
| **Right to delete** | `DELETE /api/me` removes snapshots, memberships and cards, and purges caches and the CDN. |
| **University emails** | Stored hashed after verification. Only the domain and verified flag are kept. |
| **Abuse** | Rate limits, bot protection on analyze (Vercel BotID or Cloudflare Turnstile, solved by real users), and input validation (GitHub username regex: `^[a-zA-Z0-9-]{1,39}$`). |
| **Framing** | A clear disclaimer: *"DevDNA measures public GitHub activity, not your worth as an engineer. Private work, school projects and jobs aren't visible here."* Shown on the methodology page and in the card footer. |
| **Bias awareness** | Night-owl or weekend labels are descriptive, never scored as good or bad. Rhythm affects only Consistency, not timing. |
| **Compliance** | Follow the GitHub API Terms (no token pooling, respect rate limits, attribution). Provide a privacy policy and a cookie-light analytics setup (PostHog without cookies, or with consent). |

---

## 16. Performance Budget

| Metric | Target | How |
|---|---|---|
| LCP (landing) | < 2.0s | The hero text is server-rendered. The 3D helix loads **lazily after first paint** (`next/dynamic`, `ssr: false`) with a static SVG helix placeholder of the same shape, so there is no layout shift. |
| JS on first load | < 180 KB gzip (excluding 3D chunk) | three.js and R3F live in a separate chunk, loaded only when the helix enters the viewport. |
| 3D frame rate | 60fps desktop, ≥ 30fps mid-range mobile | Instancing, `PerformanceMonitor` turns bloom off when FPS drops, DPR capped at 1.5 on mobile, rendering paused when off-screen (`frameloop="demand"` when idle). |
| Cached profile TTFB | < 200ms | ISR + Redis. |
| CLS | < 0.05 | Reserve space for every chart and helix. Use skeletons that match the final layout. |
| Fonts | `next/font` with subsetting and `display: swap` | |

---

## 17. Project Structure

A Turborepo monorepo. The scoring logic is shared between the worker, the API and tests.

```
devdna/
├── apps/
│   ├── web/                      # Next.js 15 app
│   │   ├── app/
│   │   │   ├── (marketing)/      # landing, methodology
│   │   │   ├── sequencing/[jobId]/
│   │   │   ├── u/[username]/     # dashboard + card studio
│   │   │   ├── battle/
│   │   │   ├── leaderboard/
│   │   │   ├── me/
│   │   │   └── api/              # route handlers (analyze, profile, og, badge…)
│   │   ├── components/
│   │   │   ├── ui/               # shadcn + 21st.dev installs (restyled)
│   │   │   ├── helix/            # R3F scene, rung instances, shaders, SVG fallback
│   │   │   ├── dashboard/        # gene cards, genome map, rhythm clock, timeline
│   │   │   ├── battle/
│   │   │   └── card/             # card templates (export-safe, no WebGL)
│   │   ├── lib/                  # api client, sse hook, motion presets
│   │   └── styles/tokens.css     # design tokens from §8
│   └── worker/                   # BullMQ worker service
│       ├── jobs/                 # analyze, rescore, population-stats, seed
│       └── github/               # GraphQL queries, REST helpers, budget manager
├── packages/
│   ├── scoring/                  # PURE: RawGenome → DnaProfile (+ unit tests)
│   │   ├── genes/                # language, rhythm, lvs, pci, collab, rarity
│   │   ├── archetype/
│   │   ├── plan/                 # improvement rules
│   │   └── dictionaries/         # frameworks, tech adjacency, noise languages
│   ├── dna-render/               # DnaProfile → dna_render_data (shared by 3D, SVG, OG)
│   ├── db/                       # Drizzle schema + migrations
│   └── types/                    # shared TS types (RawGenome, DnaProfile, events)
└── turbo.json
```

**Golden rule:** `packages/scoring` and `packages/dna-render` must have **no I/O at all**. They are pure functions, which makes them easy to test with fixture profiles (create about 20 fixture users covering edge cases: empty, fork-only, mega open-source maintainer, single-language student, bot-like committer).

---

## 18. Build Roadmap

```mermaid
flowchart LR
    P0["Phase 0 · Week 1: Foundations"] --> P1["Phase 1 · Weeks 2-4: MVP"]
    P1 --> P2["Phase 2 · Weeks 5-6: Viral Layer"]
    P2 --> P3["Phase 3 · Weeks 7-8: Community"]
    P3 --> P4["Phase 4: Polish and Scale"]
```

| Phase | Deliverables | Done when |
|---|---|---|
| **0. Foundations** | Monorepo, design tokens, shadcn + chosen 21st.dev components installed and restyled, DB schema, GitHub App created, fixture profiles | The Storybook-style `/lab` page shows every restyled component in the DevDNA theme |
| **1. MVP** (your Core Features) | Ingestion worker (stages 1–4), Language Genome, Commit Rhythm, LVS, PCI, the 3D helix with hover, the dashboard, the sequencing screen with SSE | Typing any username gives a correct, beautiful dashboard in < 60s, and in < 1s from cache |
| **2. Viral Layer** | Collaboration DNA, DevScore, archetypes, Evolution Timeline, Card Studio + OG + badge, **DNA Battle** | A shared link shows a rich preview, and the card downloads in 3 formats |
| **3. Community** | Population stats + **Rarity**, GitHub login, university verification, **Leaderboard**, Improvement Plan (rules first, then LLM narrative) | Rarity is stable with ≥ 3k seeded profiles, and the leaderboard is live for at least one university (yours!) |
| **4. Polish & Scale** | Accessibility pass, mobile performance tuning, re-analysis "growth" diffs, PostHog funnels, anti-gaming review | Lighthouse ≥ 90 on mobile, and passes the a11y checklist |

---

## 19. Risks & Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| GitHub rate limits during a viral spike | Long queues | 24h cache, job dedupe, GitHub App token, OAuth-user tokens, a queue position shown in the UI, sampling caps |
| Commit timestamps are wrong (bad machine clocks, rebases, imported repos) | Wrong rhythm label | Use `authoredDate` with its offset, drop outliers, require ≥ 50 commits before labeling (otherwise show "Not enough data yet 🧫"), show confidence |
| Rarity feels fake with few users | Loss of trust | Bayesian smoothing, pre-seeding, a *"based on N developers"* footnote |
| Scores feel unfair to students | Negative sentiment | Top-k PCI, encouraging copy, a transparent methodology page, a percentile comparison vs. "students" cohort (account age < 4 years) |
| 3D is heavy on low-end phones | Bounce | SVG fallback, adaptive quality, lazy loading |
| 21st.dev components look inconsistent together | Generic "template" feel | Restyle everything through shared tokens, build the `/lab` page first, keep only 1–2 hero-level effects per screen |
| Gaming the leaderboard | Ranking loses credibility | Authorship confidence, top-k aggregation, anomaly review, verified-only rankings |
| Usernames change or get deleted | Broken links | Key on `github_id`, redirect old login → new, show a friendly 404 "This genome has gone extinct 🦕" |

---

### Appendix A: Quick reference of chosen 21st.dev components

| Purpose | Component | Author | ID |
|---|---|---|---|
| Hero shader background | hero anim 1 (Silk) | pogotka | 24401 |
| Hero shader (cursor-reactive) | Hero background (Mesh drift) | athenasolutionscompany | 36492 |
| Hero layout | Hero Section with Animated Grid | shadcnui-blocks | 27704 |
| Helix cursor trail | DNA Helix Cursor | felix-au | 44778 |
| Sequencing loader | Helix Loader | elements- | 19897 |
| Stage stepper | Animated Progress Stepper | shadcnspace | 28558 |
| Feature / score bento | Bento Grid · Stats Bento | kokonutd · uilayout.contact | 622 · 25311 |
| Glow cards | Card Spotlight · Spotlight Card | manuarora700 · jahed | 986 · 2487 |
| Rarity border glow | Animated Border | kevingirelli | 35188 |
| Score counters | Number Ticker · Animated Number | danielpetho · ikascom | 20459 · 44926 |
| Skill radar / battle radar | Radar Chart (2-series, glow) | arihantcodes | 29837 |
| Contribution calendar | Activity Heatmap Calendar · GitHub Activity Grid | dhxwhy · wensity | 36571 · 31352 |
| Evolution timeline | Scroll animated timeline · Product Timeline | ibrandify · hyperiux | 35029 · 26930 |
| Repo cards | 3D tilt card | avanishverma4 | 8426 |
| Shareable card preview | Holo Card (WebGL2 foil) · HolographicCard | kedhareswer · dhileepkumargm | 27319 · 9217 |
| Battle bars | Rank Bars | eugeneshilow | 29452 |
| Battle verdict layout | Us vs Them Comparison | olewandowski1 | 21217 |
| Leaderboard | Leaderboard Table · First Place Leaderboard | arihantcodes · nayan_radadiya6 | 30672 · 6549 |

> [!TIP]
> Before buying or installing many components, build the **`/lab` page** (Phase 0) with just the hero shader, Helix Loader, Radar Chart and Holo Card. If those four feel cohesive in your theme, the rest of the product will too.
