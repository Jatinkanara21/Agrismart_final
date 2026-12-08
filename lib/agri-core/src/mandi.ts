export const DEMO_MANDI_SOURCE = "DEMO / SIMULATED (Sample APMC History)";
export const CSV_MANDI_SOURCE = "Verified User CSV Import";

export type MandiSourceType = "demo" | "csv";

export interface MandiHistoryRow {
  crop: string;
  variety?: string;
  state: string;
  district: string;
  market: string;
  date: string; // YYYY-MM-DD
  price: number; // Modal price (INR/quintal)
  minPrice: number;
  maxPrice: number;
  unit: string;
  sourceType: MandiSourceType;
  isDemo: boolean;
  source: string;
}

export interface MandiSeriesPoint {
  date: string;
  modalPrice: number;
  minPrice: number;
  maxPrice: number;
  sma7: number | null;
}

export interface MandiBacktestPoint {
  date: string;
  actualPrice: number;
  predictedPrice: number;
}

export interface MandiForecast {
  key: string;
  crop: string;
  state: string;
  district: string;
  market: string;
  location: string;
  sourceType: MandiSourceType;
  isDemo: boolean;
  source: string;
  samples: number;
  uniqueDates: number;
  firstDate: string;
  lastDate: string;
  latestPrice: number;
  minObserved: number;
  maxObserved: number;
  sma7: number | null;
  sma14: number | null;
  ema7: number | null;
  change7dPct: number | null;
  change30dPct: number | null;
  volatility: number;
  slopePerDay: number;
  trendDirection: "rising" | "falling" | "stable";
  rSquared: number;
  reliability: "Low" | "Moderate" | "Higher";
  predictions: Array<{
    days: 7 | 15 | 30;
    price: number;
    low: number;
    high: number;
  }>;
  backtest: {
    mae: number;
    mapePct: number;
    points: MandiBacktestPoint[];
  } | null;
  series: MandiSeriesPoint[];
}

export interface MandiMarketComparisonRow {
  crop: string;
  state: string;
  district: string;
  market: string;
  latestDate: string;
  latestModalPrice: number;
  minPrice: number;
  maxPrice: number;
  change7dPct: number | null;
  isDemo: boolean;
  source: string;
}

interface DemoSpec {
  crop: string;
  variety: string;
  state: string;
  district: string;
  market: string;
  basePrice: number;
  slopePerDay: number;
  amplitude: number;
  spreadPct: number;
  phase: number;
}

