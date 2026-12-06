# 🧬 DevDNA

> **Turn any GitHub profile into an interactive 3D DNA model.**

## What Is DevDNA?

DevDNA is a web app that reads public GitHub activity—programming languages, commit habits, projects, and teamwork—and turns it into a unique **3D DNA strand**, a **0–1000 Developer Score**, a coding personality, and a shareable profile card.

**Built by:** Muhammad Asbah Khan (`BCS-F24-E01`) · **Supervisor:** Sir Shahzeb Iqbal  
**University of Mianwali** · BS Computer Science (5th Semester)

---

## Features

### Built So Far
- **Interactive 3D DNA Model:** Rotate, zoom into any project gene, switch colors by programming language, split strands in X-Ray view, or use a lightweight 2D backup view.
- **Live 3D Sign Up & Log In Page:** Interactive 3D particle wave background, live GitHub handle preview, university selector (including *University of Mianwali*), and smooth Sign Up / Log In switching.
- **Developer Scoring System:** Core logic ready to measure languages, coding schedule, learning speed, project depth, teamwork, rarity rank, and head-to-head battles.
- **Sharp Language Icons & UI Components:** Clean icons for popular languages plus custom interactive UI components (floating navbar, glowing search bar, holographic card, heatmaps, radar charts, timeline, and leaderboard table).

### Coming Next
- **Landing Page & Live Scanning Screen:** Main hero page and animated code-scanning transition.
- **Full Developer Profile Dashboard:** Complete profile page with charts, top projects, and year-by-year coding timeline.
- **DNA Battles, Share Cards & University Leaderboard:** Compare two developers side by side, download profile cards, and rank students by university.
- **Live Backend & GitHub Data:** Connect MongoDB and pull live stats directly from GitHub.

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

Open **http://localhost:5173** for the 3D DNA Lab or **http://localhost:5173/signup** for the live 3D Sign Up page.
