import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { ProductForm } from "@/frontend/components/menu/product-form";
import { getContext } from "@/backend/context";
import { canManageMenu } from "@/backend/menu-access";
import { canSeeCost, listMenuCategories, listModifierGroups, listRecipeItems } from "@/backend/queries/menu";
import type { Locale } from "next-intl";
import { setRequestLocale } from "next-intl/server";

export const metadata = { title: "New product · Café POS" };

export default async function NewProductPage({ params }: PageProps<"/[locale]/menu/products/new">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const ctx = await getContext();
  if (!canManageMenu(ctx)) return <AccessDenied permission="menu.manage" />;
  const [categories, groups, items] = await Promise.all([listMenuCategories(ctx), listModifierGroups(ctx), listRecipeItems(ctx)]);
  return (
    <>
      <PageHeader title="New product" description="Add the variants you sell (e.g. Regular, Large) with a recipe for each, so stock is used up when it's sold." />
      <ProductForm categories={categories} groups={groups} items={items} showCost={canSeeCost(ctx)} canEdit />
    </>
  );
}
