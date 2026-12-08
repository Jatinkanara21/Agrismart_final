import {
  AdminUpdateUserRoleBody,
  CreateCropBody,
  CreateDiseaseDetectionBody,
  CreateExpenseBody,
  CreateFarmBody,
  CreateFertilizerRecommendationBody,
  GetExpenseSummaryQueryParams,
  GetWeatherQueryParams,
  ListDiseaseDetectionsQueryParams,
  ListExpensesQueryParams,
  ListFertilizerRecommendationsQueryParams,
  UpdateCropBody,
  UpdateExpenseBody,
  UpdateFarmBody,
} from '@workspace/api-zod';
import {
  analyzeImageForDisease,
  buildFallbackWeatherForecast,
  buildMandiForecasts,
  buildWeatherForecast,
  compareMandiMarkets,
  generateDemoMandiHistory,
  getOfflineAgriBotReply,
  openMeteoGeocodeUrl,
  openMeteoUrl,
  parseMandiCsv,
  predictCropYield,
  recommendCrops,
  recommendFertilizer,
  toDateString,
  toOptionalDateString,
  type AgriBotLang,
  type CropSeason,
  type IrrigationAvailability,
  type OpenMeteoResponse,
} from '@workspace/agri-core';
import { loadDb, nextId, saveDb, type DemoDb } from './db';

/**
 * In-browser implementation of the AgriSmart REST API (see
 * artifacts/api-server). Same routes, same validation, same response shapes.
 */

export interface ApiResult {
  status: number;
  body?: unknown;
}

interface Ctx {
  db: DemoDb;
  userId: number;
  role: string;
  params: Record<string, string>;
  query: Record<string, string>;
  body: unknown;
}

type Handler = (ctx: Ctx) => ApiResult | Promise<ApiResult>;

const ok = (body: unknown, status = 200): ApiResult => ({ status, body });
const fail = (status: number, error: string): ApiResult => ({ status, body: { error } });
const noContent = (): ApiResult => ({ status: 204 });

const MARKET_PRICE_SOURCE = 'Government of India data.gov.in / AGMARKNET';
const MARKET_PRICE_SOURCE_URL =
  'https://www.data.gov.in/catalog/current-daily-price-various-commodities-various-markets-mandi';

// ── helpers ─────────────────────────────────────────────────────────────────

const farmsOf = (db: DemoDb, userId: number) => db.farms.filter((f) => f.userId === userId);
const ownsFarm = (db: DemoDb, userId: number, farmId: number) =>
  db.farms.some((f) => f.id === farmId && f.userId === userId);
const withCount = (db: DemoDb, farm: DemoDb['farms'][number]) => ({
  ...farm,
  cropsCount: db.crops.filter((c) => c.farmId === farm.id).length,
});
const farmIds = (db: DemoDb, userId: number) => new Set(farmsOf(db, userId).map((f) => f.id));
const byCreated = <T extends { createdAt: string }>(a: T, b: T) => a.createdAt.localeCompare(b.createdAt);
const newest = <T extends { createdAt: string }>(a: T, b: T) => b.createdAt.localeCompare(a.createdAt);

function cropForUser(ctx: Ctx, id: number) {
  const crop = ctx.db.crops.find((c) => c.id === id);
  return crop && ownsFarm(ctx.db, ctx.userId, crop.farmId) ? crop : undefined;
}

function expenseForUser(ctx: Ctx, id: number) {
  const expense = ctx.db.expenses.find((e) => e.id === id);
  return expense && ownsFarm(ctx.db, ctx.userId, expense.farmId) ? expense : undefined;
}

const idParam = (ctx: Ctx, name = 'id') => Number(ctx.params[name]);

// ── handlers ────────────────────────────────────────────────────────────────

const handlers: Array<{ method: string; pattern: RegExp; keys: string[]; admin?: boolean; auth?: boolean; run: Handler }> = [];

