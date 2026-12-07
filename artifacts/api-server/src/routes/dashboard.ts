import { Router, type IRouter } from "express";
import { eq, count, sum, and, gte, lte, desc } from "drizzle-orm";
import { db, farmsTable, cropsTable, expensesTable, diseaseDetectionsTable } from "@workspace/db";
import { requireDbUser } from "../lib/auth";

const router: IRouter = Router();

router.get("/dashboard", requireDbUser, async (req, res): Promise<void> => {
  const userId = req.dbUserId!;
  const today = new Date().toISOString().slice(0, 10);
  const yearStart = `${new Date().getUTCFullYear()}-01-01`;
  const harvestEndDate = new Date(`${today}T00:00:00.000Z`);
  harvestEndDate.setUTCDate(harvestEndDate.getUTCDate() + 30);
  const harvestEnd = harvestEndDate.toISOString().slice(0, 10);

  // Parallel fetch all dashboard data
  const [
    farmsResult,
    cropsResult,
    activeCropsResult,
    expensesResult,
    categoryResult,
    recentDetections,
    upcomingHarvests,
  ] = await Promise.all([
    // Total farms
    db.select({ count: count() }).from(farmsTable).where(eq(farmsTable.userId, userId)),

    // Total crops
    db
      .select({ count: count() })
      .from(cropsTable)
      .innerJoin(farmsTable, eq(cropsTable.farmId, farmsTable.id))
      .where(eq(farmsTable.userId, userId)),

    // Active crops (growing)
    db
      .select({ count: count() })
      .from(cropsTable)
      .innerJoin(farmsTable, eq(cropsTable.farmId, farmsTable.id))
      .where(and(eq(farmsTable.userId, userId), eq(cropsTable.status, "growing"))),

    // Total expenses this year
    db
      .select({ total: sum(expensesTable.amount) })
      .from(expensesTable)
      .innerJoin(farmsTable, eq(expensesTable.farmId, farmsTable.id))
      .where(and(eq(farmsTable.userId, userId), gte(expensesTable.date, yearStart), lte(expensesTable.date, today))),

    // Expenses by category
    db
      .select({ category: expensesTable.category, total: sum(expensesTable.amount) })
      .from(expensesTable)
      .innerJoin(farmsTable, eq(expensesTable.farmId, farmsTable.id))
      .where(and(eq(farmsTable.userId, userId), gte(expensesTable.date, yearStart), lte(expensesTable.date, today)))
      .groupBy(expensesTable.category),

    // Recent disease detections (last 5)
    db
      .select({ detection: diseaseDetectionsTable })
      .from(diseaseDetectionsTable)
      .innerJoin(farmsTable, eq(diseaseDetectionsTable.farmId, farmsTable.id))
      .where(eq(farmsTable.userId, userId))
      .orderBy(desc(diseaseDetectionsTable.createdAt))
      .limit(5),

    // Upcoming harvests (next 30 days)
    db
      .select({
        cropId: cropsTable.id,
        cropName: cropsTable.name,
        farmName: farmsTable.name,
        harvestDate: cropsTable.harvestDate,
      })
      .from(cropsTable)
      .innerJoin(farmsTable, eq(cropsTable.farmId, farmsTable.id))
      .where(
        and(
          eq(farmsTable.userId, userId),
          eq(cropsTable.status, "growing"),
          gte(cropsTable.harvestDate, today),
          lte(cropsTable.harvestDate, harvestEnd),
        ),
      )
      .orderBy(cropsTable.harvestDate)
      .limit(5),
  ]);

  const totalExpenses = Number(expensesResult[0]?.total ?? 0);
  const totalFarms = farmsResult[0]?.count ?? 0;
  const totalCrops = cropsResult[0]?.count ?? 0;
  const activeCrops = activeCropsResult[0]?.count ?? 0;

  const expenseByCategory = categoryResult.map((r) => ({
    category: r.category,
    total: Number(r.total ?? 0),
  }));

  // Profit is based on what was actually recorded: for every harvested crop
  // with both a yield and a sale price, revenue = yield x price, and its cost
  // is the sum of expenses linked to that crop.
  const harvested = await db
    .select({ id: cropsTable.id, actualYield: cropsTable.actualYield, salePricePerKg: cropsTable.salePricePerKg })
    .from(cropsTable)
    .innerJoin(farmsTable, eq(cropsTable.farmId, farmsTable.id))
    .where(and(eq(farmsTable.userId, userId), eq(cropsTable.status, "harvested")));
  const sold = harvested.filter((c) => c.actualYield != null && c.salePricePerKg != null);
  const totalRevenue = sold.reduce((sum, c) => sum + c.actualYield! * c.salePricePerKg!, 0);
  let soldCosts = 0;
  if (sold.length > 0) {
    const ids = sold.map((c) => c.id);
    const linked = await db
      .select({ cropId: expensesTable.cropId, amount: expensesTable.amount })
      .from(expensesTable)
      .innerJoin(farmsTable, eq(expensesTable.farmId, farmsTable.id))
      .where(eq(farmsTable.userId, userId));
    soldCosts = linked.filter((e) => e.cropId != null && ids.includes(e.cropId)).reduce((s, e) => s + e.amount, 0);
  }
  const estimatedProfit = totalRevenue - soldCosts;

  // Recent alerts from disease detections
  const recentAlerts = recentDetections
    .filter((r) => r.detection.isHealthy !== "true")
    .slice(0, 5)
    .map((r) => ({
      id: r.detection.id,
      type: "disease" as const,
      message: `Leaf colour screening flagged ${r.detection.diseaseName}; confirm with an agricultural expert.`,
      createdAt: r.detection.createdAt,
    }));

  const detectionsFull = recentDetections.map((r) => ({
    ...r.detection,
    isHealthy: r.detection.isHealthy === "true",
  }));

  const harvests = upcomingHarvests
    .filter((h) => h.harvestDate !== null)
    .map((h) => ({
      cropId: h.cropId,
      cropName: h.cropName,
      farmName: h.farmName,
      harvestDate: h.harvestDate as string,
    }));

  res.json({
    totalFarms,
    activeCrops,
    totalCrops,
    totalExpenses,
    totalRevenue,
    estimatedProfit,
    recentAlerts,
    expenseByCategory,
    recentDiseaseDetections: detectionsFull,
    upcomingHarvests: harvests,
  });
});

export default router;
