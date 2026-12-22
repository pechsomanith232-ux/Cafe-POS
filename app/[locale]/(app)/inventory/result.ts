import { getLocale, getTranslations } from "next-intl/server";
import { toActionResult } from "@/lib/action-result";

// Preserve English service details and structured field errors for callers.
export async function inventoryResult<T>(run: () => Promise<T>) {
  const result = await toActionResult(run);
  if (result.ok || (await getLocale()) === "en") return result;
  const tr = await getTranslations("Inventory");
  const field = Object.keys(result.fieldErrors ?? {})[0] ?? "";
  const message = result.error;
  function label() {
    if (field === "note") return tr("noteRequired");
    if (field === "toBranchId" || /branch to send/.test(message)) return tr("invalidBranch");
    if (field.endsWith("qtyReceived") || message.includes("receive more")) return tr("invalidReceived");
    if (field.endsWith("itemId") || field === "lines") return tr("invalidLine");
    if (/qty|unitCost/.test(field)) return tr("invalidQty");
    if (message.includes("already in progress")) return tr("openCount");
    if (/already exists|already used/.test(message)) return tr("conflict");
    if (/in stock|insufficient stock/i.test(message)) return tr("insufficient");
    return tr("failed");
  }
  return { ...result, error: label() };
}