function route(method: string, path: string, run: Handler, opts: { admin?: boolean; auth?: boolean } = {}) {
  const keys: string[] = [];
  const pattern = new RegExp(
    '^' + path.replace(/:([A-Za-z]+)/g, (_m, key: string) => (keys.push(key), '([^/]+)')) + '/?$',
  );
  handlers.push({ method, pattern, keys, run, auth: opts.auth ?? true, admin: opts.admin });
}

route('GET', '/healthz', () => ok({ status: 'ok' }), { auth: false });

// Profile
route('GET', '/me', ({ db, userId }) => {
  const user = db.users.find((u) => u.id === userId);
  return user ? ok(user) : fail(404, 'User not found');
});
route('PUT', '/me', ({ db, userId, body }) => {
  const user = db.users.find((u) => u.id === userId);
  if (!user) return fail(404, 'User not found');
  const { name, phone, state } = (body ?? {}) as { name?: string; phone?: string; state?: string };
  if (name !== undefined && (!name.trim() || name.trim().length > 120)) {
    return fail(400, 'Name must be 1–120 characters');
  }
  if (name !== undefined) user.name = name.trim();
  if (phone !== undefined) user.phone = phone.trim();
  if (state !== undefined) user.state = state.trim();
  saveDb(db);
  return ok(user);
});

// Farms
route('GET', '/farms', ({ db, userId }) =>
  ok(farmsOf(db, userId).sort(byCreated).map((f) => withCount(db, f))),
);
route('POST', '/farms', ({ db, userId, body }) => {
  const parsed = CreateFarmBody.safeParse(body);
  if (!parsed.success) return fail(400, parsed.error.message);
  const farm = {
    ...parsed.data,
    description: parsed.data.description ?? null,
    id: nextId(db, 'farms'),
    userId,
    createdAt: new Date().toISOString(),
  };
  db.farms.push(farm);
  saveDb(db);
  return ok({ ...farm, cropsCount: 0 }, 201);
});
route('GET', '/farms/:id', (ctx) => {
  const farm = farmsOf(ctx.db, ctx.userId).find((f) => f.id === idParam(ctx));
  return farm ? ok(withCount(ctx.db, farm)) : fail(404, 'Farm not found');
});
route('PUT', '/farms/:id', (ctx) => {
  const parsed = UpdateFarmBody.safeParse(ctx.body);
  if (!parsed.success) return fail(400, parsed.error.message);
  const farm = farmsOf(ctx.db, ctx.userId).find((f) => f.id === idParam(ctx));
  if (!farm) return fail(404, 'Farm not found');
  Object.assign(farm, parsed.data, { description: parsed.data.description ?? farm.description ?? null });
  saveDb(ctx.db);
  return ok(withCount(ctx.db, farm));
});
route('DELETE', '/farms/:id', (ctx) => {
  const id = idParam(ctx);
  if (!ownsFarm(ctx.db, ctx.userId, id)) return fail(404, 'Farm not found');
  // Same cascade the Postgres schema defines: crops/expenses go, detections go,
  // recommendations go.
  const cropIds = new Set(ctx.db.crops.filter((c) => c.farmId === id).map((c) => c.id));
  ctx.db.farms = ctx.db.farms.filter((f) => f.id !== id);
  ctx.db.crops = ctx.db.crops.filter((c) => c.farmId !== id);
  ctx.db.expenses = ctx.db.expenses.filter((e) => e.farmId !== id);
  ctx.db.detections = ctx.db.detections.filter((d) => d.farmId !== id);
  ctx.db.recommendations = ctx.db.recommendations.filter((r) => r.farmId !== id);
  ctx.db.expenses.forEach((e) => {
    if (e.cropId && cropIds.has(e.cropId)) e.cropId = null;
  });
  saveDb(ctx.db);
  return noContent();
});

