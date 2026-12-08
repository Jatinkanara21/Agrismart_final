import test from "node:test";
import assert from "node:assert/strict";
import {
  buildFallbackWeatherForecast,
  buildMandiForecasts,
  buildWeatherForecast,
  compareMandiMarkets,
  DEMO_MANDI_SOURCE,
  generateDemoMandiHistory,
  getOfflineAgriBotReply,
  parseMandiCsv,
  predictCropYield,
  recommendCrops,
  recommendFertilizer,
} from "../lib/agri-core/src/index.ts";

test("generateDemoMandiHistory labels all records DEMO / SIMULATED and covers Gujarat crops", () => {
  const rows = generateDemoMandiHistory(new Date("2026-12-08T00:00:00Z"), 45);
  assert.ok(rows.length > 200);
  assert.ok(rows.every((r) => r.isDemo === true && r.source === DEMO_MANDI_SOURCE));
  const crops = new Set(rows.map((r) => r.crop));
  for (const expected of ["Onion", "Wheat", "Groundnut", "Cotton", "Cumin", "Potato", "Tomato"]) {
    assert.ok(crops.has(expected), `Missing demo crop: ${expected}`);
  }
  const gujaratRows = rows.filter((r) => r.state === "Gujarat");
  assert.ok(gujaratRows.length > 150);
});

test("parseMandiCsv parses valid dates/prices and skips invalid rows", () => {
  const csv = [
    "commodity,arrival_date,min_price,max_price,modal_price,state,district,market",
    "Onion,20/11/2026,1800,2200,2050,Gujarat,Bhavnagar,Mahuva APMC",
    "Onion,2026-11-21,1850,2250,2100,Gujarat,Bhavnagar,Mahuva APMC",
    "Onion,bad-date,1800,2200,2000,Gujarat,Bhavnagar,Mahuva APMC",
    "Onion,22/11/2026,2500,2000,2100,Gujarat,Bhavnagar,Mahuva APMC",
  ].join("\n");

  const parsed = parseMandiCsv(csv);
  assert.equal(parsed.rows.length, 2);
  assert.equal(parsed.errors, 2);
  assert.equal(parsed.rows[0]?.date, "2026-11-20");
  assert.equal(parsed.rows[1]?.date, "2026-11-21");
  assert.equal(parsed.rows[0]?.isDemo, false);
});

test("buildMandiForecasts enforces minimum history and computes SMA, EMA, 7/15/30d and backtest", () => {
  const tooSmall = parseMandiCsv(
    [
      "commodity,arrival_date,modal_price,state,district,market",
      "Wheat,2026-11-01,2500,Gujarat,Rajkot,Rajkot APMC",
      "Wheat,2026-11-02,2510,Gujarat,Rajkot,Rajkot APMC",
    ].join("\n"),
  ).rows;
  assert.equal(buildMandiForecasts(tooSmall).length, 0);

  const demoRows = generateDemoMandiHistory(new Date("2026-12-08T00:00:00Z"), 45);
  const forecasts = buildMandiForecasts(demoRows, { crop: "Groundnut", state: "Gujarat" });
  assert.ok(forecasts.length >= 2);
  const first = forecasts[0]!;
  assert.equal(first.predictions.length, 3);
  assert.deepEqual(
    first.predictions.map((p) => p.days),
    [7, 15, 30],
  );
  assert.ok(first.sma7 !== null && first.sma14 !== null && first.ema7 !== null);
  assert.ok(first.backtest !== null && first.backtest.points.length >= 3);
  assert.ok(first.predictions.every((p) => p.low <= p.price && p.price <= p.high));

  const compared = compareMandiMarkets(demoRows, { crop: "Groundnut", state: "Gujarat" });
  assert.ok(compared.length >= 2);
});

test("recommendCrops returns ranked crops with reasons and growing conditions", () => {
  const res = recommendCrops({
    state: "Gujarat",
    district: "Rajkot",
    soilType: "loamy",
    season: "rabi",
    irrigation: "limited",
    ph: 7.2,
  });
  assert.ok(res.recommendations.length > 0);
  const names = res.recommendations.map((r) => r.cropName);
  assert.ok(names.some((n) => n.includes("Cumin") || n.includes("Wheat")));
  assert.ok(res.recommendations[0]!.reasons.length > 0);
});

test("predictCropYield computes quintals, kg, uncertainty and factor breakdown", () => {
  const res = predictCropYield({
    cropName: "Groundnut",
    areaAcres: 4,
    soilType: "loamy",
    irrigation: "drip",
    nutrientLevel: "balanced",
    weatherOutlook: "favorable",
    seedPractice: "improved_certified",
    expectedPricePerQuintal: 6200,
  });
  assert.ok(res.estimatedQuintalsPerAcre > 0);
  assert.equal(res.totalEstimatedKg, Math.round(res.totalEstimatedQuintals * 100));
  assert.ok(res.totalLowQuintals < res.totalEstimatedQuintals);
  assert.ok(res.totalHighQuintals > res.totalEstimatedQuintals);
  assert.ok(res.estimatedGrossInr !== null && res.estimatedGrossInr.mid > 0);
  assert.equal(res.factors.length, 5);
});

test("recommendFertilizer, weather forecast & fallback, and trilingual AgriBot work safely", () => {
  const fert = recommendFertilizer({
    soilType: "sandy",
    nitrogen: 20,
    phosphorus: 15,
    potassium: 50,
    ph: 7.1,
    cropName: "Cotton",
  });
  assert.ok(fert.fertilizerName.includes("DAP"));

  const liveWeather = buildWeatherForecast(
    {
      current: {
        temperature_2m: 39,
        relative_humidity_2m: 45,
        wind_speed_10m: 8,
        weather_code: 0,
        precipitation: 0,
      },
      daily: {
        time: ["2026-12-08"],
        temperature_2m_max: [39],
        temperature_2m_min: [24],
        precipitation_sum: [0],
        weather_code: [0],
      },
    },
    23.02,
    72.57,
    "Ahmedabad, Gujarat",
  );
  assert.equal(liveWeather.isFallback, false);
  assert.ok(liveWeather.alerts.some((a) => a.title.includes("Heat")));

  const fallback = buildFallbackWeatherForecast(23.02, 72.57, "Ahmedabad");
  assert.equal(fallback.isFallback, true);

  const en = getOfflineAgriBotReply("Tell me about PM-KISAN subsidy scheme", "en");
  assert.equal(en.language, "en");
  assert.ok(en.reply.toLowerCase().includes("never invent"));

  const hi = getOfflineAgriBotReply("गुजरात मंडी भाव कैसे देखें?", "hi");
  assert.equal(hi.language, "hi");

  const gu = getOfflineAgriBotReply("ગુજરાત મંડી ભાવ કેવી રીતે જોવા?", "gu");
  assert.equal(gu.language, "gu");
});
