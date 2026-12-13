# Exam Mark Predictor

An interactive MCQ expected-score calculator and reverse target-score planner built for competitive exams and **2026–2027 Bangladesh university admission tests**. Estimate realistic scores using negative marking and option-elimination probability, factor in SSC + HSC GPA merit, split attempts by subject, and work offline as an installable Progressive Web App (PWA).

---

## Features

- **Expected Score Estimator**: Group attempted MCQs into four confidence tiers—*Certain*, *Eliminated 2 options*, *Eliminated 1 option*, and *Blind guesses*—to compute expected marks, skipped questions, and success rate.
- **Likely Score Range**: Calculates binomial standard deviation across uncertain tiers to display an ~80% confidence range (`Likely low – Likely high`) alongside your expected score.
- **Reverse Target Score Planner**: Enter a desired target score (and optionally lock your certain answers) to see how many questions to mark per confidence tier using either a *Balanced (2 & 1)* mix or *2-removed first* strategy, with one-click loading into the estimator.
- **2026–2027 Bangladesh Admission Presets**: Searchable selector covering 25 university and cluster admission systems (Medical/Dental MBBS & BDS, DU, BUET, RUET, CUET, KUET, BUTEX, MIST, IUT, BUP, JU, JnU, CU, CoU, SUST, HSTU, NU, GST Cluster, Agri Cluster, AFMC, AMC, BMU, AAUB, DCU, and Nursing).
- **Optional SSC + HSC GPA Merit**: Toggle GPA merit calculation using common Bangladesh admission formulas (`SSC × 10 + HSC × 10`, `× 15 / × 25`, `× 4 / × 6`, `× 2 / × 2`, `× 1.5 / × 2.5`) or custom multipliers to preview combined merit.
- **Quick Total or Subject-by-Subject Mode**: Switch between single-pass total counts and per-subject breakdowns (with add/remove subjects and per-subject expected ranges).
- **Bilingual UI (English & বাংলা)**: Full English and Bangla toggle persisted in `localStorage`.
- **Auto-Save & Sharing**: Automatically persists form state in `localStorage`, copies plain-text result summaries, and generates shareable deep-link URLs with encoded exam parameters.
- **Offline PWA Support**: Installable web app with Web App Manifest, adaptive/maskable PNG icons, offline service worker caching (`/` and `/how-it-works`), in-app install button, and offline status indicator.
- **SEO & Social Cards**: Dynamic `1200×630` OpenGraph and Twitter share images, `/robots.txt`, `/sitemap.xml`, and Schema.org `WebApplication` / `HowTo` JSON-LD structured data.

---

## How the Math Works

For an exam with **M** marks per correct answer, **W** negative penalty per wrong answer, and **R** remaining options after elimination:

$$E = \frac{M - (R - 1) \times W}{R}$$

- **Certain (`R = 1`)**: $E = M$
- **Eliminated 2 (`R = O - 2`)**: Higher hit odds, positive expected gain on typical `-0.25` schemes
- **Eliminated 1 (`R = O - 1`)**: Moderate hit odds
- **Blind guess (`R = O`)**: For 4 options with `+1` / `-0.25`, $E = (1 - 3 \times 0.25) / 4 = +0.0625$; with `-0.50`, $E = -0.125$ (skipping scores `0.00`)

When guessing across uncertain tiers, total variance per tier with $n$ attempts and hit probability $p = 1/R$ is:

$$\sigma^2 = \sum n \cdot p(1 - p) \cdot (M + W)^2$$

The **Likely range** reports $\text{Expected} \pm 1.2816\,\sigma$, clamped between the worst possible and best possible scores.

---

## Tech Stack

- **Framework**: Next.js 15 (App Router) & React 19
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS v4
- **Animation & Icons**: Motion (`motion/react`) & Lucide React
- **Fonts**: Plus Jakarta Sans, DM Sans, IBM Plex Mono (`next/font/google`)

---

## Getting Started

### Prerequisites

- Node.js `>= 20`
- npm (or pnpm / bun)

### Installation

```bash
npm install
```

### Development

Run the development server on port 3000:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build & Lint

```bash
npm run lint
npm run build
npm run start
```

---

## Environment Variables

Copy `.env.example` to `.env.local` if deploying outside AI Studio or customizing public metadata:

| Variable | Required | Description |
| --- | --- | --- |
| `APP_URL` | Optional | Canonical base URL used for OpenGraph/Twitter image URLs, `sitemap.xml`, `robots.txt`, and structured data (defaults to `http://localhost:3000`). |
| `NEXT_PUBLIC_GITHUB_URL` | Optional | Public GitHub profile or repository URL (`https://github.com/...`) for footer attribution and JSON-LD `sameAs` / `codeRepository` SEO metadata. |

---

## Project Structure

```text
app/
├── how-it-works/page.tsx   # Formula guide, interactive marking table & preset index
├── globals.css             # Tailwind v4 setup & reduced-motion rules
├── layout.tsx              # Root metadata, viewport, fonts & WebApplication JSON-LD
├── manifest.ts             # Web App Manifest (/manifest.webmanifest)
├── opengraph-image.tsx     # Dynamic 1200x630 OpenGraph preview card
├── twitter-image.tsx       # Dynamic 1200x630 Twitter preview card
├── robots.ts               # /robots.txt generator
├── sitemap.ts              # /sitemap.xml generator
└── page.tsx                # Calculator entry page

components/
├── CustomSelect.tsx        # Accessible searchable dropdown
├── ExamPredictor.tsx       # Main calculator, GPA merit, subject split & target planner
├── HowItWorksSection.tsx   # Bilingual explanation & interactive scheme breakdown
├── OfflineIndicator.tsx    # Offline mode status banner
├── PWAInstallButton.tsx    # Chromium install trigger & iOS Safari guide modal
└── SiteFooter.tsx          # Footer with optional GitHub attribution link

hooks/
├── useOnlineStatus.ts      # Network status listener
└── usePWAInstall.ts        # Service worker registration & install prompt hook

lib/
├── calculator.ts           # Scoring math, variance range, GPA merit, reverse planner & subjects
├── i18n.ts                 # English & Bangla (EN / বাং) dictionary and persistence hook
├── presets.ts              # 2026–2027 Bangladesh university admission preset dataset
└── seo.ts                  # Canonical URL & SEO constants

public/
├── sw.js                   # Offline service worker
├── icon.svg                # Vector app icon
├── pwa-192x192.png         # Standard PWA icon
├── pwa-512x512.png         # High-res PWA icon
├── pwa-maskable-512x512.png# Safe-zone maskable icon
└── apple-touch-icon.png    # iOS home screen icon (180x180)
```
