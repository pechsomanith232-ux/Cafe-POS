import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { getContext } from "@/backend/context";
import { canManageMenu, canViewMenu } from "@/backend/menu-access";
import { listModifierGroups } from "@/backend/queries/menu";
import { ModifiersTable } from "./modifiers-table";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/menu/modifiers">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "MenuManagement" });
  return { title: t("groups") };
}

export default async function ModifiersPage({ params, searchParams }: PageProps<"/[locale]/menu/modifiers">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("MenuManagement");
  const ctx = await getContext();
  if (!canViewMenu(ctx)) return <AccessDenied permission="menu.view" />;
  const showInactive = (await searchParams).show === "all";
  const rows = await listModifierGroups(ctx, { includeInactive: showInactive });
  return (
    <>
      <PageHeader title={t("groups")} description={t("modifiersHelp")} />
      <ModifiersTable rows={rows} canEdit={canManageMenu(ctx)} showInactive={showInactive} />
    </>
  );
}