const DEMO_SPECS: DemoSpec[] = [
  { crop: "Onion", variety: "Red / Nasik", state: "Gujarat", district: "Bhavnagar", market: "Mahuva APMC", basePrice: 2150, slopePerDay: 9.5, amplitude: 85, spreadPct: 0.14, phase: 0.2 },
  { crop: "Onion", variety: "Red", state: "Gujarat", district: "Rajkot", market: "Gondal APMC", basePrice: 2050, slopePerDay: 7.8, amplitude: 75, spreadPct: 0.13, phase: 0.8 },
  { crop: "Onion", variety: "Red", state: "Maharashtra", district: "Nashik", market: "Lasalgaon APMC", basePrice: 2240, slopePerDay: 8.5, amplitude: 95, spreadPct: 0.15, phase: 1.1 },
  { crop: "Wheat", variety: "Lokwan / GW 496", state: "Gujarat", district: "Rajkot", market: "Rajkot APMC", basePrice: 2560, slopePerDay: 2.6, amplitude: 32, spreadPct: 0.06, phase: 0.4 },
  { crop: "Wheat", variety: "Sharbati", state: "Gujarat", district: "Junagadh", market: "Junagadh APMC", basePrice: 2620, slopePerDay: 2.1, amplitude: 28, spreadPct: 0.06, phase: 1.4 },
  { crop: "Wheat", variety: "Lokwan", state: "Madhya Pradesh", district: "Indore", market: "Indore Mandi", basePrice: 2510, slopePerDay: 1.9, amplitude: 30, spreadPct: 0.07, phase: 2.1 },
  { crop: "Groundnut", variety: "GG 20 Bold", state: "Gujarat", district: "Rajkot", market: "Gondal APMC", basePrice: 6350, slopePerDay: 11.0, amplitude: 110, spreadPct: 0.08, phase: 0.5 },
  { crop: "Groundnut", variety: "G-20", state: "Gujarat", district: "Junagadh", market: "Junagadh APMC", basePrice: 6280, slopePerDay: 9.4, amplitude: 100, spreadPct: 0.08, phase: 1.0 },
  { crop: "Groundnut", variety: "GG 20", state: "Gujarat", district: "Amreli", market: "Amreli APMC", basePrice: 6190, slopePerDay: 8.2, amplitude: 90, spreadPct: 0.09, phase: 1.9 },
  { crop: "Cotton", variety: "Shankar-6", state: "Gujarat", district: "Rajkot", market: "Rajkot APMC", basePrice: 7250, slopePerDay: -5.4, amplitude: 115, spreadPct: 0.07, phase: 0.7 },
  { crop: "Cotton", variety: "Shankar-6", state: "Gujarat", district: "Amreli", market: "Amreli APMC", basePrice: 7180, slopePerDay: -4.8, amplitude: 95, spreadPct: 0.07, phase: 1.5 },
  { crop: "Cumin", variety: "Unjha Bold (Jeera)", state: "Gujarat", district: "Mehsana", market: "Unjha APMC", basePrice: 24800, slopePerDay: 36.0, amplitude: 420, spreadPct: 0.09, phase: 0.3 },
  { crop: "Cumin", variety: "Jeera", state: "Gujarat", district: "Rajkot", market: "Gondal APMC", basePrice: 24250, slopePerDay: 31.0, amplitude: 390, spreadPct: 0.1, phase: 1.2 },
  { crop: "Potato", variety: "Kufri Pukhraj", state: "Gujarat", district: "Banaskantha", market: "Deesa APMC", basePrice: 1480, slopePerDay: 4.5, amplitude: 55, spreadPct: 0.12, phase: 0.6 },
  { crop: "Potato", variety: "Jyoti", state: "Gujarat", district: "Ahmedabad", market: "Ahmedabad (Jamalpur)", basePrice: 1620, slopePerDay: 4.1, amplitude: 60, spreadPct: 0.12, phase: 1.7 },
  { crop: "Tomato", variety: "Desi / Hybrid", state: "Gujarat", district: "Ahmedabad", market: "Ahmedabad (Jamalpur)", basePrice: 1920, slopePerDay: -9.5, amplitude: 180, spreadPct: 0.22, phase: 0.9 },
  { crop: "Tomato", variety: "Hybrid", state: "Gujarat", district: "Surat", market: "Surat APMC", basePrice: 2040, slopePerDay: -7.2, amplitude: 170, spreadPct: 0.2, phase: 1.8 },
  { crop: "Tomato", variety: "Local", state: "Gujarat", district: "Anand", market: "Anand APMC", basePrice: 1860, slopePerDay: -6.4, amplitude: 155, spreadPct: 0.2, phase: 2.3 },
  { crop: "Mustard", variety: "Yellow / Black", state: "Gujarat", district: "Mehsana", market: "Unjha APMC", basePrice: 5450, slopePerDay: 4.8, amplitude: 65, spreadPct: 0.06, phase: 0.1 },
  { crop: "Bajra", variety: "Pearl Millet", state: "Gujarat", district: "Banaskantha", market: "Deesa APMC", basePrice: 2380, slopePerDay: 1.2, amplitude: 35, spreadPct: 0.07, phase: 1.3 },
];

/**
 * Generates deterministic 45-day sample APMC history for testing charts and forecasts.
 * Every record is explicitly marked `isDemo: true` and `source: DEMO_MANDI_SOURCE`.
 */
