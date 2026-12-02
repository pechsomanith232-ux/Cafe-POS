import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import type { Executor } from "@/backend/db/client";
import { organizations } from "@/backend/db/schema";
import { requirePermission, type AppContext } from "@/backend/permissions";
import { getStorage, MAX_IMAGE_BYTES, sniffImage, type Storage } from "@/backend/storage";
import { parseInput, ValidationError } from "@/lib/errors";
import { readStoreProfile, storeProfileInput, type StoreImageKind, type StoreProfileInput, type StoreProfileView, type StoredStoreProfile } from "@/lib/store-profile";
import { writeAudit } from "./audit";
import { inTransaction } from "./tx";

const KEY_FIELD = { logo: "logoKey", paymentQr: "paymentQrKey" } as const;
const KEY_DIR = { logo: "logo", paymentQr: "payment-qr" } as const;

async function loadOrg(db: Executor, orgId: string) {
  const [org] = await db.select({ name: organizations.name, settings: organizations.settings }).from(organizations).where(eq(organizations.id, orgId));
  return { name: org?.name ?? "", settings: (org?.settings ?? {}) as Record<string, unknown> };
}

/** Anyone signed in may read it (sidebar, receipts). */
export async function getStoreProfile(ctx: AppContext, storage: Storage = getStorage()): Promise<StoreProfileView> {
  const org = await loadOrg(ctx.db, ctx.orgId);
  const { logoKey, paymentQrKey, ...rest } = readStoreProfile(org.settings);
  return {
    ...rest,
    name: org.name,
    logoUrl: logoKey ? await storage.url(logoKey) : null,
    paymentQrUrl: paymentQrKey ? await storage.url(paymentQrKey) : null,
  };
}

/** Write the store part of organizations.settings, keeping every other settings key. */
async function writeStore(tx: Executor, ctx: AppContext, org: { settings: Record<string, unknown> }, store: StoredStoreProfile, name?: string) {
  await tx.update(organizations)
    .set({ settings: { ...org.settings, store }, ...(name !== undefined ? { name } : {}) })
    .where(eq(organizations.id, ctx.orgId));
}

/** Owner edits the store details (needs settings.manage). */
export async function updateStoreProfile(ctx: AppContext, input: StoreProfileInput): Promise<void> {
  requirePermission(ctx, ctx.branchId, "settings.manage");
  const { name, ...details } = parseInput(storeProfileInput, input);
  await inTransaction(ctx, async (tx, ctx) => {
    const org = await loadOrg(tx, ctx.orgId);
    const current = readStoreProfile(org.settings);
    const before = { name: org.name, ...current };
    await writeStore(tx, ctx, org, { ...current, ...details }, name);
    await writeAudit(tx, ctx, { action: "store.update", entity: "organization", entityId: ctx.orgId, before, after: { name, ...details } });
  });
}

/** Store the logo or payment QR image; the old file is removed afterwards (best effort). */
export async function uploadStoreImage(ctx: AppContext, kind: StoreImageKind, bytes: Uint8Array, storage: Storage = getStorage()) {
  requirePermission(ctx, ctx.branchId, "settings.manage");
  if (bytes.byteLength > MAX_IMAGE_BYTES) throw new ValidationError("Images must be 2 MB or smaller.");
  const type = sniffImage(bytes);
  if (!type) throw new ValidationError("Use a JPEG, PNG or WebP image.");
  const key = `store/${KEY_DIR[kind]}/${randomUUID().replaceAll("-", "")}.${type.ext}`;
  await storage.put(key, bytes, type.contentType);
  let old: string | null = null;
  try {
    old = await setImageKey(ctx, kind, key);
  } catch (e) {
    await storage.delete(key).catch(() => {});
    throw e;
  }
  if (old && old !== key) await storage.delete(old).catch(() => {});
  return { key };
}

export async function removeStoreImage(ctx: AppContext, kind: StoreImageKind, storage: Storage = getStorage()) {
  requirePermission(ctx, ctx.branchId, "settings.manage");
  const old = await setImageKey(ctx, kind, null);
  if (old) await storage.delete(old).catch(() => {});
}

async function setImageKey(ctx: AppContext, kind: StoreImageKind, key: string | null): Promise<string | null> {
  return inTransaction(ctx, async (tx, ctx) => {
    const org = await loadOrg(tx, ctx.orgId);
    const store = readStoreProfile(org.settings);
    const old = store[KEY_FIELD[kind]];
    await writeStore(tx, ctx, org, { ...store, [KEY_FIELD[kind]]: key });
    await writeAudit(tx, ctx, { action: key ? "store.image_set" : "store.image_removed", entity: "organization", entityId: ctx.orgId, after: { kind } });
    return old;
  });
}
