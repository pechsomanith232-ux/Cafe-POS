import { ReportFilters } from "@/frontend/components/reports/report-filters";
import { ReportHeader, fmtRange } from "@/frontend/components/reports/report-header";
import { ReportTable } from "@/frontend/components/reports/report-table";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { getContext } from "@/backend/context";
import { salesByStaff } from "@/backend/queries/reports/sales";
import { filterProps, readReportFilter } from "@/backend/reports/filters";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/reports/staff">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "ReportDetail" });
  return { title: t("salesByStaff") };
}

export default async function StaffReportPage({ params, searchParams }: PageProps<"/[locale]/reports/staff">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("ReportDetail");
  const ctx = await getContext();
  const f = readReportFilter(ctx, await searchParams, "reports.sales");
  if (!f.branches.length) return <AccessDenied permission="reports.sales" />;
  const rows = await salesByStaff(ctx, f);
  return (
    <>
      <ReportHeader title={t("salesByStaff")} scope={`${f.branch === "all" ? t("allBranches") : f.branchLabel} · ${fmtRange(f.from, f.to)}`}
        description={t("staffHelp")} />
      <ReportFilters {...filterProps(f)} />
      <ReportTable filename={`sales-by-staff-${f.from}-${f.to}.csv`} data={rows} columns={[
        { key: "name", header: t("staff") },
        { key: "orders", header: t("orders"), kind: "int" },
        { key: "netSales", header: t("netSales"), kind: "money" },
        { key: "avgTicket", header: t("avgTicket"), kind: "money" },
        { key: "voids", header: t("voids"), kind: "int" },
        { key: "voidTotal", header: t("voidedValue"), kind: "money" },
        { key: "refunds", header: t("refunds"), kind: "int" },
        { key: "refundTotal", header: t("refunded"), kind: "money" },
      ]} />
    </>
  );
}
