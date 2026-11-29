import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { getContext } from "@/backend/context";
import { hasPermission } from "@/backend/permissions";
import { listCustomers } from "@/backend/queries/customers";
import { CustomersTable } from "./customers-table";
import type { Locale } from "next-intl";
import { setRequestLocale } from "next-intl/server";

export const metadata = { title: "Customers · Café POS" };

export default async function CustomersPage({ params }: PageProps<"/[locale]/customers">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const ctx = await getContext();
  const canManage = hasPermission(ctx, ctx.branchId, "customers.manage");
  if (!canManage && !hasPermission(ctx, ctx.branchId, "ar.receive_payment")) return <AccessDenied permission="customers.manage" />;
  const rows = await listCustomers(ctx, { includeInactive: true });
  return (
    <>
      <PageHeader title="Customers" description="Customers with a credit account can have orders charged at the POS and pay later." />
      <CustomersTable rows={rows} canManage={canManage} />
    </>
  );
}
