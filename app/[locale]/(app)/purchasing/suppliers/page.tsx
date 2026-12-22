import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { getContext } from "@/backend/context";
import { hasPermission } from "@/backend/permissions";
import { listSuppliers } from "@/backend/queries/purchasing";
import { SuppliersTable } from "./suppliers-table";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/purchasing/suppliers">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "PurchaseSuppliers" });
  return { title: t("suppliers") };
}

export default async function SuppliersPage({ params, searchParams }: PageProps<"/[locale]/purchasing/suppliers">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("PurchaseSuppliers");
  const ctx = await getContext();
  if (!hasPermission(ctx, ctx.branchId, "purchasing.view")) return <AccessDenied permission="purchasing.view" />;
  const showInactive = (await searchParams).show === "all";
  const suppliers = await listSuppliers(ctx, { includeInactive: showInactive });
  const canEdit = hasPermission(ctx, ctx.branchId, "purchasing.receive") || hasPermission(ctx, ctx.branchId, "purchasing.pay");
  return (
    <>
      <PageHeader title={t("suppliers")} description={t("supplierInfo")} />
      <SuppliersTable suppliers={suppliers} canEdit={canEdit} showInactive={showInactive} />
    </>
  );
}
