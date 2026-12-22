import { APIError, createAuthMiddleware } from "better-auth/api";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { db } from "@/backend/db";
import * as schema from "@/backend/db/schema";

/**
 * Better Auth (plan §1, §5.1): email + password, database sessions.
 * There is no public sign-up — admins create users from Settings → Users.
 */
export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  // Profile changes go through our audited services (Settings → Users), not
  // Better Auth's self-service endpoint, so names can't change unaudited.
  disabledPaths: ["/update-user"],
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 8,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // refresh once a day while in use
  },
  hooks: {
    // Resolve the identifier on the server so both paths share Better Auth's
    // password checks, rate limits, session handling and active-profile check.
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-in/email" || typeof ctx.body?.email !== "string") return;
      const identifier = ctx.body.email.trim().toLowerCase();
      if (identifier.includes("@")) return;
      const [match] = await db.select({ email: schema.user.email })
        .from(schema.profiles)
        .innerJoin(schema.user, eq(schema.user.id, schema.profiles.userId))
        .where(eq(schema.profiles.username, identifier));
      if (!match) {
        // Match the password work performed for an unknown email.
        if (typeof ctx.body.password === "string" && ctx.body.password.length <= 128) {
          await ctx.context.password.hash(ctx.body.password);
        }
        throw new APIError("UNAUTHORIZED", { code: "INVALID_EMAIL_OR_PASSWORD", message: "Invalid credentials" });
      }
      return { context: { body: { ...ctx.body, email: match.email } } };
    }),
  },
  databaseHooks: {
    session: {
      create: {
        // Deactivated users can't sign in.
        before: async (session) => {
          const [profile] = await db
            .select({ isActive: schema.profiles.isActive })
            .from(schema.profiles)
            .where(eq(schema.profiles.userId, session.userId));
          if (!profile?.isActive) return false;
          return { data: session };
        },
      },
    },
  },
  // Must be last: lets Server Actions set auth cookies.
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
