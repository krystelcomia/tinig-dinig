import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { getAuth } from "@/lib/auth";
import { getDb, user as userTable, adminActivityLogs } from "@/db";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  username: string | null;
  displayUsername: string | null;
  role: "student" | "admin";
  studentId: string | null;
  accountStatus: "active" | "deactivated";
  gradeOrSection: string | null;
  assignedAdminId: string | null;
  impersonatedBy: string | null;
  impersonatedAdminName: string | null;
  preferredFontSize: number;
  preferredLineSpacing: string;
  emailNotifications: boolean;
  image: string | null;
  createdAt: Date;
}

async function fetchActiveUserById(
  userId: string,
  impersonatedBy: string | null = null
): Promise<AuthenticatedUser | null> {
  const db = getDb();
  const [row] = await db
    .select({
      id: userTable.id,
      name: userTable.name,
      email: userTable.email,
      username: userTable.username,
      displayUsername: userTable.displayUsername,
      role: userTable.role,
      banned: userTable.banned,
      studentId: userTable.studentId,
      accountStatus: userTable.accountStatus,
      gradeOrSection: userTable.gradeOrSection,
      assignedAdminId: userTable.assignedAdminId,
      preferredFontSize: userTable.preferredFontSize,
      preferredLineSpacing: userTable.preferredLineSpacing,
      emailNotifications: userTable.emailNotifications,
      image: userTable.image,
      createdAt: userTable.createdAt,
    })
    .from(userTable)
    .where(eq(userTable.id, userId))
    .limit(1);

  if (!row || row.banned || row.accountStatus === "deactivated") {
    return null;
  }

  let validImpersonatedBy: string | null = null;
  let impersonatedAdminName: string | null = null;
  if (impersonatedBy) {
    const [impAdmin] = await db
      .select({ id: userTable.id, name: userTable.name })
      .from(userTable)
      .where(and(eq(userTable.id, impersonatedBy), eq(userTable.role, "admin")))
      .limit(1);
    if (impAdmin) {
      validImpersonatedBy = impAdmin.id;
      impersonatedAdminName = impAdmin.name;
    }
  }

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    username: row.username,
    displayUsername: row.displayUsername,
    role: row.role === "admin" ? "admin" : "student",
    studentId: row.studentId,
    accountStatus: "active",
    gradeOrSection: row.gradeOrSection,
    assignedAdminId: row.assignedAdminId,
    impersonatedBy: validImpersonatedBy,
    impersonatedAdminName,
    preferredFontSize: row.preferredFontSize,
    preferredLineSpacing: row.preferredLineSpacing,
    emailNotifications: row.emailNotifications,
    image: row.image,
    createdAt: row.createdAt,
  };
}

/**
 * Resolves the verified current session and authoritative user profile from Postgres.
 * Returns null if unauthenticated or deactivated.
 */
export const getCurrentUser = cache(async (): Promise<AuthenticatedUser | null> => {
  const reqHeaders = await headers();
  const session = await getAuth().api.getSession({
    headers: reqHeaders,
  });
  if (!session?.user?.id) {
    return null;
  }
  const impersonatedBy =
    (session.session as { impersonatedBy?: string | null }).impersonatedBy ?? null;
  return fetchActiveUserById(session.user.id, impersonatedBy);
});

/**
 * Reads the authenticated user inside a Route Handler from Request headers.
 */
export async function getApiUser(request: Request): Promise<AuthenticatedUser | null> {
  // Access request headers before initializing Better Auth / DB pool so Next.js route prerendering bails out cleanly.
  request.headers.get("cookie");
  const session = await getAuth().api.getSession({
    headers: request.headers,
  });
  if (!session?.user?.id) {
    return null;
  }
  const impersonatedBy =
    (session.session as { impersonatedBy?: string | null }).impersonatedBy ?? null;
  return fetchActiveUserById(session.user.id, impersonatedBy);
}

export async function requireUser(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function requireStudent(): Promise<AuthenticatedUser> {
  const user = await requireUser();
  if (user.role === "admin") {
    redirect("/admin");
  }
  return user;
}

export async function requireAdmin(): Promise<AuthenticatedUser> {
  const user = await requireUser();
  if (user.role !== "admin") {
    redirect("/dashboard");
  }
  return user;
}

export async function logAdminAction(params: {
  adminId: string;
  adminName: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  entityLabel: string;
  details?: Record<string, unknown>;
}): Promise<void> {
  try {
    const db = getDb();
    await db.insert(adminActivityLogs).values({
      adminId: params.adminId,
      adminName: params.adminName,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId ?? null,
      entityLabel: params.entityLabel,
      details: params.details ?? {},
    });
  } catch (error) {
    console.error("Failed to insert admin activity log:", error);
  }
}
