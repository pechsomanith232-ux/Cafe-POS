import { ReportFilters } from "@/frontend/components/reports/report-filters";
import { ReportHeader, fmtRange } from "@/frontend/components/reports/report-header";
import { ReportTable, type ReportColumn } from "@/frontend/components/reports/report-table";
import { StatTiles } from "@/frontend/components/reports/stat-tiles";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { getContext } from "@/backend/context";
import { usd } from "@/lib/format";
import { profitReport } from "@/backend/queries/reports/profit";
import { filterProps, readReportFilter } from "@/backend/reports/filters";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/reports/profit">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "ReportDetail" });
  return { title: t("profit") };
}


export default async function ProfitPage({ params, searchParams }: PageProps<"/[locale]/reports/profit">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("ReportDetail");
  const cols = (first: string): ReportColumn[] => [
    { key: "label", header: first },
    { key: "qty", header: t("qty"), kind: "int" },
    { key: "netSales", header: t("netSales"), kind: "money" },
    { key: "cogs", header: t("cogs"), kind: "money" },
    { key: "grossProfit", header: t("grossProfit"), kind: "money" },
    { key: "marginPct", header: t("margin"), kind: "pct" },
    { key: "theoreticalCost", header: t("theoreticalCost"), kind: "money" },
  ];
  const SOURCES: Record<string, string> = { actual: t("actualSource"), theoretical: t("estimatedSource"), none: t("noRecipe") };
  const ctx = await getContext();
  const f = readReportFilter(ctx, await searchParams, "reports.profit");
  if (!f.branches.length) return <AccessDenied permission="reports.profit" />;
  const p = await profitReport(ctx, f);
  const totals = p.totals;
  return (
    <>
      <ReportHeader title={t("profit")} scope={`${f.branch === "all" ? t("allBranches") : f.branchLabel} · ${fmtRange(f.from, f.to)}`}
        description={t("profitHelp")} />
      <ReportFilters {...filterProps(f)} />
      <StatTiles tiles={[
        { label: t("netSales"), value: usd(totals.netSales), note: t("withoutTax") },
        { label: t("cogs"), value: usd(totals.cogs) },
        { label: t("grossProfit"), value: usd(totals.grossProfit) },
        { label: t("margin"), value: totals.marginPct === null ? "—" : `${totals.marginPct}%` },
        { label: t("theoreticalCost"), value: usd(totals.theoreticalCost), note: t("outsideLedger") },
      ]} />
      <h2 className="mb-2 font-medium">{t("byProduct")}</h2>
      <ReportTable filename={`profit-by-product-${f.from}-${f.to}.csv`} data={p.byProduct} columns={cols(t("product"))} />
      <h2 className="mt-6 mb-2 font-medium">{t("byCategory")}</h2>
      <ReportTable filename={`profit-by-category-${f.from}-${f.to}.csv`} data={p.byCategory} columns={cols(t("category"))} />
      <h2 className="mt-6 mb-2 font-medium">{t("costSources")}</h2>
      <ReportTable filename={`cost-sources-${f.from}-${f.to}.csv`} data={p.costSources} columns={[
        { key: "source", header: t("source"), labels: SOURCES }, { key: "lines", header: t("linesSold"), kind: "int" }, { key: "cost", header: t("recordedCost"), kind: "money" },
      ]} />
    </>
  );
}