// Crops
route('GET', '/farms/:farmId/crops', (ctx) => {
  const farmId = idParam(ctx, 'farmId');
  if (!ownsFarm(ctx.db, ctx.userId, farmId)) return fail(404, 'Farm not found');
  return ok(ctx.db.crops.filter((c) => c.farmId === farmId).sort(byCreated));
});
route('POST', '/farms/:farmId/crops', (ctx) => {
  const farmId = idParam(ctx, 'farmId');
  if (!ownsFarm(ctx.db, ctx.userId, farmId)) return fail(404, 'Farm not found');
  const parsed = CreateCropBody.safeParse(ctx.body);
  if (!parsed.success) return fail(400, parsed.error.message);
  const crop = {
    ...parsed.data,
    variety: parsed.data.variety ?? null,
    expectedYield: parsed.data.expectedYield ?? null,
    actualYield: parsed.data.actualYield ?? null,
    salePricePerKg: parsed.data.salePricePerKg ?? null,
    notes: parsed.data.notes ?? null,
    plantingDate: toDateString(parsed.data.plantingDate),
    harvestDate: toOptionalDateString(parsed.data.harvestDate) ?? null,
    id: nextId(ctx.db, 'crops'),
    farmId,
    createdAt: new Date().toISOString(),
  };
  ctx.db.crops.push(crop);
  saveDb(ctx.db);
  return ok(crop, 201);
});
route('GET', '/crops/:id', (ctx) => {
  const crop = cropForUser(ctx, idParam(ctx));
  return crop ? ok(crop) : fail(404, 'Crop not found');
});
route('PUT', '/crops/:id', (ctx) => {
  const parsed = UpdateCropBody.safeParse(ctx.body);
  if (!parsed.success) return fail(400, parsed.error.message);
  const crop = cropForUser(ctx, idParam(ctx));
  if (!crop) return fail(404, 'Crop not found');
  Object.assign(crop, parsed.data, {
    salePricePerKg: parsed.data.salePricePerKg ?? null,
    plantingDate: toDateString(parsed.data.plantingDate),
    harvestDate: toOptionalDateString(parsed.data.harvestDate) ?? null,
  });
  saveDb(ctx.db);
  return ok(crop);
});
route('DELETE', '/crops/:id', (ctx) => {
  const crop = cropForUser(ctx, idParam(ctx));
  if (!crop) return fail(404, 'Crop not found');
  ctx.db.crops = ctx.db.crops.filter((c) => c.id !== crop.id);
  ctx.db.expenses.forEach((e) => {
    if (e.cropId === crop.id) e.cropId = null;
  });
  saveDb(ctx.db);
  return noContent();
});

