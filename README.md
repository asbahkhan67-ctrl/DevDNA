# 🧬 DevDNA

> **Turn any GitHub profile into an interactive 3D DNA helix.**

DevDNA analyzes public GitHub activity—languages, commit habits, project depth, and teamwork—and turns it into a unique 3D DNA model, a 0–1000 Developer Score, a coding personality, and a shareable profile card.

**Built by:** Muhammad Asbah Khan (`BCS-F24-E01`) · **Supervisor:** Sir Shahzeb Iqbal  
**University of Mianwali** · BS Computer Science (5th Semester)

---

## Tech Stack

| Area | Tools Used | What It Does |
|---|---|---|
| **Frontend** (`client/`) | React, TypeScript, Vite, Tailwind CSS | Builds the website interface and keeps it fast and responsive |
| **3D & Motion** | Three.js, GSAP, Motion | Renders the interactive 3D DNA helix and smooth page animations |
| **Charts & UI** | Recharts, Lucide Icons, 21st.dev UI components | Powers radar charts, commit heatmaps, leaderboards, and holographic cards |
| **Backend** (`server/`) | Node.js, Express, MongoDB | Fetches public GitHub data, stores profiles, and handles accounts & rankings |
| **Scoring Logic** (`shared/`) | TypeScript, Vitest | Calculates scores, coding habits, rarity ratings, and runs automated tests |

---

## Progress & Roadmap

### Built So Far
- [x] **Phase 1 — Setup & 3D DNA Engine:** Project structure, visual theme, interactive 3D DNA strand (click genes to inspect, X-Ray view, smooth transitions), plus a 2D SVG fallback.
- [x] **Phase 2 — Scoring Engine & Tests:** Core logic for language diversity, coding rhythm, learning velocity, project complexity, collaboration, developer score, rarity, and DNA battles (with unit tests).
- [x] **UI Component Vault (10/10):** All custom interactive UI components ready (holographic share card, DNA loader, progress stepper, radar chart, commit heatmap, tilt cards, leaderboard table, and battle compare slider).

### Where We're Heading Next
- [ ] **Phase 3 — Live Backend & GitHub Data:** Connect MongoDB and pull live public profile stats from GitHub.
- [ ] **Phase 4 — Landing Page & Sequencing Screen:** Build the interactive hero section and live DNA generation screen.
- [ ] **Phase 5 — Full Developer Dashboard:** Bring together the sticky 3D DNA, score breakdowns, heatmaps, top repos, and year-by-year timeline.
- [ ] **Phase 6 — DNA Battles, Share Cards & Tips:** Side-by-side developer battles, downloadable PNG share cards, GitHub README badges, and improvement suggestions.
- [ ] **Phase 7 — Accounts & University Leaderboards:** User accounts and campus/global rankings (starting with University of Mianwali).
- [ ] **Phase 8 — Final Polish & Launch:** Performance tuning, mobile polish, and live deployment.

---

## Run Locally

Requires **Node.js 20+**.

```bash
# 1. Install dependencies
npm install

# 2. Start the app (client on :5173, server on :5000)
npm run dev

# 3. Run tests and verify build
npm test
npm run build
```

> **Note:** Live GitHub and database features (Phase 3) will use environment variables listed in [`.env.example`](./.env.example).