export function generateDemoMandiHistory(now = new Date(), days = 45): MandiHistoryRow[] {
  const rows: MandiHistoryRow[] = [];
  // Normalize to UTC midnight so dates are deterministic.
  const endUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

  for (const spec of DEMO_SPECS) {
    for (let offset = days - 1; offset >= 0; offset -= 1) {
      const dateMs = endUtc - offset * 86_400_000;
      const d = new Date(dateMs);
      // Skip Sundays (APMC weekly closure) for realistic trading calendars
      if (d.getUTCDay() === 0) continue;

      const dayIndex = days - 1 - offset;
      const seasonalWave =
        Math.sin(dayIndex * 0.35 + spec.phase) * spec.amplitude +
        Math.cos(dayIndex * 0.72 + spec.phase * 1.3) * (spec.amplitude * 0.35);

      const modal = Math.max(
        200,
        Math.round((spec.basePrice + spec.slopePerDay * dayIndex + seasonalWave) / 5) * 5,
      );
      const halfSpread = Math.max(25, Math.round((modal * spec.spreadPct) / 2 / 5) * 5);
      const minPrice = Math.max(100, modal - halfSpread);
      const maxPrice = modal + halfSpread;

      rows.push({
        crop: spec.crop,
        variety: spec.variety,
        state: spec.state,
        district: spec.district,
        market: spec.market,
        date: d.toISOString().slice(0, 10),
        price: modal,
        minPrice,
        maxPrice,
        unit: "INR per quintal",
        sourceType: "demo",
        isDemo: true,
        source: DEMO_MANDI_SOURCE,
      });
    }
  }

  return rows.sort((a, b) => a.date.localeCompare(b.date));
}

export function parseMandiDate(value: string): string | null {
  const input = value.trim();
  let match = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(input);
  if (match) {
    const [, y, m, d] = match;
    const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
    return date.getUTCFullYear() === Number(y) &&
      date.getUTCMonth() === Number(m) - 1 &&
      date.getUTCDate() === Number(d)
      ? `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`
      : null;
  }
  match = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(input);
  if (match) {
    const [, d, m, y] = match;
    const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
    return date.getUTCFullYear() === Number(y) &&
      date.getUTCMonth() === Number(m) - 1 &&
      date.getUTCDate() === Number(d)
      ? `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`
      : null;
  }
  return null;
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let value = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"' && line[index + 1] === '"' && quoted) {
      value += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      cells.push(value.trim());
      value = "";
    } else {
      value += char;
    }
  }
  cells.push(value.trim());
  return cells;
}

function normalizeHeader(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function parsePriceCell(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[₹,\s]/g, "");
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) && num > 0 ? num : null;
}

export function parseMandiCsv(csv: string): { rows: MandiHistoryRow[]; errors: number } {
  const lines = csv
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((line) => line.trim());
  if (lines.length < 2) return { rows: [], errors: 0 };

  const headers = parseCsvLine(lines[0]!).map(normalizeHeader);
  const findColumn = (names: string[]) => headers.findIndex((header) => names.includes(header));

  const cropIndex = findColumn(["crop", "commodity", "cropname", "commodityname"]);
  const varietyIndex = findColumn(["variety", "cropvariety"]);
  const dateIndex = findColumn(["date", "arrivaldate", "marketdate", "reporteddate"]);
  const modalIndex = findColumn(["modalprice", "modal", "price", "modalpriceperquintal", "modalx0020price"]);
  const minIndex = findColumn(["minprice", "min", "minimumprice", "minx0020price"]);
  const maxIndex = findColumn(["maxprice", "max", "maximumprice", "maxx0020price"]);
  const stateIndex = findColumn(["state", "statename"]);
  const districtIndex = findColumn(["district", "districtname"]);
  const marketIndex = findColumn(["market", "mandi", "marketname", "apmc"]);

  if (cropIndex < 0 || dateIndex < 0 || modalIndex < 0) {
    throw new Error(
      "CSV needs commodity/crop, arrival_date/date, and modal_price/price columns.",
    );
  }

  const rows: MandiHistoryRow[] = [];
  let errors = 0;

  for (const line of lines.slice(1)) {
    const cells = parseCsvLine(line);
    const crop = cells[cropIndex]?.trim();
    const date = parseMandiDate(cells[dateIndex] ?? "");
    const modal = parsePriceCell(cells[modalIndex]);
    if (!crop || !date || modal === null) {
      errors += 1;
      continue;
    }

    const minParsed = minIndex >= 0 ? parsePriceCell(cells[minIndex]) : null;
    const maxParsed = maxIndex >= 0 ? parsePriceCell(cells[maxIndex]) : null;
    if (minParsed !== null && maxParsed !== null && minParsed > maxParsed) {
      errors += 1;
      continue;
    }

    const minPrice = minParsed !== null ? Math.min(minParsed, modal) : modal;
    const maxPrice = maxParsed !== null ? Math.max(maxParsed, modal) : modal;

    rows.push({
      crop,
      variety: varietyIndex >= 0 ? cells[varietyIndex]?.trim() || undefined : undefined,
      date,
      price: modal,
      minPrice,
      maxPrice,
      unit: "INR per quintal",
      state: stateIndex >= 0 ? cells[stateIndex]?.trim() ?? "" : "",
      district: districtIndex >= 0 ? cells[districtIndex]?.trim() ?? "" : "",
      market: marketIndex >= 0 ? cells[marketIndex]?.trim() ?? "" : "",
      sourceType: "csv",
      isDemo: false,
      source: CSV_MANDI_SOURCE,
    });
  }

  return { rows, errors };
}

