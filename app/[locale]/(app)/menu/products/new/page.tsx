import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { ProductForm } from "@/frontend/components/menu/product-form";
import { getContext } from "@/backend/context";
import { canManageMenu } from "@/backend/menu-access";
import { canSeeCost, listMenuCategories, listModifierGroups, listRecipeItems } from "@/backend/queries/menu";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/menu/products/new">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "MenuManagement" });
  return { title: t("newProduct") };
}

export default async function NewProductPage({ params }: PageProps<"/[locale]/menu/products/new">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("MenuManagement");
  const ctx = await getContext();
  if (!canManageMenu(ctx)) return <AccessDenied permission="menu.manage" />;
  const [categories, groups, items] = await Promise.all([listMenuCategories(ctx), listModifierGroups(ctx), listRecipeItems(ctx)]);
  return (
    <>
      <PageHeader title={t("newProduct")} description={t("newProductHelp")} />
      <ProductForm categories={categories} groups={groups} items={items} showCost={canSeeCost(ctx)} canEdit />
    </>
  );
}
