import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { getContext } from "@/backend/context";
import { canManageMenu, canViewMenu } from "@/backend/menu-access";
import { listProducts } from "@/backend/queries/menu";
import { getStorage } from "@/backend/storage";
import { ProductsTable } from "./products-table";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/menu/products">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "MenuManagement" });
  return { title: t("products") };
}

export default async function ProductsPage({ params }: PageProps<"/[locale]/menu/products">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("MenuManagement");
  const ctx = await getContext();
  if (!canViewMenu(ctx)) return <AccessDenied permission="menu.view" />;
  const rows = await listProducts(ctx);
  const storage = getStorage();
  const withImages = await Promise.all(rows.map(async (r) => ({ ...r, imageUrl: r.imageKey ? await storage.url(r.imageKey) : null })));
  return (
    <>
      <PageHeader title={t("products")} description={t("productsHelp")} />
      <ProductsTable rows={withImages} canEdit={canManageMenu(ctx)} />
    </>
  );
}