function fitLinearTrend(ordered: MandiHistoryRow[]) {
  const firstMs = Date.parse(`${ordered[0]!.date}T00:00:00Z`);
  const points = ordered.map((row) => ({
    x: (Date.parse(`${row.date}T00:00:00Z`) - firstMs) / 86_400_000,
    y: row.price,
  }));
  const meanX = points.reduce((sum, p) => sum + p.x, 0) / points.length;
  const meanY = points.reduce((sum, p) => sum + p.y, 0) / points.length;
  const varianceX = points.reduce((sum, p) => sum + (p.x - meanX) ** 2, 0);
  if (varianceX === 0) return null;

  const slope =
    points.reduce((sum, p) => sum + (p.x - meanX) * (p.y - meanY), 0) / varianceX;
  const intercept = meanY - slope * meanX;
  const residuals = points.map((p) => p.y - (intercept + slope * p.x));
  const sse = residuals.reduce((sum, r) => sum + r ** 2, 0);
  const sst = points.reduce((sum, p) => sum + (p.y - meanY) ** 2, 0);
  const rmse = Math.sqrt(sse / Math.max(1, points.length - 2));
  const rSquared = sst === 0 ? 0 : Math.max(0, Math.min(1, 1 - sse / sst));
  const latestX = points[points.length - 1]!.x;

  return { firstMs, slope, intercept, rmse, rSquared, latestX };
}

function simpleMovingAverage(values: number[], windowSize: number): number | null {
  if (values.length < Math.min(3, windowSize)) return null;
  const slice = values.slice(-Math.min(windowSize, values.length));
  return slice.reduce((sum, v) => sum + v, 0) / slice.length;
}

function exponentialMovingAverage(values: number[], windowSize: number): number | null {
  if (values.length < 3) return null;
  const k = 2 / (windowSize + 1);
  let ema = values[0]!;
  for (let i = 1; i < values.length; i += 1) {
    ema = values[i]! * k + ema * (1 - k);
  }
  return ema;
}

function priceChangePct(ordered: MandiHistoryRow[], lookbackDays: number): number | null {
  if (ordered.length < 2) return null;
  const latest = ordered[ordered.length - 1]!;
  const targetMs = Date.parse(`${latest.date}T00:00:00Z`) - lookbackDays * 86_400_000;
  let baseline = ordered[0]!;
  for (const row of ordered) {
    if (Date.parse(`${row.date}T00:00:00Z`) <= targetMs) {
      baseline = row;
    }
  }
  if (baseline.date === latest.date || baseline.price <= 0) return null;
  return ((latest.price - baseline.price) / baseline.price) * 100;
}

export interface MandiFilterOptions {
  crop?: string;
  state?: string;
  district?: string;
  market?: string;
  date?: string;
}

function includesFolded(haystack: string, needle?: string): boolean {
  if (!needle || !needle.trim()) return true;
  return haystack.toLowerCase().includes(needle.trim().toLowerCase());
}

