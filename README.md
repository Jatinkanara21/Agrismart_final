# AgriSmart — Intelligent Farm Management

AgriSmart is a farm-management web app for recording farms, crops and expenses, viewing weather forecasts, reviewing rule-based fertilizer guidance and keeping a history of leaf-photo screenings.

**Public demo:** https://jatinkanara21.github.io/Agrismart_final/

The public GitHub Pages version is a browser-only demo. It uses sample data and stores changes in the current browser's local storage. It is not a production account system and does not sync data between devices.

## Features and honest limitations

| Module | Current behaviour |
| --- | --- |
| Farms and crops | Create and manage farms, crop records, planting dates, harvest dates and yield |
| Expenses | Record expenses, filter records and view category/month summaries |
| Dashboard | Farm and crop totals, current-year expenses, alerts, harvests due within 30 days and recorded crop revenue minus linked costs |
| Leaf screening | Analyses image colour patterns as a basic screening aid. It is **not a trained AI model or a reliable disease diagnosis** |
| Fertilizer | Rule-based guidance from soil type, N, P, K and pH. Confirm recommendations with a soil test and local agricultural expert |
| Weather | Seven-day Open-Meteo forecast and farming-oriented guidance; requires an internet connection |
| Mandi prices | Full server can request official data.gov.in / AGMARKNET prices when configured. The public static demo deliberately shows unavailable rather than inventing prices |
| Reports | Expense report PDF export |
| Languages | English and Gujarati for navigation, landing page and dashboard; some detailed pages remain English |
| AgriBot | Built-in offline help assistant for app navigation and feature explanations. No AI provider, API key or external chat service is used |

## Run the public static demo locally

Requirements: Node.js 22+ and pnpm.

```bash
pnpm install
pnpm --filter @workspace/agrismart run build:pages
```

The generated site is written to `artifacts/agrismart/dist/public`.

### Demo account behaviour

On the static demo sign-in page, use one of the displayed demo sign-in options. The demo accepts sample email identities and has no passwords. Demo roles exist only to demonstrate screens; they are not secure authentication. Data stays in the browser's local storage. Do not enter real passwords, personal information or confidential farm records.

## Run the full server-backed application

Requirements: Node.js 22+, pnpm 10+, PostgreSQL and a Clerk application for real authentication.

```bash
pnpm install
cp .env.example .env
pnpm --filter @workspace/db run push
pnpm --filter @workspace/api-server run dev
```

In a second terminal:

```bash
pnpm --filter @workspace/agrismart run dev
```

Configure server environment variables as needed:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Clerk authentication |
| `VITE_CLERK_PUBLISHABLE_KEY` | Clerk frontend configuration |
| `ADMIN_EMAILS` | Comma-separated verified emails granted admin role |
| `DATA_GOV_IN_API_KEY` | Optional private key for official mandi-price feed |
| `PORT` | API server port |

**No chatbot API key is required.** AgriBot is a local rule-based help assistant. Never place private API keys in frontend code, GitHub Pages assets or committed files. Keep `.env` out of version control.

## Project structure

- `artifacts/agrismart` — React + Vite frontend and GitHub Pages demo
- `artifacts/api-server` — Express API
- `lib/api-spec` — OpenAPI source of truth
- `lib/api-client-react` — generated React Query hooks
- `lib/api-zod` — generated request validation
- `lib/db` — Drizzle ORM schema
- `lib/agri-core` — shared fertilizer, weather and image-screening logic

After changing `lib/api-spec/openapi.yaml`, run:

```bash
pnpm --filter @workspace/api-spec run codegen
```

## Build and type-check

```bash
pnpm install --frozen-lockfile
pnpm run typecheck
pnpm run build
```

## Deploy GitHub Pages

Set repository **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. The repository workflow publishes the static demo when changes are pushed to `main`.

## Known limitations

- Leaf screening uses image colour heuristics, not a trained plant-disease model. Results can be wrong; confirm suspected disease with an agronomist before treatment.
- Fertilizer output is rule-based guidance, not a laboratory soil report or guaranteed prescription.
- The static demo has no real authentication, private server, shared database, cross-device sync or live mandi-price feed.
- Live mandi prices require the optional server-side `DATA_GOV_IN_API_KEY`. The public demo does not fabricate fallback prices.
- AgriBot is a deterministic offline FAQ helper. It is not a generative AI chatbot and does not send messages to an external AI service.
- Crop-price prediction from historical price data is not implemented.
- Gujarati translation coverage is partial.
- Automated end-to-end browser tests are not currently included; manually verify key flows after deployment.