// Expenses (the /summary route must be registered before /:id)
route('GET', '/expenses', (ctx) => {
  const parsed = ListExpensesQueryParams.safeParse(ctx.query);
  if (!parsed.success) return fail(400, parsed.error.message);
  const { farmId, cropId, category, from, to } = parsed.data;
  const mine = farmIds(ctx.db, ctx.userId);
  const fromStr = from ? toDateString(from) : undefined;
  const toStr = to ? toDateString(to) : undefined;
  return ok(
    ctx.db.expenses
      .filter(
        (e) =>
          mine.has(e.farmId) &&
          (farmId === undefined || e.farmId === farmId) &&
          (cropId === undefined || e.cropId === cropId) &&
          (category === undefined || e.category === category) &&
          (fromStr === undefined || e.date >= fromStr) &&
          (toStr === undefined || e.date <= toStr),
      )
      .sort((a, b) => a.date.localeCompare(b.date)),
  );
});
route('GET', '/expenses/summary', (ctx) => {
  const parsed = GetExpenseSummaryQueryParams.safeParse(ctx.query);
  if (!parsed.success) return fail(400, parsed.error.message);
  const { farmId, year } = parsed.data;
  const targetYear = String(year ?? new Date().getFullYear());
  const mine = farmIds(ctx.db, ctx.userId);

  const monthMap: Record<string, number> = {};
  const categoryMap: Record<string, number> = {};
  let totalYear = 0;
  for (const e of ctx.db.expenses) {
    if (!mine.has(e.farmId) || (farmId !== undefined && e.farmId !== farmId)) continue;
    if (!e.date.startsWith(targetYear)) continue;
    const month = e.date.slice(0, 7);
    monthMap[month] = (monthMap[month] ?? 0) + e.amount;
    categoryMap[e.category] = (categoryMap[e.category] ?? 0) + e.amount;
    totalYear += e.amount;
  }
  return ok({
    totalYear,
    byMonth: Object.entries(monthMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, total]) => ({ month, total })),
    byCategory: Object.entries(categoryMap).map(([category, total]) => ({ category, total })),
  });
});
route('GET', '/expenses/:id', (ctx) => {
  const expense = expenseForUser(ctx, idParam(ctx));
  return expense ? ok(expense) : fail(404, 'Expense not found');
});
route('POST', '/expenses', (ctx) => {
  const parsed = CreateExpenseBody.safeParse(ctx.body);
  if (!parsed.success) return fail(400, parsed.error.message);
  if (!ownsFarm(ctx.db, ctx.userId, parsed.data.farmId)) return fail(404, 'Farm not found');
  const expense = {
    ...parsed.data,
    cropId: parsed.data.cropId ?? null,
    description: parsed.data.description ?? null,
    date: toDateString(parsed.data.date),
    id: nextId(ctx.db, 'expenses'),
    createdAt: new Date().toISOString(),
  };
  ctx.db.expenses.push(expense);
  saveDb(ctx.db);
  return ok(expense, 201);
});
route('PUT', '/expenses/:id', (ctx) => {
  const parsed = UpdateExpenseBody.safeParse(ctx.body);
  if (!parsed.success) return fail(400, parsed.error.message);
  const expense = expenseForUser(ctx, idParam(ctx));
  if (!expense) return fail(404, 'Expense not found');
  Object.assign(expense, parsed.data, { date: toDateString(parsed.data.date) });
  saveDb(ctx.db);
  return ok(expense);
});
route('DELETE', '/expenses/:id', (ctx) => {
  const expense = expenseForUser(ctx, idParam(ctx));
  if (!expense) return fail(404, 'Expense not found');
  ctx.db.expenses = ctx.db.expenses.filter((e) => e.id !== expense.id);
  saveDb(ctx.db);
  return noContent();
});

// Disease detection
route('GET', '/disease-detections', (ctx) => {
  const parsed = ListDiseaseDetectionsQueryParams.safeParse(ctx.query);
  if (!parsed.success) return fail(400, parsed.error.message);
  const { farmId, cropId } = parsed.data;
  const mine = farmIds(ctx.db, ctx.userId);
  return ok(
    ctx.db.detections
      .filter(
        (d) =>
          mine.has(d.farmId) &&
          (farmId === undefined || d.farmId === farmId) &&
          (cropId === undefined || d.cropId === cropId),
      )
      .sort(byCreated),
  );
});
route('POST', '/disease-detections', (ctx) => {
  const parsed = CreateDiseaseDetectionBody.safeParse(ctx.body);
  if (!parsed.success) return fail(400, parsed.error.message);
  const { farmId, cropId, imageBase64 } = parsed.data;
  if (!ownsFarm(ctx.db, ctx.userId, farmId)) return fail(404, 'Farm not found');
  let analysis;
  try {
    analysis = analyzeImageForDisease(imageBase64);
  } catch (err) {
    return fail(422, err instanceof Error ? err.message : 'Disease analysis failed');
  }
  const detection = {
    id: nextId(ctx.db, 'detections'),
    farmId,
    cropId: cropId ?? null,
    imageUrl: imageBase64.startsWith('data:') ? imageBase64 : `data:image/jpeg;base64,${imageBase64}`,
    ...analysis,
    analysisSource: 'colour_heuristic',
    createdAt: new Date().toISOString(),
  };
  ctx.db.detections.push(detection);
  // Keep localStorage small: only the 12 newest scans keep their picture.
  ctx.db.detections
    .sort(newest)
    .slice(12)
    .forEach((d) => {
      if (d.imageUrl.length > 2000) d.imageUrl = '';
    });
  saveDb(ctx.db);
  return ok(detection, 201);
});
route('GET', '/disease-detections/:id', (ctx) => {
  const mine = farmIds(ctx.db, ctx.userId);
  const detection = ctx.db.detections.find((d) => d.id === idParam(ctx) && mine.has(d.farmId));
  return detection ? ok(detection) : fail(404, 'Detection not found');
});

