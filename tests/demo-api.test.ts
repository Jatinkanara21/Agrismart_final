import test from "node:test";
import assert from "node:assert/strict";

const store = new Map<string, string>();
(globalThis as unknown as { window: Record<string, unknown> }).window = {
  localStorage: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  },
};

test("Demo API enforces session auth, admin roles, mandi separation, and end-to-end farm/advisory flows", async () => {
  const { handleApiRequest } = await import("../artifacts/agrismart/src/demo/api.ts");
  const { DEMO_ADMIN_EMAIL, DEMO_FARMER_EMAIL, findUserByEmail, resetDb, setSessionUserId } = await import(
    "../artifacts/agrismart/src/demo/db.ts"
  );

  resetDb();

  const unauth = await handleApiRequest("GET", "/farms", new URLSearchParams(), undefined);
  assert.equal(unauth.status, 401);

  const farmer = findUserByEmail(DEMO_FARMER_EMAIL)!;
  setSessionUserId(farmer.id);

  const forbidden = await handleApiRequest("GET", "/admin/status", new URLSearchParams(), undefined);
  assert.equal(forbidden.status, 403);

  const official = await handleApiRequest("GET", "/market-prices", new URLSearchParams(), undefined);
  assert.equal(official.status, 200);
  assert.equal((official.body as { status: string }).status, "unavailable");

  const demoMandi = await handleApiRequest(
    "GET",
    "/market-prices/demo",
    new URLSearchParams({ state: "Gujarat", crop: "Onion" }),
    undefined,
  );
  assert.equal(demoMandi.status, 200);
  const demoBody = demoMandi.body as { isDemo: boolean; label: string; forecasts: unknown[] };
  assert.equal(demoBody.isDemo, true);
  assert.equal(demoBody.label, "DEMO / SIMULATED");
  assert.ok(demoBody.forecasts.length >= 1);

  const rec = await handleApiRequest("POST", "/crop-recommendations", new URLSearchParams(), {
    state: "Gujarat",
    district: "Rajkot",
    soilType: "loamy",
    season: "kharif",
    irrigation: "canal_borewell",
  });
  assert.equal(rec.status, 200);
  assert.ok((rec.body as { recommendations: unknown[] }).recommendations.length > 0);

  const yld = await handleApiRequest("POST", "/yield-predictions", new URLSearchParams(), {
    cropName: "Groundnut",
    areaAcres: 3,
    soilType: "loamy",
    irrigation: "drip",
    nutrientLevel: "balanced",
    weatherOutlook: "favorable",
    seedPractice: "improved_certified",
  });
  assert.equal(yld.status, 200);
  assert.ok((yld.body as { totalEstimatedQuintals: number }).totalEstimatedQuintals > 0);

  const chat = await handleApiRequest("POST", "/chat", new URLSearchParams(), {
    message: "मंडी भाव कैसे देखें?",
    language: "hi",
  });
  assert.equal(chat.status, 200);
  assert.equal((chat.body as { language: string }).language, "hi");

  const admin = findUserByEmail(DEMO_ADMIN_EMAIL)!;
  setSessionUserId(admin.id);
  const adminStatus = await handleApiRequest("GET", "/admin/status", new URLSearchParams(), undefined);
  assert.equal(adminStatus.status, 200);

  const createdAdv = await handleApiRequest("POST", "/admin/advisories", new URLSearchParams(), {
    title: "Test Advisory",
    message: "Check soil moisture before sowing.",
    region: "Gujarat",
    severity: "info",
  });
  assert.equal(createdAdv.status, 201);
});
