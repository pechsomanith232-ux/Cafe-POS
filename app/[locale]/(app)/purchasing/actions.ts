"use server";

import { getLocale, getTranslations } from "next-intl/server";
import { revalidatePath } from "next/cache";
import { toActionResult } from "@/lib/action-result";
import { getContext } from "@/backend/context";
import {
  allocateSupplierCredit,
  createSupplier,
  createSupplierReturn,
  deleteReceipt,
  recordSupplierPayment,
  saveAndPostReceipt, saveReceipt,
  updateSupplier,
} from "@/backend/services/purchasing";
import { listOpenReceipts } from "@/backend/queries/purchasing";
import type { PaymentDetails, ReceiptInput, SupplierInput, SupplierPaymentInput, SupplierReturnInput } from "@/lib/validators/purchasing";

// Thin actions (plan §2.2): context → one service → refresh.
const refresh = () => revalidatePath("/", "layout");

async function purchasingResult<T>(run: () => Promise<T>) {
  const result = await toActionResult(run);
  if (result.ok || (await getLocale()) === "en") return result;

  const t = await getTranslations("PurchaseErrors");
  const message = result.error;
  const remaining = /^You can't return more than was received \((.+) left\)\.$/.exec(message)?.[1];
  if (remaining) return { ...result, error: t("returnQuantity", { remaining }) };
  if (message.startsWith("A supplier named ")) return { ...result, error: t("duplicateSupplier") };
  if (/^Allocation of |^Allocations add up |^Only .* of this payment is unallocated/.test(message)) {
    return { ...result, error: t("allocationAmount") };
  }

  const known = {
    "Choose a payment method.": "paymentMethod",
    "Choose how the purchase was paid (payment method).": "paymentMethod",
    "Choose how the refund was received.": "refundMethod",
    "Unknown supplier.": "unknownSupplier",
    "Only cash can be paid from the drawer.": "cashDrawer",
  } as const;
  const key = Object.hasOwn(known, message) ? known[message as keyof typeof known] : "failed";
  return { ...result, error: t(key) };
}

export async function createSupplierAction(input: SupplierInput) {
  return purchasingResult(async () => {
    const s = await createSupplier(await getContext(), input);
    refresh();
    return { id: s.id };
  });
}

export async function updateSupplierAction(id: string, input: SupplierInput & { isActive?: boolean }) {
  return purchasingResult(async () => {
    await updateSupplier(await getContext(), id, input);
    refresh();
  });
}

export async function saveReceiptAction(id: string | null, input: ReceiptInput) {
  return purchasingResult(async () => {
    const r = await saveReceipt(await getContext(), id, input);
    refresh();
    return { id: r.id };
  });
}

/** Save the draft, then post it (with payment for direct purchases), in one click. */
export async function saveAndPostReceiptAction(id: string | null, input: ReceiptInput, payment?: PaymentDetails | null) {
  return purchasingResult(async () => {
    const ctx = await getContext();
    const r = await saveAndPostReceipt(ctx, id, input, payment);
    refresh();
    return { id: r.id };
  });
}

export async function deleteReceiptAction(id: string) {
  return purchasingResult(async () => {
    await deleteReceipt(await getContext(), id);
    refresh();
  });
}

export async function createSupplierReturnAction(input: SupplierReturnInput) {
  return purchasingResult(async () => {
    await createSupplierReturn(await getContext(), input);
    refresh();
  });
}

export async function recordSupplierPaymentAction(input: SupplierPaymentInput) {
  return purchasingResult(async () => {
    const p = await recordSupplierPayment(await getContext(), input);
    refresh();
    return { id: p.id };
  });
}

export async function allocateSupplierCreditAction(paymentId: string, allocations: { receiptId: string; amount: string }[]) {
  return purchasingResult(async () => {
    await allocateSupplierCredit(await getContext(), paymentId, allocations);
    refresh();
  });
}

export async function openReceiptsAction(supplierId: string) {
  return purchasingResult(async () => {
    const ctx = await getContext();
    return listOpenReceipts(ctx, supplierId, ctx.branchId);
  });
}
