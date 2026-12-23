import { notFound } from "next/navigation";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { ModifierGroupForm } from "@/frontend/components/menu/modifier-group-form";
import { getContext } from "@/backend/context";
import { NotFoundError } from "@/lib/errors";
import { canManageMenu, canViewMenu } from "@/backend/menu-access";
import { canSeeCost, getModifierGroup, listRecipeItems, recipeItemIds } from "@/backend/queries/menu";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export default async function ModifierGroupPage({ params }: PageProps<"/[locale]/menu/modifiers/[id]">) {
  const { id, locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("MenuManagement");
  const ctx = await getContext();
  if (!canViewMenu(ctx)) return <AccessDenied permission="menu.view" />;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const group = await getModifierGroup(ctx, id).catch((err) => {
    if (err instanceof NotFoundError) notFound();
    throw err;
  });
  const items = await listRecipeItems(ctx, { includeItemIds: recipeItemIds(group.modifiers) });
  return (
    <>
      <PageHeader title={group.name} description={t("futureSales")} />
      <ModifierGroupForm key={group.updatedAt.toISOString()} group={group} items={items} showCost={canSeeCost(ctx)} canEdit={canManageMenu(ctx)} />
    </>
  );
}
