import { ReportFilters } from "@/frontend/components/reports/report-filters";
import { ReportHeader, fmtRange } from "@/frontend/components/reports/report-header";
import { ReportTable } from "@/frontend/components/reports/report-table";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { getContext } from "@/backend/context";
import { shiftList } from "@/backend/queries/reports/logs";
import { filterProps, readReportFilter } from "@/backend/reports/filters";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/reports/shifts">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "ReportDetail" });
  return { title: t("shifts") };
}

export default async function ShiftsReportPage({ params, searchParams }: PageProps<"/[locale]/reports/shifts">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("ReportDetail");
  const ctx = await getContext();
  const f = readReportFilter(ctx, await searchParams, "reports.sales");
  if (!f.branches.length) return <AccessDenied permission="reports.sales" />;
  const rows = await shiftList(ctx, f);
  return (
    <>
      <ReportHeader title={t("shifts")} scope={`${f.branch === "all" ? t("allBranches") : f.branchLabel} · ${fmtRange(f.from, f.to)}`} description={t("shiftsHelp")} />
      <ReportFilters {...filterProps(f)} />
      <ReportTable filename={`shifts-${f.from}-${f.to}.csv`} data={rows} columns={[
        { key: "openedAt", header: t("opened"), kind: "datetime", link: { prefix: "/pos/shift/", key: "id", suffix: "/report" } },
        { key: "branch", header: t("branch") },
        { key: "register", header: t("register") },
        { key: "status", header: t("status"), labels: { open: t("open"), closed: t("closed") } },
        { key: "openedBy", header: t("openedBy") },
        { key: "closedAt", header: t("closed"), kind: "datetime" },
        { key: "closedBy", header: t("closedBy") },
        { key: "orders", header: t("orders"), kind: "int" },
        { key: "sales", header: t("salesBeforeRefunds"), kind: "money" },
      ]} />
    </>
  );
}
