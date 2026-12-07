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
import { analyzeImageForDisease } from "@workspace/agri-core";

const router: IRouter = Router();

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

  // Verify farm ownership
  const [farm] = await db
    .select()
    .from(farmsTable)
    .where(and(eq(farmsTable.id, farmId), eq(farmsTable.userId, req.dbUserId!)));
  if (!farm) {
    res.status(404).json({ error: "Farm not found" });
    return;
  }

  let analysis;
  try {
    analysis = analyzeImageForDisease(imageBase64);
  } catch (err) {
    // Unreadable photo or no leaf visible: tell the user how to fix it.
    logger.info({ err }, "Disease analysis rejected the photo");
    res.status(422).json({ error: err instanceof Error ? err.message : "Disease analysis failed" });
    return;
  }

  // Store the (client-downscaled) image as a data URL so scan history can
  // show it. In production, upload to object storage instead.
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

  res.status(201).json({ ...detection, isHealthy: detection.isHealthy === "true" });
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
  res.json({ ...row.detection, isHealthy: row.detection.isHealthy === "true" });
});

export default router;
