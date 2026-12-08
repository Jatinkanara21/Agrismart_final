import { Router, type IRouter } from "express";
import { z } from "@workspace/api-zod";
import {
  buildMandiForecasts,
  compareMandiMarkets,
  generateDemoMandiHistory,
  parseMandiCsv,
} from "@workspace/agri-core";
import { requireDbUser } from "../lib/auth";
import { fetchOfficialMarketPrices } from "../lib/gov-market-prices";
import { recordServiceError } from "../lib/telemetry";

const router: IRouter = Router();

const MarketQuerySchema = z.object({
  crop: z.string().trim().max(80).optional(),
  state: z.string().trim().max(80).optional(),
  district: z.string().trim().max(80).optional(),
  market: z.string().trim().max(120).optional(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

const ForecastBodySchema = z.object({
  csv: z.string().max(2_000_000).optional(),
  crop: z.string().trim().max(80).optional(),
  state: z.string().trim().max(80).optional(),
  district: z.string().trim().max(80).optional(),
  market: z.string().trim().max(120).optional(),
  includeDemo: z.boolean().optional(),
});

router.get("/market-prices", requireDbUser, async (req, res): Promise<void> => {
  const params = MarketQuerySchema.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const feed = await fetchOfficialMarketPrices(params.data);
  if (feed.status === "unavailable") {
    req.log.warn({ source: feed.source }, "Official mandi price feed unavailable");
    recordServiceError({
      service: "data.gov.in / AGMARKNET",
      method: req.method,
      path: req.originalUrl,
      statusCode: 503,
      message: feed.message,
    });
  }
  res.json(feed);
});

router.get("/market-prices/demo", requireDbUser, (req, res): Promise<void> | void => {
  const params = MarketQuerySchema.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const demoRows = generateDemoMandiHistory();
  const forecasts = buildMandiForecasts(demoRows, params.data);
  const comparisons = compareMandiMarkets(demoRows, params.data);

  res.json({
    isDemo: true,
    label: "DEMO / SIMULATED",
    disclaimer:
      "Synthetic Gujarat & India APMC sample dataset for testing charts and statistical trend forecasts. Not official government market prices.",
    totalRecords: demoRows.length,
    records: demoRows,
    forecasts,
    comparisons,
  });
});

router.post("/market-prices/forecast", requireDbUser, (req, res): Promise<void> | void => {
  const parsed = ForecastBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { csv, includeDemo = false, ...filters } = parsed.data;
  try {
    const csvParsed = csv ? parseMandiCsv(csv) : { rows: [], errors: 0 };
    const demoRows = includeDemo ? generateDemoMandiHistory() : [];
    const forecasts = [
      ...(csvParsed.rows.length > 0 ? buildMandiForecasts(csvParsed.rows, filters) : []),
      ...(demoRows.length > 0 ? buildMandiForecasts(demoRows, filters) : []),
    ];
    const comparisons = [
      ...(csvParsed.rows.length > 0 ? compareMandiMarkets(csvParsed.rows, filters) : []),
      ...(demoRows.length > 0 ? compareMandiMarkets(demoRows, filters) : []),
    ];
    res.json({
      importedRows: csvParsed.rows.length,
      rejectedRows: csvParsed.errors,
      forecasts,
      comparisons,
      methodology:
        "Statistical trend + 7-day/14-day moving average + damped 7/15/30-day extrapolation with holdout backtest. Estimates only — not a guaranteed price.",
    });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "Could not parse mandi CSV data",
    });
  }
});

export default router;
