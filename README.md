# AgriSmart — Farm Management & Farmer Support

AgriSmart is a farm-management learning/demo platform with farm and crop records, expense tracking, weather information, fertilizer guidance and a leaf-colour screening demonstration.

**Live demo:** https://jatinkanara21.github.io/Agrismart_final/

> The GitHub Pages site is a browser-only demo. Its sample data is stored in that browser's local storage. It is not a production account system and does not sync between devices.

## Features and honest limitations

| Module | Current behaviour |
| --- | --- |
| Farms and crops | Create and manage farm and crop records in the demo browser |
| Expenses | Record and review expenses; demo totals are based on saved records |
| Dashboard | Farm/crop totals, expenses, recent screening records and harvest dates |
| Leaf screening | Analyses broad image colour patterns. This is not a trained disease model or a diagnosis |
| Fertilizer guidance | Rule-based guidance from entered soil/NPK/pH values; confirm rates with local agricultural experts |
| Weather | Forecast from Open-Meteo when the browser can reach the service |
| Mandi prices | Not available in the static demo. The official data.gov.in feed requires a server-side key |
| AgriHelp chat | Offline, rule-based FAQ assistant. It does not use a generative AI model or an API key |
| Languages | English and Gujarati support is partial; some pages remain English |
| Reports | Expense PDF export is available in the app |

## Run the static demo locally

Requirements: Node.js 22+ and pnpm.

```bash
pnpm install --frozen-lockfile
pnpm --filter @workspace/agrismart run build:pages
```

The static build is written to `artifacts/agrismart/dist/public`.

## Full application (server-backed)

The full application uses the Express API, PostgreSQL and Clerk authentication. It is separate from the static GitHub Pages demo.

Requirements: Node.js 22+, pnpm, PostgreSQL and a Clerk application.

```bash
pnpm install
cp .env.example .env
pnpm --filter @workspace/db run push
pnpm --filter @workspace/api-server run dev
pnpm --filter @workspace/agrismart run dev
```

Configure only the server-side variables that your deployment uses:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection |
| `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Full-app authentication |
| `VITE_CLERK_PUBLISHABLE_KEY` | Frontend Clerk publishable key |
| `DATA_GOV_IN_API_KEY` | Optional official mandi-price feed; server only |
| `ADMIN_EMAILS` | Comma-separated verified Clerk emails granted admin role |
| `PORT` | Server port |

Never put private keys in frontend code, GitHub Pages assets, or committed files. The static demo deliberately has no API key.

## Demo access

The static demo uses browser-only demo identities. It has no password-backed authentication. Do not use demo accounts or local storage as a security boundary or store sensitive personal/farm data in a public/shared device.

## Known limitations and responsible use

- Leaf-colour screening is experimental and can confuse disease, nutrient deficiency, lighting and camera effects. Do not use its label or confidence as a diagnosis. Consult a qualified agronomist or local KVK for treatment decisions.
- Fertilizer output is rule-based guidance, not a soil-lab prescription. Confirm crop, soil-test, region and product label requirements before applying fertilizer.
- AgriHelp is an offline FAQ helper with predefined answers. It cannot understand arbitrary questions like a generative AI assistant, inspect photos, or provide live market/weather data.
- GitHub Pages data is stored in one browser only. Clearing browser data can erase it; it does not sync to PostgreSQL or another device.
- Live mandi prices require the full server deployment and a private data.gov.in key.
- Gujarati translations are partial; some screens and PDF output may remain in English.
- This is a student/demo project, not a certified agricultural advisory or financial accounting system.

## Repository layout

- `artifacts/agrismart` — React + Vite frontend
- `artifacts/api-server` — Express API
- `lib/db` — Drizzle schema and database access
- `lib/agri-core` — shared crop, weather, fertilizer and image-screening logic
- `lib/api-spec` — API specification and code generation

## GitHub Pages deployment

The `Deploy demo to GitHub Pages` workflow builds and publishes the static demo from the repository. A successful deployment confirms publication, not that every interactive feature has been manually browser-tested.
