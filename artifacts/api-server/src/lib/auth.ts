import { getAuth, clerkClient } from "@clerk/express";
import type { Request, Response, NextFunction } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger";

/**
 * Comma-separated list of emails that become admins automatically
 * (ADMIN_EMAILS="a@x.com,b@y.com"). Only a *verified* Clerk email counts.
 */
const adminEmails = new Set(
  (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
);
const adminChecked = new Set<string>();

async function lookupClerkIdentity(clerkId: string) {
  try {
    const u = await clerkClient.users.getUser(clerkId);
    const primary = u.emailAddresses.find((e) => e.id === u.primaryEmailAddressId);
    return {
      email: primary?.emailAddress ?? "",
      verified: primary?.verification?.status === "verified",
      name: [u.firstName, u.lastName].filter(Boolean).join(" ") || null,
    };
  } catch (err) {
    logger.warn({ err }, "Could not look up Clerk user");
    return null;
  }
}

// Extend Express Request to carry userId and dbUser
declare global {
  namespace Express {
    interface Request {
      userId?: string;
      dbUserId?: number;
      dbUserRole?: string;
    }
  }
}

/**
 * Middleware: requires a valid Clerk session.
 * Attaches req.userId (Clerk ID) to the request.
 */
export const requireAuth = (req: Request, res: Response, next: NextFunction): void => {
  const auth = getAuth(req);
  const userId = auth?.userId;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  req.userId = userId;
  next();
};

/**
 * Middleware: requires auth + provisions/fetches DB user record (JIT).
 * Attaches req.dbUserId and req.dbUserRole.
 */
export const requireDbUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const auth = getAuth(req);
  const clerkId = auth?.userId;
  if (!clerkId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  req.userId = clerkId;

  try {
    let [user] = await db.select().from(usersTable).where(eq(usersTable.clerkId, clerkId));
    if (!user) {
      // JIT provision: create the user record. Session claims rarely carry the
      // email, so ask Clerk for it.
      const identity = await lookupClerkIdentity(clerkId);
      const email = identity?.email || ((auth.sessionClaims?.email as string) ?? "");
      const name = identity?.name ?? ((auth.sessionClaims?.name as string) ?? null);
      const role = identity?.verified && adminEmails.has(email.toLowerCase()) ? "admin" : "farmer";
      [user] = await db.insert(usersTable).values({ clerkId, email, name, role }).returning();
      adminChecked.add(clerkId);
    } else if (adminEmails.size > 0 && user.role !== "admin" && !adminChecked.has(clerkId)) {
      // Existing account whose email was added to ADMIN_EMAILS later.
      adminChecked.add(clerkId);
      const identity = await lookupClerkIdentity(clerkId);
      if (identity?.verified && adminEmails.has(identity.email.toLowerCase())) {
        [user] = await db
          .update(usersTable)
          .set({ role: "admin", email: identity.email })
          .where(eq(usersTable.id, user.id))
          .returning();
      }
    }
    req.dbUserId = user.id;
    req.dbUserRole = user.role;
    next();
  } catch (err) {
    logger.error({ err }, "Error provisioning DB user");
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Middleware: requires admin role.
 * Must be used after requireDbUser.
 */
export const requireAdmin = (req: Request, res: Response, next: NextFunction): void => {
  if (req.dbUserRole !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  next();
};
