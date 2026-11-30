import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { organizations } from "@/backend/db/schema";
import { ForbiddenError } from "@/backend/permissions";
import { getStoreProfile, removeStoreImage, updateStoreProfile, uploadStoreImage } from "@/backend/services/store-profile";
import { localDriver } from "@/backend/storage";
import { ValidationError } from "@/lib/errors";
import { closeTestDb, withRollback } from "./helpers/db";
import { createWorld } from "./helpers/fixtures";

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const dirs: string[] = [];
afterAll(async () => { for (const d of dirs) await rm(d, { recursive: true, force: true }); await closeTestDb(); });

const files = async (dir: string) =>
  (await readdir(dir, { recursive: true }).catch(() => [])).map((x) => String(x).replaceAll("\\", "/")).filter((x) => x.endsWith(".png"));

describe("store profile", () => {
  it("owner saves name and details; other settings keys are kept", async () => {
    await withRollback(async (tx) => {
      const w = await createWorld(tx);
      const owner = await w.ctxFor(w.users.owner);
      await tx.update(organizations).set({ settings: { other: 1 } }).where(eq(organizations.id, owner.orgId));
      await updateStoreProfile(owner, { name: "  Oshare Coffee ", phone: "012 345 678", email: "hi@oshare.test", telegram: "@oshare" });
      const p = await getStoreProfile(owner);
      expect(p).toMatchObject({ name: "Oshare Coffee", phone: "012 345 678", email: "hi@oshare.test", telegram: "@oshare", facebook: "", logoUrl: null });
      const [org] = await tx.select().from(organizations).where(eq(organizations.id, owner.orgId));
      expect((org.settings as Record<string, unknown>).other).toBe(1);
    });
  });

  it("refuses a blank name, a bad email and users without settings.manage", async () => {
    await withRollback(async (tx) => {
      const w = await createWorld(tx);
      const owner = await w.ctxFor(w.users.owner);
      await expect(updateStoreProfile(owner, { name: " " })).rejects.toThrow(ValidationError);
      await expect(updateStoreProfile(owner, { name: "X", email: "nope" })).rejects.toThrow(ValidationError);
      const cashier = await w.ctxFor(w.users.cashier);
      await expect(updateStoreProfile(cashier, { name: "Mine" })).rejects.toThrow(ForbiddenError);
      await expect(uploadStoreImage(cashier, "logo", PNG)).rejects.toThrow(ForbiddenError);
    });
  });

  it("uploads, replaces and removes the logo and payment QR", async () => {
    await withRollback(async (tx) => {
      const dir = await mkdtemp(join(tmpdir(), "store-")); dirs.push(dir);
      const storage = localDriver(dir);
      const w = await createWorld(tx);
      const owner = await w.ctxFor(w.users.owner);
      const a = await uploadStoreImage(owner, "logo", PNG, storage);
      const b = await uploadStoreImage(owner, "logo", PNG, storage);
      const qr = await uploadStoreImage(owner, "paymentQr", PNG, storage);
      expect(a.key).toMatch(/^store\/logo\/[a-f0-9]{32}\.png$/);
      expect(qr.key).toMatch(/^store\/payment-qr\//);
      expect((await files(dir)).sort()).toEqual([b.key, qr.key].sort());
      // Saving the details afterwards keeps the images.
      await updateStoreProfile(owner, { name: "Oshare" });
      expect((await getStoreProfile(owner, storage)).logoUrl).toBe(`/api/uploads/${b.key}`);
      await removeStoreImage(owner, "logo", storage);
      expect((await getStoreProfile(owner, storage)).logoUrl).toBeNull();
      expect(await files(dir)).toEqual([qr.key]);
    });
  });
});
