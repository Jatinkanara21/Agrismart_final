import { Router, type IRouter } from "express";
import { requireDbUser } from "../lib/auth";
import { GetWeatherQueryParams, z } from "@workspace/api-zod";
import { logger } from "../lib/logger";
import { recordServiceError } from "../lib/telemetry";
import {
  buildFallbackWeatherForecast,
  buildWeatherForecast,
  openMeteoGeocodeUrl,
  openMeteoUrl,
  type OpenMeteoResponse,
} from "@workspace/agri-core";

const router: IRouter = Router();

const GeocodeQuerySchema = z.object({
  q: z.string().trim().min(2).max(80),
});

router.get("/weather/geocode", requireDbUser, async (req, res): Promise<void> => {
  const parsed = GeocodeQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  try {
    const response = await fetch(openMeteoGeocodeUrl(parsed.data.q), {
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      throw new Error(`Open-Meteo Geocoding HTTP ${response.status}`);
    }
    const data = (await response.json()) as {
      results?: Array<{
        name: string;
        admin1?: string;
        admin2?: string;
        latitude: number;
        longitude: number;
      }>;
    };
    const results = (data.results ?? []).map((item) => ({
      name: item.name,
      district: item.admin2 ?? item.name,
      state: item.admin1 ?? "India",
      lat: item.latitude,
      lon: item.longitude,
    }));
    res.json({ results });
  } catch (err) {
    recordServiceError({
      service: "Open-Meteo Geocoding",
      method: req.method,
      path: req.originalUrl,
      statusCode: 502,
      message: err instanceof Error ? err.message : "Geocoding request failed",
    });
    res.status(502).json({ error: "Could not search locations right now" });
  }
});

router.get("/weather", requireDbUser, async (req, res): Promise<void> => {
  const params = GetWeatherQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const { latitude, longitude, location } = params.data;

  try {
    const response = await fetch(openMeteoUrl(latitude, longitude), {
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) {
      throw new Error(`Open-Meteo API error: ${response.status}`);
    }
    const data = (await response.json()) as OpenMeteoResponse;
    res.json(buildWeatherForecast(data, latitude, longitude, location));
  } catch (err) {
    logger.error({ err }, "Weather API error");
    recordServiceError({
      service: "Open-Meteo Forecast",
      method: req.method,
      path: req.originalUrl,
      statusCode: 502,
      message: err instanceof Error ? err.message : "Could not fetch Open-Meteo data",
    });
    res.json(
      buildFallbackWeatherForecast(
        latitude,
        longitude,
        location,
        "Live Open-Meteo API is currently unreachable. Showing clearly marked demo fallback weather.",
      ),
    );
  }
});

export default router;
