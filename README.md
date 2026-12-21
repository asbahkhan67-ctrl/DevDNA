# 🧬 DevDNA

> **Turn any public GitHub profile into an interactive 3D DNA model, plain-English skill summary, and shareable developer card.**

## What Is DevDNA?

DevDNA makes GitHub profiles easy to understand at a glance. Enter any public GitHub username and DevDNA reads their repositories, programming languages, commit habits, and teamwork to generate a unique **3D smoked-glass DNA strand**, a **0–1000 Developer Score**, a beginner-friendly summary, and an exportable developer card.

---

## Features

- **Interactive 3D Smoked-Glass DNA Hero:** Full-bleed 3D DNA with Wide Sweep, Macro Dive, and Vertical camera presets, sharp programming language rings (with zero repeated repositories), and hover/click repository inspection.
- **Live Code-Scanner Screen (`/sequencing/:username`):** Real-time 3D scanning animation streaming live GitHub progress with friendly error handling.
- **Beginner-Friendly Profile Dashboard (`/u/:username`):**
  - Sticky interactive 3D DNA paired with a **"Profile At a Glance"** plain-English summary.
  - **6 Core Coding Skills** (Project Depth, Learning Speed, Teamwork, Consistency, Skill Variety, Community Reach) with clickable breakdown drawers.
  - Skill balance radar chart, interactive language map (including CSS, HTML, SCSS, Shell, and more), 24-hour coding rhythm clock, 52-week heatmap, flagship projects, yearly timeline, and simple improvement tips.
- **Live DNA Battle Arena (`/battle`):** Compare any two live GitHub profiles side by side with an interactive VS divider, radar overlay, category scoreboard, and team compatibility score.
- **Holographic Card Studio (`/u/:username/card`):** Interactive 3D flip cards featuring a smoked-glass 2D DNA strand, 9 foil styles, a **Hover Torch On/Off** toggle, crisp 2× PNG exports (LinkedIn/CV, Post, Story), and live GitHub README SVG badges.
- **Leaderboards & Clear Methodology (`/leaderboard`, `/methodology`):** Optional university and global rankings, plus a beginner-friendly scoring guide with collapsible math formulas for curious visitors.
- **Sign Up, Log In & Admin Console (`/signup`, `/admin`):** Optional university selection, JWT + bcryptjs auth, and a role-protected moderation console.
- **Live Backend & Testing (`server/`, `shared/`):** Express 5 API with GitHub GraphQL + REST crawling, Server-Sent Events streaming, MongoDB persistence with in-memory local fallback, Vercel & Render deploy blueprints, and `15/15` passing Vitest tests.

---

## Technologies Used

- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **3D Graphics & Motion:** Three.js, GSAP, Motion
- **Charts & UI:** Recharts, Lucide Icons, 21st.dev components
- **Backend & Database:** Node.js, Express, MongoDB
- **Testing:** Vitest

---

## Run Locally

Requires **Node.js 20+**.

1. Copy `.env.example` to `.env` and add a public read-only `GITHUB_TOKEN` (optional, raises GitHub rate limit from 60 to 5,000 requests/hour).
2. Install dependencies and start both frontend and backend:

```bash
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.
