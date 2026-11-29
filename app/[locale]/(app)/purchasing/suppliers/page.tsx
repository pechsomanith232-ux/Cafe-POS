import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { getContext } from "@/backend/context";
import { hasPermission } from "@/backend/permissions";
import { listSuppliers } from "@/backend/queries/purchasing";
import { SuppliersTable } from "./suppliers-table";
import type { Locale } from "next-intl";
import { setRequestLocale } from "next-intl/server";

export const metadata = { title: "Suppliers · Café POS" };

export default async function SuppliersPage({ params, searchParams }: PageProps<"/[locale]/purchasing/suppliers">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const ctx = await getContext();
  if (!hasPermission(ctx, ctx.branchId, "purchasing.view")) return <AccessDenied permission="purchasing.view" />;
  const showInactive = (await searchParams).show === "all";
  const suppliers = await listSuppliers(ctx, { includeInactive: showInactive });
  const canEdit = hasPermission(ctx, ctx.branchId, "purchasing.receive") || hasPermission(ctx, ctx.branchId, "purchasing.pay");
  return (
    <>
      <PageHeader title="Suppliers" description="Amounts owed and credit are for this branch." />
      <SuppliersTable suppliers={suppliers} canEdit={canEdit} showInactive={showInactive} />
    </>
  );
}
