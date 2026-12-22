"use server";

import { revalidatePath } from "next/cache";
import { inventoryResult } from "@/app/[locale]/(app)/inventory/result";
import { getContext } from "@/backend/context";
import { cancelTransfer, createTransfer, receiveTransfer, sendTransfer } from "@/backend/services/transfers";
import type { ReceiveTransferInput, TransferInput } from "@/lib/validators/inventory";

const refresh = () => revalidatePath("/[locale]/(app)/inventory", "layout");

export async function createTransferAction(input: TransferInput, send: boolean) {
  return inventoryResult(async () => {
    const ctx = await getContext();
    const t = await createTransfer(ctx, input, { send });
    refresh();
    return { id: t.id };
  });
}
export async function sendTransferAction(id: string) {
  return inventoryResult(async () => { await sendTransfer(await getContext(), id); refresh(); });
}
export async function cancelTransferAction(id: string) {
  return inventoryResult(async () => { await cancelTransfer(await getContext(), id); refresh(); });
}
export async function receiveTransferAction(id: string, input: ReceiveTransferInput) {
  return inventoryResult(async () => { await receiveTransfer(await getContext(), id, input); refresh(); });
}
