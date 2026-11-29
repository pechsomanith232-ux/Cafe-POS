import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { getContext } from "@/backend/context";
import { todayLocal } from "@/lib/dates";
import { hasPermission } from "@/backend/permissions";
import { arAging } from "@/backend/queries/customers";
import { ArAgingTable } from "./ar-aging-table";
import type { Locale } from "next-intl";
import { setRequestLocale } from "next-intl/server";

export const metadata = { title: "AR aging · Café POS" };

export default async function ArAgingPage({ params, searchParams }: PageProps<"/[locale]/customers/aging">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const ctx = await getContext();
  if (!hasPermission(ctx, ctx.branchId, "reports.ar")) return <AccessDenied permission="reports.ar" />;
  const sp = await searchParams;
  const asOf = typeof sp.asOf === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.asOf) ? sp.asOf : todayLocal();
  const data = await arAging(ctx, { asOf });
  return (
    <>
      <PageHeader title="AR aging" description="What customers owe on their accounts, by days since the charge." />
      <ArAgingTable data={data} />
    </>
  );
}
