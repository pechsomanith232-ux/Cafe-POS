import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { ModifierGroupForm } from "@/frontend/components/menu/modifier-group-form";
import { getContext } from "@/backend/context";
import { canManageMenu } from "@/backend/menu-access";
import { canSeeCost, listRecipeItems } from "@/backend/queries/menu";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/menu/modifiers/new">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "MenuManagement" });
  return { title: t("newModifierGroup") };
}

export default async function NewModifierGroupPage({ params }: PageProps<"/[locale]/menu/modifiers/new">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("MenuManagement");
  const ctx = await getContext();
  if (!canManageMenu(ctx)) return <AccessDenied permission="menu.manage" />;
  const items = await listRecipeItems(ctx);
  return (
    <>
      <PageHeader title={t("newModifierGroup")} description={t("modifierExample")} />
      <ModifierGroupForm items={items} showCost={canSeeCost(ctx)} canEdit />
    </>
  );
}