export function filterMandiHistory(
  history: MandiHistoryRow[],
  filters: MandiFilterOptions = {},
): MandiHistoryRow[] {
  return history.filter(
    (row) =>
      includesFolded(row.crop, filters.crop) &&
      includesFolded(row.state, filters.state) &&
      includesFolded(row.district, filters.district) &&
      includesFolded(row.market, filters.market) &&
      (!filters.date || row.date === filters.date),
  );
}

/**
 * Computes statistical mandi forecasts (SMA7, SMA14, EMA7, linear trend +
 * damped horizon bands, and backtest comparison against recent actual prices).
 * Returns empty for groups with < 6 observations or < 3 unique dates.
 */
export function buildMandiForecasts(
  history: MandiHistoryRow[],
  filters: MandiFilterOptions = {},
): MandiForecast[] {
  const filtered = filterMandiHistory(history, filters);
  const groups = new Map<string, MandiHistoryRow[]>();

  for (const row of filtered) {
    const key = [
      row.sourceType,
      row.crop.toLowerCase(),
      row.state.toLowerCase(),
      row.district.toLowerCase(),
      row.market.toLowerCase(),
    ].join("|");
    const group = groups.get(key) ?? [];
    group.push(row);
    groups.set(key, group);
  }

  const forecasts: MandiForecast[] = [];

  for (const [key, rows] of groups.entries()) {
    const ordered = [...rows].sort((a, b) => a.date.localeCompare(b.date));
    const uniqueDates = new Set(ordered.map((r) => r.date)).size;
    if (ordered.length < 6 || uniqueDates < 3) continue;

    const fit = fitLinearTrend(ordered);
    if (!fit) continue;

    const prices = ordered.map((r) => r.price);
    const mean = prices.reduce((s, v) => s + v, 0) / prices.length;
    const volatility = Math.sqrt(
      prices.reduce((s, v) => s + (v - mean) ** 2, 0) / prices.length,
    );

    const latest = ordered[ordered.length - 1]!;
    const sma7 = simpleMovingAverage(prices, 7);
    const sma14 = simpleMovingAverage(prices, 14);
    const ema7 = exponentialMovingAverage(prices, 7);

    // Blend linear trend anchor with EMA7 to avoid extreme sensitivity to a single noisy tail day.
    const anchorPrice = ema7 !== null ? 0.55 * (fit.intercept + fit.slope * fit.latestX) + 0.45 * ema7 : latest.price;
    const relativeSlopePct = latest.price > 0 ? (fit.slope / latest.price) * 100 : 0;
    const trendDirection: MandiForecast["trendDirection"] =
      relativeSlopePct > 0.08 ? "rising" : relativeSlopePct < -0.08 ? "falling" : "stable";

    const reliability: MandiForecast["reliability"] =
      ordered.length >= 25 && uniqueDates >= 18
        ? "Higher"
        : ordered.length >= 12 && uniqueDates >= 8
          ? "Moderate"
          : "Low";

    const horizons: Array<7 | 15 | 30> = [7, 15, 30];
    const predictions = horizons.map((days) => {
      // Gentle damping on longer 30-day extrapolation so steep short slopes don't overshoot unrealistically.
      const effectiveDays = days <= 15 ? days : 15 + (days - 15) * 0.75;
      const predicted = Math.max(50, Math.round(anchorPrice + fit.slope * effectiveDays));
      const margin = Math.max(
        fit.rmse * 1.28 * Math.sqrt(1 + days / 30),
        predicted * 0.03,
      );
      return {
        days,
        price: predicted,
        low: Math.max(50, Math.round(predicted - margin)),
        high: Math.round(predicted + margin),
      };
    });

    // Out-of-sample holdout backtest against the most recent actual observations
    let backtest: MandiForecast["backtest"] = null;
    if (ordered.length >= 12 && uniqueDates >= 8) {
      const holdoutCount = Math.min(5, Math.floor(ordered.length / 4));
      const trainRows = ordered.slice(0, ordered.length - holdoutCount);
      const testRows = ordered.slice(ordered.length - holdoutCount);
      const trainFit = fitLinearTrend(trainRows);
      if (trainFit) {
        const points: MandiBacktestPoint[] = testRows.map((row) => {
          const x = (Date.parse(`${row.date}T00:00:00Z`) - trainFit.firstMs) / 86_400_000;
          const predictedPrice = Math.max(
            50,
            Math.round(trainFit.intercept + trainFit.slope * x),
          );
          return {
            date: row.date,
            actualPrice: row.price,
            predictedPrice,
          };
        });
        const mae =
          points.reduce((sum, p) => sum + Math.abs(p.actualPrice - p.predictedPrice), 0) /
          points.length;
        const mapePct =
          (points.reduce(
            (sum, p) =>
              sum + Math.abs(p.actualPrice - p.predictedPrice) / Math.max(1, p.actualPrice),
            0,
          ) /
            points.length) *
          100;
        backtest = {
          mae: Math.round(mae),
          mapePct: Math.round(mapePct * 10) / 10,
          points,
        };
      }
    }

    const series: MandiSeriesPoint[] = ordered.map((row, idx) => {
      const windowStart = Math.max(0, idx - 6);
      const slice = ordered.slice(windowStart, idx + 1);
      const sma =
        slice.length >= 3
          ? Math.round(slice.reduce((s, r) => s + r.price, 0) / slice.length)
          : null;
      return {
        date: row.date,
        modalPrice: row.price,
        minPrice: row.minPrice,
        maxPrice: row.maxPrice,
        sma7: sma,
      };
    });

    forecasts.push({
      key,
      crop: latest.crop,
      state: latest.state,
      district: latest.district,
      market: latest.market,
      location:
        [latest.market, latest.district, latest.state].filter(Boolean).join(", ") ||
        "Location not supplied",
      sourceType: latest.sourceType,
      isDemo: latest.isDemo,
      source: latest.source,
      samples: ordered.length,
      uniqueDates,
      firstDate: ordered[0]!.date,
      lastDate: latest.date,
      latestPrice: latest.price,
      minObserved: Math.min(...ordered.map((r) => r.minPrice)),
      maxObserved: Math.max(...ordered.map((r) => r.maxPrice)),
      sma7: sma7 !== null ? Math.round(sma7) : null,
      sma14: sma14 !== null ? Math.round(sma14) : null,
      ema7: ema7 !== null ? Math.round(ema7) : null,
      change7dPct:
        priceChangePct(ordered, 7) !== null
          ? Math.round(priceChangePct(ordered, 7)! * 10) / 10
          : null,
      change30dPct:
        priceChangePct(ordered, 30) !== null
          ? Math.round(priceChangePct(ordered, 30)! * 10) / 10
          : null,
      volatility: Math.round(volatility),
      slopePerDay: Math.round(fit.slope * 10) / 10,
      trendDirection,
      rSquared: fit.rSquared,
      reliability,
      predictions,
      backtest,
      series,
    });
  }

  return forecasts.sort((a, b) => b.samples - a.samples || a.crop.localeCompare(b.crop));
}

