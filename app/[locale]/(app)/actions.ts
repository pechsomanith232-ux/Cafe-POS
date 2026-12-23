"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { settingsResult } from "@/app/[locale]/(app)/settings/result";
import { BRANCH_COOKIE, getContext } from "@/backend/context";
import { assertBranchAccess } from "@/backend/permissions";
import { setUserPin, updateUserName } from "@/backend/services/users";
import { removeStoreImage, updateStoreProfile, uploadStoreImage } from "@/backend/services/store-profile";
import { MAX_IMAGE_BYTES } from "@/backend/storage";
import { ValidationError } from "@/lib/errors";
import type { StoreImageKind, StoreProfileInput } from "@/lib/store-profile";

const storeImageKind = z.enum(["logo", "paymentQr"]);

/** Branch switcher: remember the active branch (validated against the user's branches). */
export async function switchBranch(branchId: string) {
  return settingsResult(async () => {
    const ctx = await getContext();
    const id = z.uuid().parse(branchId);
    assertBranchAccess(ctx, id);
    (await cookies()).set(BRANCH_COOKIE, id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
    revalidatePath("/", "layout");
  });
}

/** Set your own manager PIN. */
export async function setMyPin(pin: string) {
  return settingsResult(async () => {
    const ctx = await getContext();
    await setUserPin(ctx, ctx.userId, pin);
  });
}

/** Change your own display name (My Profile). */
export async function updateMyName(name: string) {
  return settingsResult(async () => {
    const ctx = await getContext();
    await updateUserName(ctx, ctx.userId, name);
    revalidatePath("/", "layout");
  });
}

/** Owner: save the store's details (My profile → Store). */
export async function saveStoreProfile(input: StoreProfileInput) {
  return settingsResult(async () => {
    await updateStoreProfile(await getContext(), input);
    revalidatePath("/", "layout");
  });
}

/** Owner: upload the store logo or payment QR image. */
export async function uploadStoreImageAction(kind: StoreImageKind, form: FormData) {
  return settingsResult(async () => {
    const file = form.get("image");
    if (!(file instanceof File) || file.size === 0) throw new ValidationError("Choose an image file.");
    if (file.size > MAX_IMAGE_BYTES) throw new ValidationError("Images must be 2 MB or smaller.");
    await uploadStoreImage(await getContext(), storeImageKind.parse(kind), new Uint8Array(await file.arrayBuffer()));
    revalidatePath("/", "layout");
  });
}

export async function removeStoreImageAction(kind: StoreImageKind) {
  return settingsResult(async () => {
    await removeStoreImage(await getContext(), storeImageKind.parse(kind));
    revalidatePath("/", "layout");
  });
}
