// `pnpm db:seed:images`: add the demo photos to products that have no picture yet.
// Safe to run on any database: it only fills empty pictures, matched by product name.
import "dotenv/config";
import { and, eq } from "drizzle-orm";
import { buildContext } from "@/backend/context-builder";
import { organizations, roles, userBranchRoles } from "@/backend/db/schema";
import { OWNER_ROLE } from "@/lib/permissions-catalog";
import { createDb } from "./client";
import { addDemoImages } from "./demo-images";

async function main() {
  const { db, sql } = createDb(process.env.DATABASE_URL!, { max: 1 });
  try {
    for (const org of await db.select({ id: organizations.id, name: organizations.name }).from(organizations)) {
      const [owner] = await db.select({ userId: userBranchRoles.userId, branchId: userBranchRoles.branchId })
        .from(userBranchRoles).innerJoin(roles, eq(roles.id, userBranchRoles.roleId))
        .where(and(eq(roles.orgId, org.id), eq(roles.name, OWNER_ROLE))).limit(1);
      if (!owner) { console.log(`${org.name}: no Owner, skipped.`); continue; }
      const ctx = await buildContext(db, { userId: owner.userId, requestedBranchId: owner.branchId });
      console.log(`${org.name}: added ${await addDemoImages(ctx)} product photo(s).`);
    }
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error("Adding photos failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
