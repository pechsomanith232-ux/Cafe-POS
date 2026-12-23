import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { getContext } from "@/backend/context";
import { hasPermission } from "@/backend/permissions";
import { listBranches } from "@/backend/queries/settings";
import { BranchesManager } from "./branches-manager";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/settings/branches">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "Settings" });
  return { title: t("branches") };
}

export default async function BranchesPage({ params }: PageProps<"/[locale]/settings/branches">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("Settings");
  const ctx = await getContext();
  if (!hasPermission(ctx, ctx.branchId, "settings.manage")) return <AccessDenied permission="settings.manage" />;
  const branches = await listBranches(ctx);
  return (
    <>
      <PageHeader title={t("branches")} description={t("branchHelp")} />
      <BranchesManager branches={branches} />
    </>
  );
}
