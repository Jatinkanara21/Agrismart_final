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
<<<<<<< HEAD
| Disease detection | Upload a leaf photo; colour analysis (green / yellow / brown / rust / white patches) gives a health screening. Rejects photos with no leaf. Keeps scan history |
| Fertilizer | Rule-based advice from soil type, N, P, K and pH |
| Market prices | Official mandi prices from data.gov.in / AGMARKNET |
| Weather | 7-day forecast from Open-Meteo with farming advice |
| Dashboard / Admin | Totals, alerts, upcoming harvests, **real net profit** (harvested yield × sale price − linked costs); admin user management |
| Reports | Expense report as PDF |
| Languages | English and Gujarati (navigation, landing page, dashboard) |
=======
| Disease detection | Upload a leaf photo, keep scan history (**placeholder logic**, see below) |
| Fertilizer | Rule-based advice from soil type, N, P, K and pH |
| Market prices | Official mandi prices from data.gov.in / AGMARKNET |
| Weather | 7-day forecast from Open-Meteo with farming advice |
| Dashboard / Admin | Totals, alerts, upcoming harvests; admin user management |
>>>>>>> 68a7b26b46b9521bb390ffa41d5516464e05377a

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
<<<<<<< HEAD
pnpm --filter @workspace/db run push     # also run after updating: adds crops.sale_price_per_kg
=======
pnpm --filter @workspace/db run push
>>>>>>> 68a7b26b46b9521bb390ffa41d5516464e05377a
pnpm --filter @workspace/api-server run dev            # API
pnpm --filter @workspace/agrismart run dev             # frontend (separate terminal)
```

| Variable | Used by | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | API | PostgreSQL connection string |
| `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | API | Clerk auth |
| `VITE_CLERK_PUBLISHABLE_KEY` | frontend | Clerk auth |
| `DATA_GOV_IN_API_KEY` | API | Official mandi prices (optional) |
<<<<<<< HEAD
| `ADMIN_EMAILS` | API | Comma-separated emails that become admins on sign-in (verified Clerk email required) |
=======
>>>>>>> 68a7b26b46b9521bb390ffa41d5516464e05377a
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

<<<<<<< HEAD
## Demo accounts

In the static demo, type an email on the sign-in page: `jatinkanara2006@gmail.com`
is an admin with sample farms; `farmer@agrismart.demo` and `admin@agrismart.demo`
also work (or use the two quick buttons). There are no passwords in the demo, so
the admin role there is for showing the screens only. Real admin access needs the
full app with `ADMIN_EMAILS`.

## Known limitations

- Disease detection measures leaf colour. It is a screening aid and cannot tell
  look-alike problems apart (e.g. nutrient deficiency vs. disease). It was tested
  on synthetic images, so treat results as indicative and confirm with an agronomist.
- Crop price prediction needs a history of official prices, which requires the
  data.gov.in key and a stored history; it is not implemented.
- Gujarati covers navigation, the landing page and the dashboard; other pages are English.
- The PDF report is in English and writes amounts as "Rs.".
=======
## Known limitations

- Disease detection is a placeholder: it does not analyse the leaf. Replace
  `analyzeImageForDisease` in `lib/agri-core` with a real model/service.
- Dashboard "estimated profit" is a simplified placeholder (expenses × 2.5).
- Gujarati language, PDF export and crop price prediction from the original
  brief are not implemented.
>>>>>>> 68a7b26b46b9521bb390ffa41d5516464e05377a
