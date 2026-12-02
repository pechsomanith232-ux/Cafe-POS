import { z } from "zod";

// The business's own details, kept in organizations.settings.store (jsonb); the
// store name itself is organizations.name. Shown in the sidebar and on receipts.

const text = (max: number) => z.string().trim().max(max).default("");

/** What the owner types in My profile → Store. Empty strings mean "not set". */
export const storeProfileInput = z.object({
  name: z.string().trim().min(1, "Store name is required").max(100),
  phone: text(40),
  email: z.union([z.literal(""), z.email("Enter a valid email")]).default(""),
  address: text(200),
  website: text(200),
  facebook: text(200),
  telegram: text(100),
  /** A line printed above the payment QR, e.g. "Scan to pay with ABA / KHQR". */
  paymentNote: text(120),
});
export type StoreProfileInput = z.input<typeof storeProfileInput>;

const storedSchema = storeProfileInput.omit({ name: true }).extend({
  logoKey: z.string().nullable().default(null),
  paymentQrKey: z.string().nullable().default(null),
});
export type StoredStoreProfile = z.infer<typeof storedSchema>;

/** Typed view of organizations.settings.store; bad or missing data falls back to empty. */
export function readStoreProfile(settings: unknown): StoredStoreProfile {
  const raw = (settings && typeof settings === "object" ? (settings as Record<string, unknown>).store : undefined) ?? {};
  const parsed = storedSchema.safeParse(raw);
  return parsed.success ? parsed.data : storedSchema.parse({});
}

/** Plain data for the browser: details plus image URLs. */
export type StoreProfileView = Omit<StoredStoreProfile, "logoKey" | "paymentQrKey"> & {
  name: string;
  logoUrl: string | null;
  paymentQrUrl: string | null;
};

export type StoreImageKind = "logo" | "paymentQr";
