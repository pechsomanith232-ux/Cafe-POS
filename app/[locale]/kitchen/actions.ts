"use server";

import { toActionResult } from "@/lib/action-result";
import { getContext } from "@/backend/context";
import { setKitchenStatus } from "@/backend/services/orders";

export async function setKitchenStatusAction(lineId: string, status: string) {
  return toActionResult(async () => setKitchenStatus(await getContext(), lineId, status));
}
