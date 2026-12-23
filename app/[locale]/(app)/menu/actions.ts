"use server";

import { getLocale, getTranslations } from "next-intl/server";
import { revalidatePath } from "next/cache";
import { toActionResult } from "@/lib/action-result";
import { getContext } from "@/backend/context";
import { ValidationError } from "@/lib/errors";
import { comboCost } from "@/backend/queries/menu";
import {
  createMenuCategory,
  saveModifierGroup,
  saveProduct,
  setBranchVariantPrice,
  updateMenuCategory,
} from "@/backend/services/menu";
import { removeProductImage, uploadProductImage } from "@/backend/services/menu-images";
import { MAX_IMAGE_BYTES } from "@/backend/storage";
import type { MenuCategoryInput, ModifierGroupInput, ProductInput } from "@/lib/validators/menu";

// Thin actions (plan §2.2): context → one service → refresh.
const refresh = () => revalidatePath("/", "layout");

async function menuResult<T>(run: () => Promise<T>) {
  const result = await toActionResult(run);
  if (result.ok || (await getLocale()) === "en") return result;
  const t = await getTranslations("MenuManagement");
  const field = Object.keys(result.fieldErrors ?? {})[0] ?? "";
  const message = result.error;
  if (message.includes("already exists")) return { ...result, error: t("duplicate") };
  if (message === "Images must be 2 MB or smaller.") return { ...result, error: t("imageSize") };
  if (/image|JPEG|WebP/i.test(message)) return { ...result, error: t("chooseImage") };
  if (field.includes("recipe") || /unit for|in recipe|added to a recipe/.test(message)) return { ...result, error: t("recipeError") };
  if (/price/i.test(field)) return { ...result, error: t("priceError") };
  if (field.endsWith("name")) return { ...result, error: t("nameError") };
  if (field === "color") return { ...result, error: t("colourError") };
  return { ...result, error: t("failed") };
}

export async function saveProductAction(id: string | null, input: ProductInput) {
  return menuResult(async () => {
    const p = await saveProduct(await getContext(), id, input);
    refresh();
    return { id: p.id };
  });
}

export async function uploadProductImageAction(productId: string, form: FormData) {
  return menuResult(async () => {
    const file = form.get("image");
    if (!(file instanceof File) || file.size === 0) throw new ValidationError("Choose an image file.");
    if (file.size > MAX_IMAGE_BYTES) throw new ValidationError("Images must be 2 MB or smaller.");
    await uploadProductImage(await getContext(), productId, new Uint8Array(await file.arrayBuffer()));
    refresh();
  });
}

export async function removeProductImageAction(productId: string) {
  return menuResult(async () => {
    await removeProductImage(await getContext(), productId);
    refresh();
  });
}

export async function setBranchPriceAction(input: { branchId: string; variantId: string; price: string | null; isAvailable: boolean }) {
  return menuResult(async () => {
    await setBranchVariantPrice(await getContext(), input);
    refresh();
  });
}

export async function comboCostAction(variantId: string, modifierIds: string[]) {
  return menuResult(async () => comboCost(await getContext(), { variantId, modifierIds }));
}

export async function saveModifierGroupAction(id: string | null, input: ModifierGroupInput) {
  return menuResult(async () => {
    const g = await saveModifierGroup(await getContext(), id, input);
    refresh();
    return { id: g.id };
  });
}

export async function createMenuCategoryAction(input: MenuCategoryInput) {
  return menuResult(async () => {
    await createMenuCategory(await getContext(), input);
    refresh();
  });
}

export async function updateMenuCategoryAction(id: string, input: MenuCategoryInput & { isActive?: boolean }) {
  return menuResult(async () => {
    await updateMenuCategory(await getContext(), id, input);
    refresh();
  });
}