// Fertilizer recommendations
route('GET', '/fertilizer-recommendations', (ctx) => {
  const parsed = ListFertilizerRecommendationsQueryParams.safeParse(ctx.query);
  if (!parsed.success) return fail(400, parsed.error.message);
  const mine = farmIds(ctx.db, ctx.userId);
  return ok(
    ctx.db.recommendations
      .filter((r) => mine.has(r.farmId) && (parsed.data.farmId === undefined || r.farmId === parsed.data.farmId))
      .sort(byCreated),
  );
});
route('POST', '/fertilizer-recommendations', (ctx) => {
  const parsed = CreateFertilizerRecommendationBody.safeParse(ctx.body);
  if (!parsed.success) return fail(400, parsed.error.message);
  if (!ownsFarm(ctx.db, ctx.userId, parsed.data.farmId)) return fail(404, 'Farm not found');
  const result = recommendFertilizer(parsed.data);
  const rec = {
    id: nextId(ctx.db, 'recommendations'),
    farmId: parsed.data.farmId,
    soilType: parsed.data.soilType,
    nitrogen: parsed.data.nitrogen,
    phosphorus: parsed.data.phosphorus,
    potassium: parsed.data.potassium,
    ph: parsed.data.ph,
    cropName: parsed.data.cropName ?? null,
    ...result,
    createdAt: new Date().toISOString(),
  };
  ctx.db.recommendations.push(rec);
  saveDb(ctx.db);
  return ok(rec, 201);
});
route('GET', '/fertilizer-recommendations/:id', (ctx) => {
  const mine = farmIds(ctx.db, ctx.userId);
  const rec = ctx.db.recommendations.find((r) => r.id === idParam(ctx) && mine.has(r.farmId));
  return rec ? ok(rec) : fail(404, 'Recommendation not found');
});

// Market prices. The real feed (data.gov.in) needs a private API key, which
// must never be shipped inside a public static site. Like the real server
// when the key is missing, we show no live prices rather than invent any.
route('GET', '/market-prices', () =>
  ok({
    status: 'unavailable',
    source: MARKET_PRICE_SOURCE,
    sourceUrl: MARKET_PRICE_SOURCE_URL,
    retrievedAt: null,
    message:
      'Live official mandi prices are unavailable in the static GitHub Pages demo because data.gov.in requires a private server-side API key. Use the Demo Dataset & Forecast tab below (marked DEMO / SIMULATED) or import an AGMARKNET CSV.',
    records: [],
  }),
);

route('GET', '/market-prices/demo', ({ query }) => {
  const demoRows = generateDemoMandiHistory();
  const filters = {
    crop: query.crop,
    state: query.state,
    district: query.district,
    market: query.market,
    date: query.date,
  };
  return ok({
    isDemo: true,
    label: 'DEMO / SIMULATED',
    disclaimer:
      'Synthetic Gujarat & India APMC sample dataset for testing charts and statistical trend forecasts. Not official government market prices.',
    totalRecords: demoRows.length,
    records: demoRows,
    forecasts: buildMandiForecasts(demoRows, filters),
    comparisons: compareMandiMarkets(demoRows, filters),
  });
});

route('POST', '/market-prices/forecast', ({ body }) => {
  const payload = (body ?? {}) as {
    csv?: string;
    crop?: string;
    state?: string;
    district?: string;
    market?: string;
    includeDemo?: boolean;
  };
  try {
    const csvParsed = payload.csv ? parseMandiCsv(payload.csv) : { rows: [], errors: 0 };
    const demoRows = payload.includeDemo ? generateDemoMandiHistory() : [];
    const filters = {
      crop: payload.crop,
      state: payload.state,
      district: payload.district,
      market: payload.market,
    };
    return ok({
      importedRows: csvParsed.rows.length,
      rejectedRows: csvParsed.errors,
      forecasts: [
        ...(csvParsed.rows.length > 0 ? buildMandiForecasts(csvParsed.rows, filters) : []),
        ...(demoRows.length > 0 ? buildMandiForecasts(demoRows, filters) : []),
      ],
      comparisons: [
        ...(csvParsed.rows.length > 0 ? compareMandiMarkets(csvParsed.rows, filters) : []),
        ...(demoRows.length > 0 ? compareMandiMarkets(demoRows, filters) : []),
      ],
      methodology:
        'Statistical trend + 7-day/14-day moving average + damped 7/15/30-day extrapolation with holdout backtest. Estimates only.',
    });
  } catch (err) {
    return fail(400, err instanceof Error ? err.message : 'Invalid mandi CSV data');
  }
});

