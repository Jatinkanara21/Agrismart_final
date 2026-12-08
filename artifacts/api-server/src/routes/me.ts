import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { z } from "@workspace/api-zod";
import { db, usersTable } from "@workspace/db";
import { requireDbUser } from "../lib/auth";

const router: IRouter = Router();

const UpdateMeSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  phone: z.string().trim().max(30).optional(),
  state: z.string().trim().max(80).optional(),
});

router.get("/me", requireDbUser, async (req, res): Promise<void> => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.dbUserId!));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json({
    id: user.id,
    clerkId: user.clerkId,
    email: user.email,
    name: user.name,
    phone: user.phone,
    state: user.state,
    role: user.role,
    createdAt: user.createdAt,
  });
});

router.put("/me", requireDbUser, async (req, res): Promise<void> => {
  const parsed = UpdateMeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { name, phone, state } = parsed.data;
  const [updated] = await db
    .update(usersTable)
    .set({
      ...(name !== undefined ? { name } : {}),
      ...(phone !== undefined ? { phone } : {}),
      ...(state !== undefined ? { state } : {}),
    })
    .where(eq(usersTable.id, req.dbUserId!))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json({
    id: updated.id,
    clerkId: updated.clerkId,
    email: updated.email,
    name: updated.name,
    phone: updated.phone,
    state: updated.state,
    role: updated.role,
    createdAt: updated.createdAt,
  });
});

export default router;
