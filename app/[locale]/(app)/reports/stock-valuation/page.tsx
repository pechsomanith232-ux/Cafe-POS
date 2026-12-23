import { ReportFilters } from "@/frontend/components/reports/report-filters";
import { ReportHeader } from "@/frontend/components/reports/report-header";
import { ReportTable } from "@/frontend/components/reports/report-table";
import { StatTiles } from "@/frontend/components/reports/stat-tiles";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { getContext } from "@/backend/context";
import { usd } from "@/lib/format";
import { stockValuation, type ValuationUnit } from "@/backend/queries/reports/inventory";
import { asOfParam, filterProps, readReportFilter, str } from "@/backend/reports/filters";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/reports/stock-valuation">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "ReportDetail" });
  return { title: t("valuation") };
}

export default async function StockValuationPage({ params, searchParams }: PageProps<"/[locale]/reports/stock-valuation">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("ReportDetail");
  const UNITS: Record<ValuationUnit, string> = { base: t("baseUnit"), purchase: t("purchaseUnit"), count: t("countUnit") };
  const ctx = await getContext();
  const sp = await searchParams;
  const f = readReportFilter(ctx, sp, "reports.inventory");
  if (!f.branches.length) return <AccessDenied permission="reports.inventory" />;
  const asOf = asOfParam(sp.asOf, f.today);
  const unit = (Object.keys(UNITS) as ValuationUnit[]).find((u) => u === str(sp.unit)) ?? "base";
  const v = await stockValuation(ctx, { branch: f.branch, asOf, unit });
  return (
    <>
      <ReportHeader title={t("valuation")} scope={`${f.branch === "all" ? t("allBranches") : f.branchLabel} · ${t("asOfDate", { date: asOf })}`} description={t("valuationHelp")} />
      <ReportFilters {...filterProps(f)} dates="asOf" asOf={asOf}
        selects={[{ name: "unit", label: t("displayUnit"), value: unit, options: Object.entries(UNITS).map(([value, label]) => ({ value, label })) }]} />
      <StatTiles tiles={[{ label: t("stockValue"), value: usd(v.total) }, { label: t("itemsInStock"), value: String(v.rows.length) }]} />
      <ReportTable filename={`stock-valuation-${asOf}.csv`} data={v.rows} columns={[
        ...(f.branch === "all" ? [{ key: "branch", header: t("branch") }] : []),
        { key: "item", header: t("item") }, { key: "category", header: t("category") },
        { key: "qty", header: t("onHand"), kind: "qty" }, { key: "unit", header: t("unit") },
        { key: "avgCost", header: t("avgCost"), kind: "unitCost" }, { key: "value", header: t("value"), kind: "money" },
      ]} />
    </>
  );
}
