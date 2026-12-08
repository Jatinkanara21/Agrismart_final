import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, diseaseDetectionsTable, farmsTable } from "@workspace/db";
import { requireDbUser } from "../lib/auth";
import {
  CreateDiseaseDetectionBody,
  GetDiseaseDetectionParams,
  ListDiseaseDetectionsQueryParams,
} from "@workspace/api-zod";
import { logger } from "../lib/logger";
import { recordServiceError } from "../lib/telemetry";
import { analyzeImageForDisease, DISEASE_DB, type DiseaseAnalysis } from "@workspace/agri-core";

const router: IRouter = Router();

const MAX_BASE64_CHARS = 7_500_000; // ~5.5MB binary

function validateImagePayload(imageBase64: string): string | null {
  if (!imageBase64 || imageBase64.length > MAX_BASE64_CHARS) {
    return "Image exceeds maximum allowed 5MB size.";
  }
  if (imageBase64.startsWith("data:")) {
    const header = imageBase64.slice(0, imageBase64.indexOf(",")).toLowerCase();
    if (
      !header.startsWith("data:image/jpeg") &&
      !header.startsWith("data:image/jpg") &&
      !header.startsWith("data:image/png") &&
      !header.startsWith("data:image/webp")
    ) {
      return "Unsupported image format. Please upload a JPEG, PNG, or WebP photo.";
    }
  }
  return null;
}

async function tryExternalDiseaseInference(
  imageBase64: string,
): Promise<(DiseaseAnalysis & { analysisSource: "external_model" }) | null> {
  const url = process.env.DISEASE_INFERENCE_URL?.trim();
  const token = process.env.DISEASE_INFERENCE_TOKEN?.trim();
  if (!url || !token) return null;

  const payload = imageBase64.startsWith("data:")
    ? imageBase64.slice(imageBase64.indexOf(",") + 1)
    : imageBase64;
  const bytes = Buffer.from(payload, "base64");

  const response = await fetch(url, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/octet-stream",
    },
    body: bytes,
    signal: AbortSignal.timeout(20_000),
  });

  if (!response.ok) {
    throw new Error(`External inference HTTP ${response.status}`);
  }

  const predictions = (await response.json()) as Array<{ label?: string; score?: number }>;
  if (!Array.isArray(predictions) || predictions.length === 0 || !predictions[0]?.label) {
    return null;
  }

  const top = predictions[0];
  const label = String(top.label);
  const confidence = typeof top.score === "number" ? Math.round(top.score * 100) / 100 : 0.5;
  const isHealthy = /healthy/i.test(label);
  const known = Object.entries(DISEASE_DB).find(([k]) => label.toLowerCase().includes(k.toLowerCase()))?.[1];

  return {
    diseaseName: label,
    confidence,
    symptoms:
      known?.symptoms ??
      `External vision classifier predicted "${label}" (${Math.round(confidence * 100)}% score).`,
    treatment:
      known?.treatment ??
      "Inspect crop closely and confirm diagnosis with your local Krishi Vigyan Kendra (KVK) before applying chemicals.",
    isHealthy,
    analysisSource: "external_model",
  };
}

router.get("/disease-detections", requireDbUser, async (req, res): Promise<void> => {
  const params = ListDiseaseDetectionsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const { farmId, cropId } = params.data;

  const detections = await db
    .select({ detection: diseaseDetectionsTable })
    .from(diseaseDetectionsTable)
    .innerJoin(farmsTable, eq(diseaseDetectionsTable.farmId, farmsTable.id))
    .where(
      and(
        eq(farmsTable.userId, req.dbUserId!),
        farmId !== undefined ? eq(diseaseDetectionsTable.farmId, farmId) : undefined,
        cropId !== undefined ? eq(diseaseDetectionsTable.cropId, cropId) : undefined,
      ),
    )
    .orderBy(diseaseDetectionsTable.createdAt);

  res.json(
    detections.map((r) => ({
      ...r.detection,
      isHealthy: r.detection.isHealthy === "true",
      analysisSource: "colour_heuristic",
    })),
  );
});

router.post("/disease-detections", requireDbUser, async (req, res): Promise<void> => {
  const parsed = CreateDiseaseDetectionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { farmId, cropId, imageBase64 } = parsed.data;

  const validationError = validateImagePayload(imageBase64);
  if (validationError) {
    res.status(400).json({ error: validationError });
    return;
  }

  // Verify farm ownership
  const [farm] = await db
    .select()
    .from(farmsTable)
    .where(and(eq(farmsTable.id, farmId), eq(farmsTable.userId, req.dbUserId!)));
  if (!farm) {
    res.status(404).json({ error: "Farm not found" });
    return;
  }

  let analysis: (DiseaseAnalysis & { analysisSource: "external_model" | "colour_heuristic" }) | null = null;
  try {
    analysis = await tryExternalDiseaseInference(imageBase64);
  } catch (err) {
    recordServiceError({
      service: "Disease Inference API",
      method: req.method,
      path: req.originalUrl,
      statusCode: 503,
      message: err instanceof Error ? err.message : "External vision model unavailable; fell back to colour heuristic.",
    });
  }

  if (!analysis) {
    try {
      analysis = {
        ...analyzeImageForDisease(imageBase64),
        analysisSource: "colour_heuristic",
      };
    } catch (err) {
      logger.info({ err }, "Disease analysis rejected the photo");
      res.status(422).json({ error: err instanceof Error ? err.message : "Disease analysis failed" });
      return;
    }
  }

  const imageUrl = imageBase64.startsWith("data:")
    ? imageBase64
    : `data:image/jpeg;base64,${imageBase64}`;

  const [detection] = await db
    .insert(diseaseDetectionsTable)
    .values({
      farmId,
      cropId: cropId ?? null,
      imageUrl,
      diseaseName: analysis.diseaseName,
      confidence: analysis.confidence,
      symptoms: analysis.symptoms,
      treatment: analysis.treatment,
      isHealthy: String(analysis.isHealthy),
    })
    .returning();

  res.status(201).json({
    ...detection,
    isHealthy: detection.isHealthy === "true",
    analysisSource: analysis.analysisSource,
  });
});

router.get("/disease-detections/:id", requireDbUser, async (req, res): Promise<void> => {
  const params = GetDiseaseDetectionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [row] = await db
    .select({ detection: diseaseDetectionsTable })
    .from(diseaseDetectionsTable)
    .innerJoin(farmsTable, eq(diseaseDetectionsTable.farmId, farmsTable.id))
    .where(and(eq(diseaseDetectionsTable.id, params.data.id), eq(farmsTable.userId, req.dbUserId!)));
  if (!row) {
    res.status(404).json({ error: "Detection not found" });
    return;
  }
  res.json({
    ...row.detection,
    isHealthy: row.detection.isHealthy === "true",
    analysisSource: "colour_heuristic",
  });
});

export default router;
