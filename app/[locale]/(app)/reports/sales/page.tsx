import { DailySalesChart } from "@/frontend/components/reports/daily-sales-chart";
import { ReportFilters } from "@/frontend/components/reports/report-filters";
import { ReportHeader, fmtRange } from "@/frontend/components/reports/report-header";
import { ReportTable } from "@/frontend/components/reports/report-table";
import { StatTiles } from "@/frontend/components/reports/stat-tiles";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { getContext } from "@/backend/context";
import { usd } from "@/lib/format";
import { salesSummary } from "@/backend/queries/reports/sales";
import { filterProps, readReportFilter } from "@/backend/reports/filters";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/reports/sales">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "ReportDetail" });
  return { title: t("sales") };
}


export default async function SalesSummaryPage({ params, searchParams }: PageProps<"/[locale]/reports/sales">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("ReportDetail");
  const COLS = [
    { key: "orders", header: t("orders"), kind: "int" as const },
    { key: "grossSales", header: t("gross"), kind: "money" as const },
    { key: "discounts", header: t("discounts"), kind: "money" as const },
    { key: "netSales", header: t("netSales"), kind: "money" as const },
    { key: "tax", header: t("tax"), kind: "money" as const },
    { key: "refundsExTax", header: t("refundsExTax"), kind: "money" as const },
    { key: "netAfterRefunds", header: t("netAfterRefunds"), kind: "money" as const },
    { key: "avgTicket", header: t("avgTicket"), kind: "money" as const },
  ];
  const ctx = await getContext();
  const f = readReportFilter(ctx, await searchParams, "reports.sales");
  if (!f.branches.length) return <AccessDenied permission="reports.sales" />;
  const s = await salesSummary(ctx, f);
  const totals = s.totals;
  return (
    <>
      <ReportHeader title={t("sales")} scope={`${f.branch === "all" ? t("allBranches") : f.branchLabel} · ${fmtRange(f.from, f.to)}`}
        description={t("salesHelp")} />
      <ReportFilters {...filterProps(f)} />
      <StatTiles tiles={[
        { label: t("netAfterRefunds"), value: usd(totals.netAfterRefunds) },
        { label: t("netSales"), value: usd(totals.netSales), note: t("grossLessDiscounts") },
        { label: t("refunds"), value: usd(totals.refunds) },
        { label: t("orders"), value: totals.orders.toLocaleString("en-US") },
        { label: t("averageTicket"), value: usd(totals.avgTicket) },
        { label: t("tax"), value: usd(totals.tax) },
      ]} />
      {s.byDay.length > 1 && (
        <div className="mb-6 rounded-lg border bg-card p-4">
          <DailySalesChart title={t("salesChart")} data={s.byDay.map((d) => ({ date: d.date, netSales: d.netAfterRefunds, orders: d.orders }))} />
        </div>
      )}
      <h2 className="mb-2 font-medium">{t("byDay")}</h2>
      <ReportTable filename={`sales-by-day-${f.from}-${f.to}.csv`} data={s.byDay} columns={[{ key: "date", header: t("date") }, ...COLS]} />
      <h2 className="mt-6 mb-2 font-medium">{t("byHour")}</h2>
      <ReportTable filename={`sales-by-hour-${f.from}-${f.to}.csv`} data={s.byHour.map((h) => ({ ...h, hourLabel: `${String(h.hour).padStart(2, "0")}:00` }))}
        columns={[{ key: "hourLabel", header: t("hour") }, ...COLS]} />
    </>
  );
}
