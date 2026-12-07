# AgriSmart – Intelligent Farm Management

Helps farmers manage farms and crops, track expenses, check crop health, get
fertilizer recommendations, follow mandi prices and plan around the weather.

**Live demo:** https://jatinkanara21.github.io/Agrismart_final/
(a static version: sample data, stored only in your browser)

## Features

| Module | What it does |
| --- | --- |
| Farms & crops | Multiple farms per user; crops with planting/harvest dates, status and yield |
| Expenses | Seeds, fertilizer, pesticides, labour, irrigation; monthly/yearly summaries |
| Disease detection | Upload a leaf photo, keep scan history (**placeholder logic**, see below) |
| Fertilizer | Rule-based advice from soil type, N, P, K and pH |
| Market prices | Official mandi prices from data.gov.in / AGMARKNET |
| Weather | 7-day forecast from Open-Meteo with farming advice |
| Dashboard / Admin | Totals, alerts, upcoming harvests; admin user management |

## Two ways to run it

### 1. Static demo (what GitHub Pages hosts)
No server, no login service. A browser-only API stores data in `localStorage`.

```bash
pnpm install
pnpm --filter @workspace/agrismart run build:pages   # output: artifacts/agrismart/dist/public
```

Differences from the full app: no real accounts, market prices show
"unavailable" (the data.gov.in key must stay secret), data is per-browser.

### 2. Full app (Express + PostgreSQL + Clerk)
Requirements: Node 22+, pnpm 10, PostgreSQL, a [Clerk](https://clerk.com) application.

```bash
pnpm install
cp .env.example .env            # fill in the values
pnpm --filter @workspace/db run push
pnpm --filter @workspace/api-server run dev            # API
pnpm --filter @workspace/agrismart run dev             # frontend (separate terminal)
```

| Variable | Used by | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | API | PostgreSQL connection string |
| `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | API | Clerk auth |
| `VITE_CLERK_PUBLISHABLE_KEY` | frontend | Clerk auth |
| `DATA_GOV_IN_API_KEY` | API | Official mandi prices (optional) |
| `PORT` | both | Server port |

Never commit `.env` files.

## Project layout

```
artifacts/agrismart     React + Vite frontend
artifacts/api-server    Express API
lib/api-spec            OpenAPI spec + codegen config (source of truth for the API)
lib/api-client-react    generated React Query hooks
lib/api-zod             generated request validation
lib/db                  Drizzle ORM schema
lib/agri-core           shared logic: fertilizer rules, weather advice, disease placeholder
```

After editing `lib/api-spec/openapi.yaml` run `pnpm --filter @workspace/api-spec run codegen`.
`pnpm run typecheck` checks everything.

## Publishing the demo on GitHub Pages

1. Push this repository to GitHub (branch `main`).
2. Repository **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. The *Deploy demo to GitHub Pages* workflow runs on every push to `main`.

## Known limitations

- Disease detection is a placeholder: it does not analyse the leaf. Replace
  `analyzeImageForDisease` in `lib/agri-core` with a real model/service.
- Dashboard "estimated profit" is a simplified placeholder (expenses × 2.5).
- Gujarati language, PDF export and crop price prediction from the original
  brief are not implemented.
