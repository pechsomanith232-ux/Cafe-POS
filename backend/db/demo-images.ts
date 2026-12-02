import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { and, eq, isNull } from "drizzle-orm";
import { products } from "@/backend/db/schema";
import type { AppContext } from "@/backend/permissions";
import { uploadProductImage } from "@/backend/services/menu-images";
import { getStorage, type Storage } from "@/backend/storage";

// Photos for the demo menu (Unsplash License, see demo-images/CREDITS.md),
// one file per product, named after the product: "Ham & Cheese Toastie" → ham-and-cheese-toastie.jpg.
const DIR = join(process.cwd(), "backend", "db", "demo-images");

export const demoImageSlug = (name: string) =>
  name.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function readDemoImage(name: string): Uint8Array | null {
  const file = join(DIR, `${demoImageSlug(name)}.jpg`);
  return existsSync(file) ? new Uint8Array(readFileSync(file)) : null;
}

/** Give every product without a picture its demo photo, if there is one. Returns how many were added. */
export async function addDemoImages(ctx: AppContext, storage: Storage = getStorage()): Promise<number> {
  const rows = await ctx.db.select({ id: products.id, name: products.name }).from(products)
    .where(and(eq(products.orgId, ctx.orgId), isNull(products.imageKey)));
  let added = 0;
  for (const p of rows) {
    const bytes = readDemoImage(p.name);
    if (!bytes) continue;
    await uploadProductImage(ctx, p.id, bytes, storage);
    added++;
  }
  return added;
}
