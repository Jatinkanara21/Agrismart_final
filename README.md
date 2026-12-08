# AgriSmart — Agricultural Decision Support Platform

AgriSmart is a full-stack agricultural platform designed for Indian farmers, with dedicated support for **Gujarat APMCs, districts, and crops**.

**Public GitHub Pages Demo:** https://jatinkanara21.github.io/Agrismart_final/

> **Public Demo vs Full Production Mode:**
> - **GitHub Pages (`VITE_DEMO_MODE=true`)** runs a browser-only static demo using `localStorage` and clearly labeled **`DEMO / SIMULATED`** market records. It has **no private server**, so secret API keys (`DATA_GOV_IN_API_KEY`, `CLERK_SECRET_KEY`, `DATABASE_URL`) are never bundled or exposed there.
> - **Full Server Mode** runs `artifacts/api-server` (Express + Drizzle ORM + PostgreSQL) with real **Clerk** authentication, role-based access control (`farmer` / `admin`), and live **data.gov.in / AGMARKNET** market feeds.

---

## Key Features & Data Integrity

| Module | Behaviour & Data Honesty |
| :--- | :--- |
| **Mandi Market System** | **Demo & CSV Tab:** Ships with a restorable 45-day Gujarat & India APMC dataset (Onion, Wheat, Groundnut, Cotton, Cumin, Potato, Tomato, Mustard, Bajra) explicitly labeled **`DEMO / SIMULATED`**, plus verified AGMARKNET CSV import, market comparisons, Recharts charts, 7d/14d SMA & EMA, 7/15/30-day statistical forecasts, and holdout Actual-vs-Predicted checks. **Official Feed Tab:** Queries `data.gov.in` / AGMARKNET (`RESOURCE_ID=9ef84268-d588-465a-a308-a864a43d0070`) when `DATA_GOV_IN_API_KEY` is configured on the backend, preserving arrival dates and retrieval timestamps separately. Demo and live records are never silently mixed. |
| **Authentication & RBAC** | **Production:** Clerk authentication (password hashing, registration, login, password reset, session verification) + PostgreSQL JIT user provisioning + `ADMIN_EMAILS` verified admin promotion. **Demo Mode:** Clearly labeled browser `localStorage` demo profiles (NOT secure authentication). |
| **Crop Recommendation** | Evaluates Gujarat/Indian districts, soil type, Kharif/Rabi/Zaid season, irrigation availability, pH, NPK, and temperature/rainfall with reasons and growing conditions. |
| **Yield Prediction** | Documented multiplicative agronomic baseline model outputting quintals/acre, total quintals, kg, ±% uncertainty interval, factor breakdown, and optional gross INR estimate. |
| **Leaf Disease Screening** | Validates JPEG/PNG/WebP up to 5 MB with mobile camera support. Uses an optional verified external vision model (`DISEASE_INFERENCE_URL`) when configured, or falls back honestly to a local **colour-pattern screening heuristic** (explicitly labeled as NOT a trained AI model). |
| **Weather & Alerts** | Live 7-day **Open-Meteo** forecast + Indian town geocoding + Gujarat district presets + spraying window check + heat/rain/humidity alerts. Explicitly marks fallback sample data if Open-Meteo is unreachable. |
| **AgriBot** | Supports **English, हिंदी (Hindi), and ગુજરાતી (Gujarati)**. Uses optional backend AI completion (`AI_CHAT_API_URL`) when configured and falls back safely to a built-in deterministic guide. Never invents schemes, live prices, or pesticide prescriptions. |
| **Farmer & Admin Dashboards** | Farmer overview (profile, farms, crops, weather, Gujarat mandi snapshot, recommendations, advisories, PDF & JSON report exports) and Admin Control Center (user roles, regional advisories, integration health, API error monitor). |

---

## Local Setup & Commands

Requirements: **Node.js 22+**, **pnpm 10+**, and **PostgreSQL** (only needed for full server mode).

### 1. Install Dependencies
```bash
pnpm install --frozen-lockfile
```

### 2. Run Public Static Demo Build Locally
```bash
pnpm --filter @workspace/agrismart run build:pages
```
Output is written to `artifacts/agrismart/dist/public`.

### 3. Run Full Server-Backed Mode
1. Copy `.env.example` to `.env` and fill in your server secrets (never commit `.env`):
   ```bash
   cp .env.example .env
   ```
2. Push the Drizzle schema to PostgreSQL:
   ```bash
   pnpm --filter @workspace/db run push
   ```
3. Start the API server and frontend dev server:
   ```bash
   pnpm --filter @workspace/api-server run dev
   pnpm --filter @workspace/agrismart run dev
   ```

### 4. Typecheck, Tests & Production Build
```bash
pnpm run typecheck
pnpm test
pnpm run build
```

---

## External Configuration Required for Production

### Clerk Authentication Dashboard
Before deploying real Clerk authentication:
1. Create a Clerk application and copy `VITE_CLERK_PUBLISHABLE_KEY`, `CLERK_PUBLISHABLE_KEY`, and `CLERK_SECRET_KEY`.
2. In the **Clerk Dashboard**, add your deployed frontend origin(s) to **Allowed Origins / Domains** and configure redirect paths (`/sign-in`, `/sign-up`, `/dashboard`).
3. Enable Email/Password (and password reset) in Clerk Authentication settings.
4. Set `ADMIN_EMAILS` on the backend to a comma-separated list of verified emails that should receive the `admin` role.

### Backend Hosting (Render / Railway / Fly.io)
GitHub Pages serves static assets only and **cannot run private backend API integrations**. Host `artifacts/api-server` separately (Node 22+, build `pnpm install --frozen-lockfile && pnpm run build`, start `pnpm --filter @workspace/api-server run start`) and set `PORT`, `DATABASE_URL`, `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `ADMIN_EMAILS`, and `DATA_GOV_IN_API_KEY` in your backend host's environment variables.

### GitHub Pages Static Demo
In GitHub Repository **Settings → Pages → Build and deployment → Source**, choose **GitHub Actions**. Pushing to `main` triggers [`.github/workflows/pages.yml`](.github/workflows/pages.yml).

---

## Known Limitations
- Local leaf screening uses HSV colour-pattern heuristics when `DISEASE_INFERENCE_URL` is not configured; it is not a trained neural pathology model.
- Mandi price forecasts use moving averages (SMA/EMA) and linear trend extrapolation — statistical estimates only, not a guarantee of future APMC rates.
- Government `data.gov.in` AGMARKNET API provides recent daily arrival rates without intraday timestamps; multi-month historical datasets must be imported via CSV.
- Admin advisories and error telemetry are stored in server memory (or browser `localStorage` in static demo mode) unless backed by a dedicated persistent audit table.
