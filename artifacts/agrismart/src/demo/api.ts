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
  buildWeatherForecast,
  openMeteoUrl,
  recommendFertilizer,
  toDateString,
  toOptionalDateString,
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
  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (state !== undefined) user.state = state;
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
<<<<<<< HEAD
    salePricePerKg: parsed.data.salePricePerKg ?? null,
=======
>>>>>>> 68a7b26b46b9521bb390ffa41d5516464e05377a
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
<<<<<<< HEAD
    salePricePerKg: parsed.data.salePricePerKg ?? null,
=======
>>>>>>> 68a7b26b46b9521bb390ffa41d5516464e05377a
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
<<<<<<< HEAD
  let analysis;
  try {
    analysis = analyzeImageForDisease(imageBase64);
  } catch (err) {
    return fail(422, err instanceof Error ? err.message : 'Disease analysis failed');
  }
=======
  const analysis = analyzeImageForDisease(imageBase64);
>>>>>>> 68a7b26b46b9521bb390ffa41d5516464e05377a
  const detection = {
    id: nextId(ctx.db, 'detections'),
    farmId,
    cropId: cropId ?? null,
    imageUrl: imageBase64.startsWith('data:') ? imageBase64 : `data:image/jpeg;base64,${imageBase64}`,
    ...analysis,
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
// when the key is missing, we show no prices rather than invent any.
route('GET', '/market-prices', () =>
  ok({
    status: 'unavailable',
    source: MARKET_PRICE_SOURCE,
    sourceUrl: MARKET_PRICE_SOURCE_URL,
    retrievedAt: null,
    message:
      'Live mandi prices are not available in the static GitHub Pages demo: the official data.gov.in feed needs a private API key, which cannot be stored safely in a public website. Run the API server with DATA_GOV_IN_API_KEY set to see real prices. No prices are shown.',
    records: [],
  }),
);

// Weather: Open-Meteo allows direct browser requests, so this one is live.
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
    return fail(502, 'Could not fetch weather data');
  }
});

<<<<<<< HEAD
// Same rule as the real API (routes/dashboard.ts): harvested crops that have a
// yield and a sale price count as revenue; their linked expenses are the cost.
function profitOf(crops: DemoDb['crops'], expenses: DemoDb['expenses']) {
  const sold = crops.filter((c) => c.status === 'harvested' && c.actualYield != null && c.salePricePerKg != null);
  const totalRevenue = sold.reduce((sum, c) => sum + c.actualYield! * c.salePricePerKg!, 0);
  const ids = new Set(sold.map((c) => c.id));
  const costs = expenses.filter((e) => e.cropId != null && ids.has(e.cropId)).reduce((sum, e) => sum + e.amount, 0);
  return { totalRevenue, estimatedProfit: totalRevenue - costs };
}

=======
>>>>>>> 68a7b26b46b9521bb390ffa41d5516464e05377a
// Dashboard
route('GET', '/dashboard', ({ db, userId }) => {
  const farms = farmsOf(db, userId);
  const mine = new Set(farms.map((f) => f.id));
  const crops = db.crops.filter((c) => mine.has(c.farmId));
  const expenses = db.expenses.filter((e) => mine.has(e.farmId));
  const today = new Date().toISOString().slice(0, 10);

  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const categoryMap: Record<string, number> = {};
  expenses.forEach((e) => (categoryMap[e.category] = (categoryMap[e.category] ?? 0) + e.amount));

  const recent = db.detections.filter((d) => mine.has(d.farmId)).sort(newest).slice(0, 5);
  const upcomingHarvests = crops
    .filter((c) => c.status === 'growing' && c.harvestDate && c.harvestDate >= today)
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
<<<<<<< HEAD
    ...profitOf(crops, expenses),
=======
    // Same simplified placeholder the real API uses (see routes/dashboard.ts).
    estimatedProfit: totalExpenses * 2.5,
>>>>>>> 68a7b26b46b9521bb390ffa41d5516464e05377a
    recentAlerts: recent
      .filter((d) => !d.isHealthy)
      .map((d) => ({
        id: d.id,
        type: 'disease' as const,
        message: `${d.diseaseName} detected (${Math.round(d.confidence * 100)}% confidence)`,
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
