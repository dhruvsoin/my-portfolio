<div align="center">

# Dhruv Soin — Portfolio

**A dark, neo-brutalist developer portfolio. Projects sync live from GitHub; achievements and experience live in Supabase.**

[![Live Site](https://img.shields.io/badge/Live%20Site-dhruvsoin.vercel.app-e5b567?style=for-the-badge&logo=vercel&logoColor=black)](https://dhruvsoin.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js)](https://nextjs.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38bdf8?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3fcf8e?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com)
[![CI](https://github.com/dhruvsoin/my-portfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/dhruvsoin/my-portfolio/actions/workflows/ci.yml)

</div>

---

## Highlights

- **Zero-maintenance projects** — every public, non-fork repo on GitHub becomes a project card automatically. Descriptions come from the repo; if empty, the first paragraph of the README is used.
- **Project detail pages** with the repo's README, tech stack (language + topics), stars, and links to code / live demo.
- **Database-driven content** — achievements and work experience are edited in Supabase, no redeploy needed.
- **ISR everywhere** — pages revalidate in the background (30 s – 1 h), so the site stays fresh while remaining static-fast.
- **Hardened contact form** — server-side validation, HTML escaping, per-IP rate limiting, honeypot spam trap, delivery via Resend.
- **Polished UI** — scroll-triggered animations, magnetic buttons, glow cards, responsive sidebar/hamburger navigation.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v4 + CSS design tokens |
| Animation | Framer Motion 12 |
| Database | Supabase (PostgreSQL) — achievements & experience |
| Projects & stats | GitHub REST API via Octokit |
| Email | Resend |
| Hosting / CI | Vercel · GitHub Actions (lint → type-check → build) |

---

## Pages

| Route | Description | Data source | Revalidate |
|---|---|---|---|
| `/` | Hero, about preview, featured projects, recent achievements, contact CTA | GitHub + Supabase | 60 s |
| `/about` | Bio, skills, GitHub activity | GitHub | 30 s |
| `/projects` | All repos, featured first | GitHub | 30 s |
| `/projects/[id]` | Project detail + README | GitHub | 5 min |
| `/achievements` | Awards, hackathons, milestones by category | Supabase | 60 s |
| `/experience` | Work history timeline | Supabase | 1 h |
| `/contact` | Contact form + social links | — | static |
| `POST /api/contact` | Form handler (Resend) | — | dynamic |

**How a repo becomes "featured":** it has at least one star or a homepage URL. The home page shows the top 3 featured repos (or the 3 most recent if none qualify). Forks, archived repos, and the profile repo are excluded.

---

## Project Structure

```
dhruv-portfolio/
├── app/                  # Routes (App Router) + api/contact
├── components/
│   ├── layout/           # Navbar, Footer
│   ├── home/             # Hero, AboutPreview, FeaturedProjects, RecentAchievements
│   ├── projects/         # ProjectCard
│   ├── achievements/     # AchievementCard
│   ├── github/           # GitHubStats
│   └── ui/               # Badge, GlowCard, MagneticButton, AnimatedWrapper, ...
├── lib/
│   ├── github.ts         # Octokit client, repo → project mapping, README fetching
│   └── supabase/         # Clients + achievements/experience queries
├── supabase/             # schema.sql + seed_experience.sql
├── utils/                # Shared types, cn(), formatDate()
└── public/               # resume.pdf, static assets
```

---

## Getting Started

**Requirements:** Node.js 20+ (CI uses 24), a Supabase project, optionally a GitHub token and Resend key.

```bash
git clone https://github.com/dhruvsoin/my-portfolio.git
cd my-portfolio
npm install
cp .env.example .env.local   # then fill in values
npm run dev                  # http://localhost:3000
```

### Database setup

1. Open your Supabase project → **SQL Editor**.
2. Run [`supabase/schema.sql`](supabase/schema.sql) to create the tables and read-only public policies.
3. Optionally run [`supabase/seed_experience.sql`](supabase/seed_experience.sql) for sample data.

### Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes | Public anon key (read-only via RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | no | Server-only admin key — never expose to the browser |
| `GITHUB_TOKEN` | recommended | Raises GitHub rate limit from 60 to 5,000 req/hr (scope: `public_repo` read) |
| `RESEND_API_KEY` | for contact form | Without it the form returns a "temporarily unavailable" error |
| `CONTACT_TO_EMAIL` | no | Inbox that receives messages (defaults to the owner's address) |

> **GitHub Actions:** store the GitHub token as the secret `GH_API_TOKEN` (the name `GITHUB_TOKEN` is reserved); the workflow maps it automatically.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Type-check |

---

## Customising

- **Your GitHub username:** change `GITHUB_USERNAME` in [`lib/github.ts`](lib/github.ts).
- **Feature rules:** edit `repoToProject` in the same file.
- **Colours:** design tokens live in [`app/globals.css`](app/globals.css) (background `#111111`, accent `#e5b567`).
- **Achievements / experience:** add rows in Supabase — the site picks them up on the next revalidation.

---

## Deployment

Deployed on **Vercel**; every push to `main` triggers a deploy.

1. Import the repo at [vercel.com/new](https://vercel.com/new).
2. Add the environment variables above.
3. Push to `main`.

CI (`.github/workflows/ci.yml`) runs on pushes and PRs: **ESLint → `tsc --noEmit` → `next build`**.

> **Email note:** the contact form currently sends from Resend's `onboarding@resend.dev` test sender. For reliable delivery, verify your own domain in Resend and update the `from` address in `app/api/contact/route.ts`.

---

<div align="center">
  <sub>Built by <a href="https://github.com/dhruvsoin">Dhruv Soin</a> · Data Science · Gen AI · Builder</sub>
</div>
