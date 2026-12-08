import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";

process.env.DATABASE_URL ??= "postgresql://postgres:postgres@localhost:5432/agrismart_test";
process.env.CLERK_PUBLISHABLE_KEY ??= "pk_test_Y2xlcmsuZXhhbXBsZS5jb20k";
process.env.CLERK_SECRET_KEY ??= "sk_test_dummy_for_unit_tests";

test("API server healthz responds ok and protected endpoints reject unauthenticated requests with 401", async () => {
  const { default: app } = await import("../artifacts/api-server/src/app.ts");
  const server = http.createServer(app);
  const url = await new Promise<string>((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      if (!addr || typeof addr === "string") throw new Error("Unexpected address");
      resolve(`http://127.0.0.1:${addr.port}`);
    });
  });

  try {
    const health = await fetch(`${url}/api/healthz`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { status: "ok" });

    for (const [method, path, body] of [
      ["GET", "/api/market-prices"],
      ["POST", "/api/market-prices/forecast", { csv: "commodity,arrival_date,modal_price\nOnion,2026-11-01,2000" }],
      ["POST", "/api/crop-recommendations", { state: "Gujarat", soilType: "loamy", season: "rabi", irrigation: "limited" }],
      ["POST", "/api/yield-predictions", { cropName: "Wheat", areaAcres: 2, soilType: "loamy", irrigation: "limited", nutrientLevel: "balanced", weatherOutlook: "favorable", seedPractice: "standard" }],
      ["POST", "/api/chat", { message: "hello" }],
      ["POST", "/api/disease-detections", { farmId: 1, imageBase64: "data:image/jpeg;base64,AAAA" }],
      ["GET", "/api/weather?latitude=23.02&longitude=72.57"],
      ["GET", "/api/admin/status"],
      ["GET", "/api/admin/errors"],
    ] as const) {
      const res = await fetch(`${url}${path}`, {
        method,
        headers: body ? { "content-type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      assert.equal(res.status, 401, `${method} ${path} should return 401 when unauthenticated`);
    }
  } finally {
    await new Promise<void>((res) => server.close(() => res()));
  }
});
