import { getLocale, getTranslations } from "next-intl/server";
import { toActionResult } from "@/lib/action-result";

export async function settingsResult<T>(run: () => Promise<T>) {
  const result = await toActionResult(run);
  // The create-user dialog uses this conflict message to mark the username field.
  if (result.ok || result.error === "Username already taken." || (await getLocale()) === "en") return result;
  const t = await getTranslations("Settings");
  const message = result.error;
  const branchCode = /^Branch code (.+) is already used[.]$/.exec(message)?.[1];
  if (branchCode) return { ...result, error: t("duplicateBranch", { code: branchCode }) };
  if (message.startsWith("A user with email ")) return { ...result, error: t("duplicateEmail") };
  if (/already exists|already a .* named/.test(message)) return { ...result, error: t("duplicateName") };
  if (message.startsWith("You can't edit your own role.")) return { ...result, error: t("ownRole") };
  if (message.startsWith("The Owner role")) return { ...result, error: t("ownerLocked") };
  if (/your own role doesn't have|limit than your own|can't change your own role/.test(message)) {
    return { ...result, error: t("roleRestriction") };
  }

  const messages = {
    "You can't deactivate your only active branch.": "onlyBranch",
    "This role is still assigned to users. Change their role first.": "roleInUse",
    "Too many incorrect PINs. Wait 5 minutes and try again.": "pinLocked",
    "PIN incorrect, or this person can't approve this action.": "wrongPin",
    "Images must be 2 MB or smaller.": "imageSize",
    "Choose an image file.": "imageFormat",
    "Use a JPEG, PNG or WebP image.": "imageFormat",
  } as const;
  const key = Object.hasOwn(messages, message) ? messages[message as keyof typeof messages] : result.fieldErrors ? "invalidInput" : "failed";
  return { ...result, error: t(key) };
}
