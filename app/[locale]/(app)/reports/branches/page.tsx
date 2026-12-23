import { BranchBars } from "@/frontend/components/reports/branch-bars";
import { ReportFilters } from "@/frontend/components/reports/report-filters";
import { ReportHeader, fmtRange } from "@/frontend/components/reports/report-header";
import { ReportTable } from "@/frontend/components/reports/report-table";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { getContext } from "@/backend/context";
import { hasPermission } from "@/backend/permissions";
import { branchComparison } from "@/backend/queries/reports/sales";
import { filterProps, readReportFilter } from "@/backend/reports/filters";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/reports/branches">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "ReportDetail" });
  return { title: t("branchComparison") };
}

export default async function BranchComparisonPage({ params, searchParams }: PageProps<"/[locale]/reports/branches">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("ReportDetail");
  const ctx = await getContext();
  if (!hasPermission(ctx, ctx.branchId, "reports.all_branches")) return <AccessDenied permission="reports.all_branches" />;
  const f = readReportFilter(ctx, await searchParams, "reports.profit");
  if (!f.branches.length) return <AccessDenied permission="reports.profit" />;
  const rows = await branchComparison(ctx, { ...f, branch: "all" });
  return (
    <>
      <ReportHeader title={t("branchComparison")} scope={`${t("allBranches")} · ${fmtRange(f.from, f.to)}`} description={t("branchHelp")} />
      <ReportFilters {...filterProps(f)} branches={[]} canAll={false} />
      <div className="mb-6 grid gap-6 rounded-lg border bg-card p-4 md:grid-cols-2">
        <BranchBars title={t("netSales")} rows={rows.map((r) => ({ branch: r.branch, value: r.netSales }))} />
        <BranchBars title={t("grossProfit")} rows={rows.map((r) => ({ branch: r.branch, value: r.grossProfit }))} />
      </div>
      <ReportTable filename={`branch-comparison-${f.from}-${f.to}.csv`} data={rows} columns={[
        { key: "branch", header: t("branch") }, { key: "orders", header: t("orders"), kind: "int" },
        { key: "netSales", header: t("netSales"), kind: "money" }, { key: "avgTicket", header: t("avgTicket"), kind: "money" },
        { key: "cogs", header: t("cogs"), kind: "money" }, { key: "grossProfit", header: t("grossProfit"), kind: "money" }, { key: "marginPct", header: t("margin"), kind: "pct" },
      ]} />
    </>
  );
}