// Crop Recommendation, Yield Prediction, AgriBot & Advisories
route('POST', '/crop-recommendations', ({ body }) => {
  const b = (body ?? {}) as Record<string, unknown>;
  if (!b.state || !b.soilType || !b.season || !b.irrigation) {
    return fail(400, 'state, soilType, season, and irrigation are required');
  }
  return ok(
    recommendCrops({
      state: String(b.state),
      district: typeof b.district === 'string' ? b.district : undefined,
      soilType: String(b.soilType),
      season: b.season as CropSeason,
      irrigation: b.irrigation as IrrigationAvailability,
      nitrogen: typeof b.nitrogen === 'number' ? b.nitrogen : undefined,
      phosphorus: typeof b.phosphorus === 'number' ? b.phosphorus : undefined,
      potassium: typeof b.potassium === 'number' ? b.potassium : undefined,
      ph: typeof b.ph === 'number' ? b.ph : undefined,
      temperatureC: typeof b.temperatureC === 'number' ? b.temperatureC : undefined,
      rainfallMm: typeof b.rainfallMm === 'number' ? b.rainfallMm : undefined,
    }),
  );
});

route('POST', '/yield-predictions', ({ body }) => {
  const b = (body ?? {}) as Record<string, unknown>;
  if (!b.cropName || typeof b.areaAcres !== 'number' || b.areaAcres <= 0 || !b.soilType) {
    return fail(400, 'cropName, positive areaAcres, and soilType are required');
  }
  return ok(
    predictCropYield({
      cropName: String(b.cropName),
      areaAcres: b.areaAcres,
      soilType: String(b.soilType),
      irrigation: (b.irrigation as IrrigationAvailability) ?? 'canal_borewell',
      nutrientLevel: (b.nutrientLevel as 'low' | 'balanced' | 'high') ?? 'balanced',
      weatherOutlook: (b.weatherOutlook as 'favorable' | 'dry_stress' | 'excess_rain') ?? 'favorable',
      seedPractice: (b.seedPractice as 'standard' | 'improved_certified') ?? 'standard',
      expectedPricePerQuintal:
        typeof b.expectedPricePerQuintal === 'number' ? b.expectedPricePerQuintal : undefined,
    }),
  );
});

route('POST', '/chat', ({ body }) => {
  const b = (body ?? {}) as { message?: string; language?: AgriBotLang };
  if (!b.message || !b.message.trim()) {
    return fail(400, 'message is required');
  }
  return ok(getOfflineAgriBotReply(b.message, b.language));
});

route('GET', '/advisories', ({ db }) => ok(db.advisories ?? []));

