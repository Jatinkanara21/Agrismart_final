import { Router, type IRouter } from "express";
import { z } from "@workspace/api-zod";
import {
  getOfflineAgriBotReply,
  predictCropYield,
  recommendCrops,
  type AgriBotLang,
} from "@workspace/agri-core";
import { requireDbUser } from "../lib/auth";
import { listAdvisories, recordServiceError } from "../lib/telemetry";

const router: IRouter = Router();

const CropRecSchema = z.object({
  state: z.string().trim().min(1).max(80),
  district: z.string().trim().max(80).optional(),
  soilType: z.string().trim().min(1).max(40),
  season: z.enum(["kharif", "rabi", "zaid"]),
  irrigation: z.enum(["rainfed", "limited", "canal_borewell", "drip"]),
  nitrogen: z.number().min(0).max(300).optional(),
  phosphorus: z.number().min(0).max(300).optional(),
  potassium: z.number().min(0).max(400).optional(),
  ph: z.number().min(0).max(14).optional(),
  temperatureC: z.number().min(-10).max(60).optional(),
  rainfallMm: z.number().min(0).max(5000).optional(),
});

const YieldPredSchema = z.object({
  cropName: z.string().trim().min(1).max(80),
  areaAcres: z.number().positive().max(50_000),
  soilType: z.string().trim().min(1).max(40),
  irrigation: z.enum(["rainfed", "limited", "canal_borewell", "drip"]),
  nutrientLevel: z.enum(["low", "balanced", "high"]),
  weatherOutlook: z.enum(["favorable", "dry_stress", "excess_rain"]),
  seedPractice: z.enum(["standard", "improved_certified"]),
  expectedPricePerQuintal: z.number().positive().max(200_000).optional(),
});

const ChatSchema = z.object({
  message: z.string().trim().min(1).max(1000),
  language: z.enum(["en", "hi", "gu"]).optional(),
});

router.post("/crop-recommendations", requireDbUser, (req, res): void => {
  const parsed = CropRecSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  res.json(recommendCrops(parsed.data));
});

router.post("/yield-predictions", requireDbUser, (req, res): void => {
  const parsed = YieldPredSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  res.json(predictCropYield(parsed.data));
});

router.post("/chat", requireDbUser, async (req, res): Promise<void> => {
  const parsed = ChatSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { message, language } = parsed.data;
  const aiUrl = process.env.AI_CHAT_API_URL?.trim();
  const aiKey = process.env.AI_CHAT_API_KEY?.trim();
  const aiModel = process.env.AI_CHAT_MODEL?.trim() || "llama3.2";

  if (aiUrl && aiKey) {
    try {
      const endpoint = aiUrl.endsWith("/chat/completions")
        ? aiUrl
        : `${aiUrl.replace(/\/+$/, "")}/v1/chat/completions`;
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${aiKey}`,
        },
        body: JSON.stringify({
          model: aiModel,
          temperature: 0.3,
          max_tokens: 450,
          messages: [
            {
              role: "system",
              content:
                `You are AgriBot, a helpful, concise farming assistant for Indian farmers (especially Gujarat). ` +
                `Reply in ${language === "gu" ? "Gujarati" : language === "hi" ? "Hindi" : "the user's language (English, Hindi, or Gujarati)"} using simple farmer-friendly language. ` +
                `NEVER invent government schemes, live mandi prices, or exact chemical pesticide prescriptions; direct farmers to KVK or verified soil labs when unsure.`,
            },
            { role: "user", content: message },
          ],
        }),
        signal: AbortSignal.timeout(15_000),
      });

      if (response.ok) {
        const data = (await response.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const content = data.choices?.[0]?.message?.content?.trim();
        if (content) {
          res.json({
            reply: content,
            language: (language ?? "en") as AgriBotLang,
            source: "external_ai",
            disclaimer:
              "AI-assisted response. Verify chemical treatments, schemes, and prices with local agricultural authorities.",
          });
          return;
        }
      }
      recordServiceError({
        service: "AgriBot AI Chat",
        method: req.method,
        path: req.originalUrl,
        statusCode: response.status,
        message: `Upstream AI chat returned HTTP ${response.status}; served deterministic fallback.`,
      });
    } catch (err) {
      recordServiceError({
        service: "AgriBot AI Chat",
        method: req.method,
        path: req.originalUrl,
        statusCode: 503,
        message: err instanceof Error ? err.message : "AI chat service unreachable; served deterministic fallback.",
      });
    }
  }

  res.json(getOfflineAgriBotReply(message, language));
});

router.get("/advisories", requireDbUser, (_req, res): void => {
  res.json(listAdvisories());
});

export default router;
