import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { username } from "better-auth/plugins/username";
import { admin } from "better-auth/plugins/admin";
import { APIError } from "better-auth/api";
import { eq } from "drizzle-orm";
import { getDb, user as userTable, session as sessionTable, notifications, adminActivityLogs } from "@/db";

function buildBaseUrl(): string | undefined {
  if (process.env.BETTER_AUTH_URL) return process.env.BETTER_AUTH_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return "http://localhost:3000";
}

function createAuth() {
  return betterAuth({
    appName: "Tinig-Dinig",
    baseURL: buildBaseUrl(),
    secret: process.env.BETTER_AUTH_SECRET,
    trustedOrigins: [
      "http://localhost:3000",
      "https://*.vercel.app",
    ],
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      transaction: false,
    }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: true,
    async sendResetPassword({ user, url }) {
      // Store reset notice safely for admin visibility / email provider delivery
      const resendKey = process.env.RESEND_API_KEY;
      if (resendKey) {
        await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: process.env.EMAIL_FROM || "Tinig-Dinig <no-reply@tinigdinig.ph>",
            to: user.email,
            subject: "Pag-reset ng Password sa Tinig-Dinig",
            html: `<p>Kumusta ${user.name},</p><p>Pindutin ang link sa ibaba upang magtakda ng bagong password:</p><p><a href="${url}">I-reset ang Password</a></p><p>Kung hindi ikaw ang humiling nito, mangyaring huwag pansinin ang mensaheng ito.</p>`,
          }),
        });
      } else {
        // Store a temporary verification record or server log in development without leaking over public API
        console.info(`[Tinig-Dinig Auth] Password reset requested for ${user.email}: ${url}`);
      }
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days when Remember Me is enabled
    updateAge: 60 * 60 * 24,
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5,
    },
  },
  advanced: {
    ipAddress: {
      ipAddressHeaders: ["x-vercel-forwarded-for", "x-forwarded-for", "x-real-ip"],
    },
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/*": { window: 60, max: 30 },
      "/sign-up/*": { window: 60, max: 30 },
    },
  },
  user: {
    additionalFields: {
      studentId: {
        type: "string",
        required: false,
        input: true,
      },
      accountStatus: {
        type: "string",
        required: false,
        defaultValue: "active",
        input: false,
      },
      gradeOrSection: {
        type: "string",
        required: false,
        input: true,
      },
      termsAcceptedAt: {
        type: "date",
        required: false,
        input: true,
      },
      preferredFontSize: {
        type: "number",
        required: false,
        defaultValue: 18,
        input: true,
      },
      preferredLineSpacing: {
        type: "string",
        required: false,
        defaultValue: "relaxed",
        input: true,
      },
      emailNotifications: {
        type: "boolean",
        required: false,
        defaultValue: true,
        input: true,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (newUser, ctx) => {
          const db = getDb();
          const isSignUpEndpoint =
            ctx?.path?.includes("/sign-up") || !ctx?.path?.includes("/admin/");

          // Never allow public sign-up to register as admin
          const safeRole = isSignUpEndpoint
            ? "student"
            : (newUser as Record<string, unknown>).role === "admin"
              ? "admin"
              : "student";

          const rawStudentId =
            typeof (newUser as Record<string, unknown>).studentId === "string"
              ? String((newUser as Record<string, unknown>).studentId).trim()
              : "";

          if (isSignUpEndpoint && !rawStudentId) {
            throw new APIError("BAD_REQUEST", {
              message: "Kinakailangan ang Student ID sa pagpaparehistro.",
            });
          }

          if (rawStudentId) {
            const existing = await db
              .select({ id: userTable.id })
              .from(userTable)
              .where(eq(userTable.studentId, rawStudentId))
              .limit(1);
            if (existing.length > 0) {
              throw new APIError("BAD_REQUEST", {
                message: "Ang Student ID na ito ay nakarehistro na.",
              });
            }
          }

          return {
            data: {
              ...newUser,
              role: safeRole,
              studentId: rawStudentId || null,
              accountStatus: "active",
              banned: false,
              termsAcceptedAt:
                (newUser as Record<string, unknown>).termsAcceptedAt instanceof Date
                  ? ((newUser as Record<string, unknown>).termsAcceptedAt as Date)
                  : new Date(),
            },
          };
        },
        after: async (createdUser) => {
          try {
            const db = getDb();
            const userRole = (createdUser as Record<string, unknown>).role;
            if (userRole === "student") {
              const admins = await db
                .select({ id: userTable.id })
                .from(userTable)
                .where(eq(userTable.role, "admin"));

              if (admins.length > 0) {
                await db.insert(notifications).values(
                  admins.map((adm) => ({
                    userId: adm.id,
                    type: "new_student",
                    title: "Bagong Mag-aaral Nagparehistro",
                    message: `${createdUser.name} (@${
                      (createdUser as Record<string, unknown>).username || createdUser.email
                    }) ay sumali sa Tinig-Dinig.`,
                    linkUrl: `/admin/students`,
                  }))
                );
              }
            }
          } catch (err) {
            console.error("Failed to create admin registration notification:", err);
          }
        },
      },
    },
    session: {
      create: {
        after: async (createdSession) => {
          try {
            const db = getDb();
            const [u] = await db
              .select({
                id: userTable.id,
                name: userTable.name,
                role: userTable.role,
              })
              .from(userTable)
              .where(eq(userTable.id, createdSession.userId))
              .limit(1);

            if (u?.role === "admin") {
              await db.insert(adminActivityLogs).values({
                adminId: u.id,
                adminName: u.name,
                action: "ADMIN_LOGIN",
                entityType: "auth",
                entityId: u.id,
                entityLabel: u.name,
                details: { ipAddress: createdSession.ipAddress ?? null },
              });
            }
          } catch (err) {
            console.error("Failed to record admin login log:", err);
          }
        },
      },
      delete: {
        before: async (deletedSession) => {
          try {
            const db = getDb();
            const [row] = await db
              .select({
                userId: sessionTable.userId,
                name: userTable.name,
                role: userTable.role,
              })
              .from(sessionTable)
              .innerJoin(userTable, eq(sessionTable.userId, userTable.id))
              .where(eq(sessionTable.id, deletedSession.id))
              .limit(1);

            if (row?.role === "admin") {
              await db.insert(adminActivityLogs).values({
                adminId: row.userId,
                adminName: row.name,
                action: "ADMIN_LOGOUT",
                entityType: "auth",
                entityId: row.userId,
                entityLabel: row.name,
                details: {},
              });
            }
          } catch (err) {
            console.error("Failed to record admin logout log:", err);
          }
        },
      },
    },
  },
  plugins: [
    username({
      minUsernameLength: 3,
      maxUsernameLength: 30,
      usernameValidator: (val) => /^[a-zA-Z0-9_.-]+$/.test(val),
    }),
    admin({
      defaultRole: "student",
      adminRoles: ["admin"],
      bannedUserMessage:
        "Ang iyong account ay kasalukuyang hindi aktibo. Makipag-ugnayan sa iyong guro o administrator.",
    }),
    nextCookies(),
  ],
  });
}

let _auth: ReturnType<typeof createAuth> | null = null;

/**
 * Returns the lazily initialized Better Auth instance so build-time module collection
 * does not open a database pool before request time.
 */
export function getAuth() {
  if (!_auth) {
    _auth = createAuth();
  }
  return _auth;
}

export type AuthInstance = ReturnType<typeof createAuth>;
export type AuthSession = AuthInstance["$Infer"]["Session"];
