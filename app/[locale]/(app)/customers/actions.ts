"use server";

import { getLocale, getTranslations } from "next-intl/server";
import { revalidatePath } from "next/cache";
import { toActionResult } from "@/lib/action-result";
import { getContext } from "@/backend/context";
import { recordCustomerPayment, saveCustomer } from "@/backend/services/customers";
import type { CustomerInput, CustomerPaymentInput } from "@/lib/validators/customers";

async function customerResult<T>(run: () => Promise<T>) {
  const result = await toActionResult(run);
  if (result.ok || (await getLocale()) === "en") return result;
  const t = await getTranslations("Customers");
  const field = Object.keys(result.fieldErrors ?? {})[0];

  switch (field) {
    case "name": return { ...result, error: t("invalidName") };
    case "phone": return { ...result, error: t("tooLong", { max: 30 }) };
    case "creditLimit": return { ...result, error: t("invalidLimit") };
    case "note": return { ...result, error: t("tooLong", { max: 300 }) };
    case "amount": return { ...result, error: t("invalidAmount") };
    case "reference": return { ...result, error: t("tooLong", { max: 80 }) };
    case "methodId": return { ...result, error: t("chooseMethod") };
  }

  const message = result.error;
  if (message === "Customer not found.") return { ...result, error: t("notFound") };
  if (message === "Choose how the customer paid.") return { ...result, error: t("chooseMethod") };
  if (message.includes("drawer") || message.includes("open shift")) return { ...result, error: t("cashNeedsShift") };
  return { ...result, error: t("failed") };
}

export async function saveCustomerAction(id: string | null, input: CustomerInput) {
  return customerResult(async () => {
    const c = await saveCustomer(await getContext(), id, input);
    revalidatePath("/[locale]/(app)/customers", "page");
    return { id: c.id };
  });
}

export async function customerPaymentAction(input: CustomerPaymentInput) {
  return customerResult(async () => {
    await recordCustomerPayment(await getContext(), input);
    revalidatePath("/[locale]/(app)/customers", "layout");
  });
}
