import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { getContext } from "@/backend/context";
import { canManageMenu, canViewMenu } from "@/backend/menu-access";
import { listMenuCategories } from "@/backend/queries/menu";
import { CategoriesTable } from "./categories-table";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/menu/categories">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "MenuManagement" });
  return { title: t("categories") };
}

export default async function MenuCategoriesPage({ params }: PageProps<"/[locale]/menu/categories">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("MenuManagement");
  const ctx = await getContext();
  if (!canViewMenu(ctx)) return <AccessDenied permission="menu.view" />;
  const rows = await listMenuCategories(ctx, { includeInactive: true });
  return (
    <>
      <PageHeader title={t("categories")} description={t("categoryHelp")} />
      <CategoriesTable rows={rows} canEdit={canManageMenu(ctx)} />
    </>
  );
}