// Weather: Open-Meteo allows direct browser requests, so this one is live.
route('GET', '/weather/geocode', async (ctx) => {
  const q = ctx.query.q?.trim();
  if (!q || q.length < 2) return fail(400, 'Query must be at least 2 characters');
  try {
    const response = await fetch(openMeteoGeocodeUrl(q), { signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = (await response.json()) as {
      results?: Array<{ name: string; admin1?: string; admin2?: string; latitude: number; longitude: number }>;
    };
    return ok({
      results: (data.results ?? []).map((item) => ({
        name: item.name,
        district: item.admin2 ?? item.name,
        state: item.admin1 ?? 'India',
        lat: item.latitude,
        lon: item.longitude,
      })),
    });
  } catch {
    return fail(502, 'Could not search locations right now');
  }
});

route('GET', '/weather', async (ctx) => {
  const parsed = GetWeatherQueryParams.safeParse(ctx.query);
  if (!parsed.success) return fail(400, parsed.error.message);
  const { latitude, longitude, location } = parsed.data;
  try {
    const response = await fetch(openMeteoUrl(latitude, longitude), {
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error(`Open-Meteo API error: ${response.status}`);
    const data = (await response.json()) as OpenMeteoResponse;
    return ok(buildWeatherForecast(data, latitude, longitude, location));
  } catch {
    return ok(
      buildFallbackWeatherForecast(
        latitude,
        longitude,
        location,
        'Open-Meteo weather service is unreachable from this browser. Displaying clearly marked fallback sample forecast.',
      ),
    );
  }
});

// Same rule as the real API (routes/dashboard.ts): harvested crops that have a
// yield and a sale price count as revenue; their linked expenses are the cost.
function profitOf(crops: DemoDb['crops'], expenses: DemoDb['expenses']) {
  const sold = crops.filter((c) => c.status === 'harvested' && c.actualYield != null && c.salePricePerKg != null);
  const totalRevenue = sold.reduce((sum, c) => sum + c.actualYield! * c.salePricePerKg!, 0);
  const ids = new Set(sold.map((c) => c.id));
  const costs = expenses.filter((e) => e.cropId != null && ids.has(e.cropId)).reduce((sum, e) => sum + e.amount, 0);
  return { totalRevenue, estimatedProfit: totalRevenue - costs };
}
// Dashboard
route('GET', '/dashboard', ({ db, userId }) => {
  const farms = farmsOf(db, userId);
  const mine = new Set(farms.map((f) => f.id));
  const crops = db.crops.filter((c) => mine.has(c.farmId));
  const allExpenses = db.expenses.filter((e) => mine.has(e.farmId));
  const today = new Date().toISOString().slice(0, 10);
  const yearStart = `${new Date().getUTCFullYear()}-01-01`;
  const expenses = allExpenses.filter((e) => e.date >= yearStart && e.date <= today);
  const harvestEndDate = new Date(`${today}T00:00:00.000Z`);
  harvestEndDate.setUTCDate(harvestEndDate.getUTCDate() + 30);
  const harvestEnd = harvestEndDate.toISOString().slice(0, 10);

  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const categoryMap: Record<string, number> = {};
  expenses.forEach((e) => (categoryMap[e.category] = (categoryMap[e.category] ?? 0) + e.amount));

  const recent = db.detections.filter((d) => mine.has(d.farmId)).sort(newest).slice(0, 5);
  const upcomingHarvests = crops
    .filter((c) => c.status === 'growing' && c.harvestDate && c.harvestDate >= today && c.harvestDate <= harvestEnd)
    .sort((a, b) => (a.harvestDate ?? '').localeCompare(b.harvestDate ?? ''))
    .slice(0, 5)
    .map((c) => ({
      cropId: c.id,
      cropName: c.name,
      farmName: farms.find((f) => f.id === c.farmId)?.name ?? '',
      harvestDate: c.harvestDate as string,
    }));

  return ok({
    totalFarms: farms.length,
    activeCrops: crops.filter((c) => c.status === 'growing').length,
    totalCrops: crops.length,
    totalExpenses,
    ...profitOf(crops, allExpenses),
    recentAlerts: recent
      .filter((d) => !d.isHealthy)
      .map((d) => ({
        id: d.id,
        type: 'disease' as const,
        message: `Leaf colour screening flagged ${d.diseaseName}; confirm with an agricultural expert.`,
        createdAt: d.createdAt,
      })),
    expenseByCategory: Object.entries(categoryMap).map(([category, total]) => ({ category, total })),
    recentDiseaseDetections: recent,
    upcomingHarvests,
  });
});

// Admin
route(
  'GET',
  '/admin/users',
  ({ db }) =>
    ok(
      [...db.users].sort(byCreated).map((u) => ({
        id: u.id,
        clerkId: u.clerkId,
        email: u.email,
        name: u.name ?? null,
        state: u.state ?? null,
        role: u.role,
        createdAt: u.createdAt,
        farmsCount: db.farms.filter((f) => f.userId === u.id).length,
      })),
    ),
  { admin: true },
);
route(
  'PUT',
  '/admin/users/:id/role',
  (ctx) => {
    const parsed = AdminUpdateUserRoleBody.safeParse(ctx.body);
    if (!parsed.success) return fail(400, parsed.error.message);
    const user = ctx.db.users.find((u) => u.id === idParam(ctx));
    if (!user) return fail(404, 'User not found');
    user.role = parsed.data.role;
    saveDb(ctx.db);
    return ok({
      id: user.id,
      clerkId: user.clerkId,
      email: user.email,
      name: user.name ?? null,
      state: user.state ?? null,
      role: user.role,
      createdAt: user.createdAt,
      farmsCount: ctx.db.farms.filter((f) => f.userId === user.id).length,
    });
  },
  { admin: true },
);

route(
  'GET',
  '/admin/status',
  ({ db }) =>
    ok({
      checkedAt: new Date().toISOString(),
      database: 'demo_localStorage',
      stats: {
        users: db.users.length,
        farms: db.farms.length,
        crops: db.crops.length,
      },
      integrations: {
        clerkAuthConfigured: false,
        dataGovInConfigured: false,
        diseaseInferenceConfigured: false,
        aiChatConfigured: false,
        openMeteoWeather: 'keyless_public_api',
      },
      recentErrorCount: 0,
    }),
  { admin: true },
);

route('GET', '/admin/errors', () => ok([]), { admin: true });

route('GET', '/admin/advisories', ({ db }) => ok(db.advisories ?? []), { admin: true });

route(
  'POST',
  '/admin/advisories',
  ({ db, body, userId }) => {
    const b = (body ?? {}) as { title?: string; message?: string; region?: string; severity?: 'info' | 'warning' | 'urgent' };
    if (!b.title?.trim() || !b.message?.trim()) {
      return fail(400, 'title and message are required');
    }
    const actor = db.users.find((u) => u.id === userId)?.email ?? 'demo_admin';
    if (!db.advisories) db.advisories = [];
    if (!db.seq.advisories) db.seq.advisories = db.advisories.length;
    const item = {
      id: nextId(db, 'advisories'),
      title: b.title.trim(),
      message: b.message.trim(),
      region: b.region?.trim() || 'Gujarat',
      severity: b.severity ?? 'info',
      createdAt: new Date().toISOString(),
      createdBy: actor,
    };
    db.advisories.unshift(item);
    saveDb(db);
    return ok(item, 201);
  },
  { admin: true },
);

route(
  'DELETE',
  '/admin/advisories/:id',
  (ctx) => {
    const id = idParam(ctx);
    const list = ctx.db.advisories ?? [];
    const idx = list.findIndex((a) => a.id === id);
    if (idx < 0) return fail(404, 'Advisory not found');
    list.splice(idx, 1);
    ctx.db.advisories = list;
    saveDb(ctx.db);
    return noContent();
  },
  { admin: true },
);

// ── dispatcher ──────────────────────────────────────────────────────────────

export async function handleApiRequest(
  method: string,
  path: string,
  query: URLSearchParams,
  body: unknown,
): Promise<ApiResult> {
  const db = loadDb();
  const upper = method.toUpperCase();

  for (const h of handlers) {
    if (h.method !== upper) continue;
    const match = h.pattern.exec(path);
    if (!match) continue;

    const user = db.sessionUserId === null ? undefined : db.users.find((u) => u.id === db.sessionUserId);
    if (h.auth && !user) return fail(401, 'Unauthorized');
    if (h.admin && user?.role !== 'admin') return fail(403, 'Forbidden');

    const params: Record<string, string> = {};
    h.keys.forEach((key, i) => (params[key] = decodeURIComponent(match[i + 1] ?? '')));

    return h.run({
      db,
      userId: user?.id ?? 0,
      role: user?.role ?? 'farmer',
      params,
      query: Object.fromEntries(query.entries()),
      body,
    });
  }
  return fail(404, 'Not found');
}
