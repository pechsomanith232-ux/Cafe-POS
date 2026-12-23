"use server";

import { revalidatePath } from "next/cache";
import { settingsResult } from "@/app/[locale]/(app)/settings/result";
import { getContext } from "@/backend/context";
import { saveBranchPosSettings, saveDiningTable, savePaymentMethod, setExchangeRate } from "@/backend/services/pos-settings";
import type { BranchPosSettingsInput, DiningTableInput, PaymentMethodInput } from "@/lib/validators/pos";

export async function saveDiningTableAction(id: string | null, input: DiningTableInput) {
  return settingsResult(async () => {
    await saveDiningTable(await getContext(), id, input);
    revalidatePath("/", "layout");
  });
}

export async function setExchangeRateAction(input: { branchId: string; currencyCode: string; rate: string }) {
  return settingsResult(async () => {
    await setExchangeRate(await getContext(), input);
    revalidatePath("/", "layout");
  });
}

export async function savePaymentMethodAction(id: string | null, input: PaymentMethodInput) {
  return settingsResult(async () => {
    await savePaymentMethod(await getContext(), id, input);
    revalidatePath("/", "layout");
  });
}

export async function saveBranchPosSettingsAction(input: BranchPosSettingsInput) {
  return settingsResult(async () => {
    await saveBranchPosSettings(await getContext(), input);
    revalidatePath("/", "layout");
  });
}
