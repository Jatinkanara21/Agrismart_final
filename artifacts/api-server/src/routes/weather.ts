import { Router, type IRouter } from "express";
import { requireDbUser } from "../lib/auth";
import { GetWeatherQueryParams } from "@workspace/api-zod";
import { logger } from "../lib/logger";
import { buildWeatherForecast, openMeteoUrl, type OpenMeteoResponse } from "@workspace/agri-core";

const router: IRouter = Router();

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
    res.status(502).json({ error: "Could not fetch weather data" });
  }
});

export default router;
