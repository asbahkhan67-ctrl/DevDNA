# 🧬 DevDNA

> **Turn any GitHub profile into an interactive 3D DNA model.**

## What Is DevDNA?

DevDNA is a web app that reads public GitHub activity—programming languages, commit habits, projects, and teamwork—and turns it into a unique **3D DNA strand**, a **0–1000 Developer Score**, a coding personality, and a shareable profile card.

**Built by:** Muhammad Asbah Khan (`BCS-F24-E01`) · **Supervisor:** Sir Shahzeb Iqbal  
**University of Mianwali** · BS Computer Science (5th Semester)

---

## Features

### Built So Far
- **Live 3D Hero & Smoked-Glass DNA Model:** Full-bleed interactive 3D smoked-glass DNA with Wide Sweep & Macro Dive camera views, sharp programming language rings, X-Ray split view, and a 2D backup view.
- **Digital Code-Scanner Screen:** Live 3D rotating cyan/orange code-helix tunnel with 7 progress stages and friendly error recovery screens.
- **Full Developer Profile Dashboard (`/u/:username`):** Sticky 3D DNA paired with 6 explainable gene cards ("How We Calculated This" formula drawer), glowing benchmark radar chart, interactive language chromosome map, 24-hour coding rhythm clock, 52-week heatmap, top project complexity cards, year-by-year evolution timeline, and improvement quests.
- **Live 3D Sign Up & Log In Page:** Interactive 3D particle wave background, live GitHub handle preview, university selector (including *University of Mianwali*), and smooth Sign Up / Log In switching.
- **DNA Battle Arena (`/battle`):** Compare two GitHub profiles side by side with a glowing interactive VS divider, overlapping 6-gene radar chart, category scoreboard, and Hackathon Duo Compatibility %.
- **Holographic Share Card Studio (`/u/:username/card`):** Interactive 3D flip foil cards with 9 foil effects, 2× PNG downloads (Story, Post, LinkedIn/CV), and a live GitHub README SVG badge generator.
- **University Leaderboard & Methodology (`/leaderboard`, `/methodology`):** Top-3 glowing podium + sortable campus rankings (featuring *University of Mianwali*, Pakistan universities, and global builders) plus transparent scoring formulas.
- **Live Backend & GitHub API Crawler (`server/`):** Express 5 API with real GitHub GraphQL + REST data crawling, live Server-Sent Events (SSE) progress streaming, JWT + bcryptjs accounts, MongoDB persistence (with automatic in-memory fallback for zero-config local runs), and live `/api/badge/:username.svg` badges.
- **Scoring Engine & UI Component Vault (14/14):** Complete tested scoring engine plus sharp vector icons for popular languages and all 14 interactive UI components.

### Coming Next
- **Admin Moderation & Public Deployment:** Final accessibility checks, admin tools, and live deployment.

---

## Technologies Used

- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **3D Graphics & Animations:** Three.js, GSAP, Motion
- **Charts & UI:** Recharts, Lucide Icons, 21st.dev UI components
- **Backend & Database:** Node.js, Express, MongoDB
- **Testing:** Vitest

---

## Run Locally

Requires **Node.js 20+**.

```bash
npm install
npm run dev
```

Open **http://localhost:5173** for the 3D Hero, **http://localhost:5173/u/asbahkhan67-ctrl** for the Developer Dashboard, or **http://localhost:5173/signup** for the live 3D Sign Up page.
