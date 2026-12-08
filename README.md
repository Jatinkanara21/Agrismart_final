# AgriSmart — Agricultural Decision Support Platform

AgriSmart is a full-stack agricultural platform for Indian farmers with special support for **Gujarat APMCs, districts, and crops**. It runs exclusively on real data and real authentication — no synthetic demo accounts, no fabricated market prices, and no synthetic fallback weather.

## Architecture & Modules

| Module | Real Data Source & Behaviour |
| :--- | :--- |
| **Authentication & RBAC** | **Clerk Authentication** (password hashing, registration, login, password reset, session verification) + PostgreSQL JIT user provisioning + verified `ADMIN_EMAILS` role promotion (`farmer` / `admin`). |
| **Mandi Market Prices** | **Official Feed:** Queries Government of India `data.gov.in` / AGMARKNET (`RESOURCE_ID=9ef84268-d588-465a-a308-a864a43d0070`) via backend `DATA_GOV_IN_API_KEY`, supporting state (Gujarat), district, mandi/APMC, crop, and date filters. **Verified CSV Forecasting:** Import official AGMARKNET CSV archives to compute 7d/14d SMA, 7d EMA, 7/15/30-day statistical trend forecasts, and holdout Actual-vs-Predicted error checks. |
| **Crop Recommendation** | Deterministic agronomic scoring across state/district, soil type, Kharif/Rabi/Zaid season, irrigation availability, NPK, pH, temperature, and rainfall. |
| **Yield Prediction** | Documented multiplicative agronomic baseline model estimating quintals/acre, total quintals, kg, ±% uncertainty interval, and factor impacts. |
| **Plant Disease Detection** | Validates JPEG/PNG/WebP up to 5 MB and calls configured external vision inference (`DISEASE_INFERENCE_URL` + `DISEASE_INFERENCE_TOKEN`). Returns HTTP `503` honestly if unconfigured. |
| **Weather & Alerts** | Live 7-day **Open-Meteo** forecast & Indian town geocoding, spraying-window evaluation, and heat/rain/humidity alerts. Returns error rather than fake fallback weather if unreachable. |
| **AgriBot** | Supports **English, हिंदी (Hindi), and ગુજરાતી (Gujarati)** via optional backend AI completion (`AI_CHAT_API_URL`) with safe offline guidance fallback. Never invents schemes, live prices, or pesticide doses. |
| **Farmer & Admin Dashboards** | Farmer overview (profile, farms, crops, live weather, live Gujarat mandi snapshot, recommendations, advisories, PDF & JSON reports) and Admin Control Center (users/roles, regional advisories, integration health, API error telemetry). |

## Setup & Commands

Requirements: **Node.js 22+**, **pnpm 10+**, **PostgreSQL**, and **Clerk** application keys.

```bash
pnpm install --frozen-lockfile
cp .env.example .env
pnpm --filter @workspace/db run push
pnpm run typecheck
pnpm test
pnpm run build
```

Run the unified production server (serves API + built frontend):
```bash
NODE_ENV=production PORT=3000 pnpm --filter @workspace/api-server run start
```

## Required Environment Variables

See [`.env.example`](.env.example):
- `DATABASE_URL` — PostgreSQL connection string
- `VITE_CLERK_PUBLISHABLE_KEY`, `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` — Clerk authentication
- `ADMIN_EMAILS` — Comma-separated verified emails granted admin access
- `DATA_GOV_IN_API_KEY` — Server-side key for official AGMARKNET / data.gov.in live mandi prices
- `DISEASE_INFERENCE_URL`, `DISEASE_INFERENCE_TOKEN` — External plant disease vision endpoint
- `AI_CHAT_API_URL`, `AI_CHAT_API_KEY`, `AI_CHAT_MODEL` — Optional external LLM chat endpoint
- `VITE_API_BASE_URL` — Required when frontend is hosted on a separate origin (e.g. GitHub Pages) pointing to the hosted `api-server`