export function compareMandiMarkets(
  history: MandiHistoryRow[],
  filters: MandiFilterOptions = {},
): MandiMarketComparisonRow[] {
  const filtered = filterMandiHistory(history, filters);
  const groups = new Map<string, MandiHistoryRow[]>();
  for (const row of filtered) {
    const key = [row.sourceType, row.crop.toLowerCase(), row.state.toLowerCase(), row.district.toLowerCase(), row.market.toLowerCase()].join("|");
    const list = groups.get(key) ?? [];
    list.push(row);
    groups.set(key, list);
  }

  const comparison: MandiMarketComparisonRow[] = [];
  for (const rows of groups.values()) {
    const ordered = [...rows].sort((a, b) => a.date.localeCompare(b.date));
    const latest = ordered[ordered.length - 1]!;
    const ch7 = priceChangePct(ordered, 7);
    comparison.push({
      crop: latest.crop,
      state: latest.state,
      district: latest.district,
      market: latest.market,
      latestDate: latest.date,
      latestModalPrice: latest.price,
      minPrice: latest.minPrice,
      maxPrice: latest.maxPrice,
      change7dPct: ch7 !== null ? Math.round(ch7 * 10) / 10 : null,
      isDemo: latest.isDemo,
      source: latest.source,
    });
  }

  return comparison.sort((a, b) => a.crop.localeCompare(b.crop) || b.latestModalPrice - a.latestModalPrice);
}
