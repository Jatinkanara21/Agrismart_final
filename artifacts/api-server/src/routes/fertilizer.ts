import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, fertilizerRecommendationsTable, farmsTable } from "@workspace/db";
import { requireDbUser } from "../lib/auth";
import { recommendFertilizer } from "@workspace/agri-core";
import {
  CreateFertilizerRecommendationBody,
  GetFertilizerRecommendationParams,
  ListFertilizerRecommendationsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/fertilizer-recommendations", requireDbUser, async (req, res): Promise<void> => {
  const params = ListFertilizerRecommendationsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const { farmId } = params.data;

  const recs = await db
    .select({ rec: fertilizerRecommendationsTable })
    .from(fertilizerRecommendationsTable)
    .innerJoin(farmsTable, eq(fertilizerRecommendationsTable.farmId, farmsTable.id))
    .where(
      and(
        eq(farmsTable.userId, req.dbUserId!),
        farmId !== undefined ? eq(fertilizerRecommendationsTable.farmId, farmId) : undefined,
      ),
    )
    .orderBy(fertilizerRecommendationsTable.createdAt);

  res.json(recs.map((r) => r.rec));
});

router.post("/fertilizer-recommendations", requireDbUser, async (req, res): Promise<void> => {
  const parsed = CreateFertilizerRecommendationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Verify farm ownership
  const [farm] = await db
    .select()
    .from(farmsTable)
    .where(and(eq(farmsTable.id, parsed.data.farmId), eq(farmsTable.userId, req.dbUserId!)));
  if (!farm) {
    res.status(404).json({ error: "Farm not found" });
    return;
  }

  const result = recommendFertilizer(parsed.data);

  const [rec] = await db
    .insert(fertilizerRecommendationsTable)
    .values({
      farmId: parsed.data.farmId,
      soilType: parsed.data.soilType,
      nitrogen: parsed.data.nitrogen,
      phosphorus: parsed.data.phosphorus,
      potassium: parsed.data.potassium,
      ph: parsed.data.ph,
      cropName: parsed.data.cropName ?? null,
      fertilizerName: result.fertilizerName,
      dosage: result.dosage,
      schedule: result.schedule,
      notes: result.notes,
    })
    .returning();

  res.status(201).json(rec);
});

router.get("/fertilizer-recommendations/:id", requireDbUser, async (req, res): Promise<void> => {
  const params = GetFertilizerRecommendationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [row] = await db
    .select({ rec: fertilizerRecommendationsTable })
    .from(fertilizerRecommendationsTable)
    .innerJoin(farmsTable, eq(fertilizerRecommendationsTable.farmId, farmsTable.id))
    .where(and(eq(fertilizerRecommendationsTable.id, params.data.id), eq(farmsTable.userId, req.dbUserId!)));
  if (!row) {
    res.status(404).json({ error: "Recommendation not found" });
    return;
  }
  res.json(row.rec);
});

export default router;
