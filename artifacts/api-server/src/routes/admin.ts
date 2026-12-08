import { Router, type IRouter } from "express";
import { eq, count } from "drizzle-orm";
import { db, usersTable, farmsTable, cropsTable } from "@workspace/db";
import { requireDbUser, requireAdmin } from "../lib/auth";
import { AdminUpdateUserRoleParams, AdminUpdateUserRoleBody, z } from "@workspace/api-zod";
import {
  createAdvisory,
  deleteAdvisory,
  listAdvisories,
  listServiceErrors,
} from "../lib/telemetry";

const router: IRouter = Router();

const CreateAdvisorySchema = z.object({
  title: z.string().trim().min(3).max(160),
  message: z.string().trim().min(5).max(1000),
  region: z.string().trim().min(2).max(80).default("Gujarat"),
  severity: z.enum(["info", "warning", "urgent"]).default("info"),
});

router.get("/admin/users", requireDbUser, requireAdmin, async (_req, res): Promise<void> => {
  const users = await db
    .select({
      id: usersTable.id,
      clerkId: usersTable.clerkId,
      email: usersTable.email,
      name: usersTable.name,
      state: usersTable.state,
      role: usersTable.role,
      createdAt: usersTable.createdAt,
      farmsCount: count(farmsTable.id),
    })
    .from(usersTable)
    .leftJoin(farmsTable, eq(farmsTable.userId, usersTable.id))
    .groupBy(usersTable.id)
    .orderBy(usersTable.createdAt);

  res.json(users);
});

router.put("/admin/users/:id/role", requireDbUser, requireAdmin, async (req, res): Promise<void> => {
  const params = AdminUpdateUserRoleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = AdminUpdateUserRoleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const dbId = parseInt(params.data.id, 10);
  if (isNaN(dbId)) {
    res.status(400).json({ error: "Invalid user id" });
    return;
  }

  const [updated] = await db
    .update(usersTable)
    .set({ role: parsed.data.role })
    .where(eq(usersTable.id, dbId))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const [{ total: farmsCount }] = await db
    .select({ total: count() })
    .from(farmsTable)
    .where(eq(farmsTable.userId, updated.id));

  res.json({
    id: updated.id,
    clerkId: updated.clerkId,
    email: updated.email,
    name: updated.name,
    state: updated.state,
    role: updated.role,
    createdAt: updated.createdAt,
    farmsCount: farmsCount ?? 0,
  });
});

router.get("/admin/status", requireDbUser, requireAdmin, async (_req, res): Promise<void> => {
  let dbStatus: "ok" | "error" = "ok";
  let stats = { users: 0, farms: 0, crops: 0 };
  try {
    const [u] = await db.select({ total: count() }).from(usersTable);
    const [f] = await db.select({ total: count() }).from(farmsTable);
    const [c] = await db.select({ total: count() }).from(cropsTable);
    stats = {
      users: Number(u?.total ?? 0),
      farms: Number(f?.total ?? 0),
      crops: Number(c?.total ?? 0),
    };
  } catch {
    dbStatus = "error";
  }

  res.json({
    checkedAt: new Date().toISOString(),
    database: dbStatus,
    stats,
    integrations: {
      clerkAuthConfigured: Boolean(process.env.CLERK_SECRET_KEY && process.env.CLERK_PUBLISHABLE_KEY),
      dataGovInConfigured: Boolean(process.env.DATA_GOV_IN_API_KEY),
      diseaseInferenceConfigured: Boolean(process.env.DISEASE_INFERENCE_URL && process.env.DISEASE_INFERENCE_TOKEN),
      aiChatConfigured: Boolean(process.env.AI_CHAT_API_URL && process.env.AI_CHAT_API_KEY),
      openMeteoWeather: "keyless_public_api",
    },
    recentErrorCount: listServiceErrors().length,
  });
});

router.get("/admin/errors", requireDbUser, requireAdmin, (_req, res): void => {
  res.json(listServiceErrors());
});

router.get("/admin/advisories", requireDbUser, requireAdmin, (_req, res): void => {
  res.json(listAdvisories());
});

router.post("/admin/advisories", requireDbUser, requireAdmin, (req, res): void => {
  const parsed = CreateAdvisorySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const created = createAdvisory({
    ...parsed.data,
    createdBy: req.userId ?? "admin",
  });
  res.status(201).json(created);
});

router.delete("/admin/advisories/:id", requireDbUser, requireAdmin, (req, res): void => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid advisory id" });
    return;
  }
  if (!deleteAdvisory(id)) {
    res.status(404).json({ error: "Advisory not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
