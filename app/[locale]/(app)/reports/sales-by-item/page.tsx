import { ReportFilters } from "@/frontend/components/reports/report-filters";
import { ReportHeader, fmtRange } from "@/frontend/components/reports/report-header";
import { ReportTable } from "@/frontend/components/reports/report-table";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { getContext } from "@/backend/context";
import { salesByItem, type SalesDimension } from "@/backend/queries/reports/sales";
import { filterProps, readReportFilter, str } from "@/backend/reports/filters";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/reports/sales-by-item">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "ReportDetail" });
  return { title: t("salesByProduct") };
}

export default async function SalesByItemPage({ params, searchParams }: PageProps<"/[locale]/reports/sales-by-item">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("ReportDetail");
  const DIMS: Record<SalesDimension, string> = { product: t("product"), category: t("category"), variant: t("variant"), modifier: t("modifier") };
  const ctx = await getContext();
  const sp = await searchParams;
  const f = readReportFilter(ctx, sp, "reports.sales");
  if (!f.branches.length) return <AccessDenied permission="reports.sales" />;
  const by = (Object.keys(DIMS) as SalesDimension[]).find((d) => d === str(sp.by)) ?? "product";
  const rows = await salesByItem(ctx, { ...f, by });
  return (
    <>
      <ReportHeader title={t(({ product: "salesByProduct", category: "salesByCategory", variant: "salesByVariant", modifier: "salesByModifier" } as const)[by])} scope={`${f.branch === "all" ? t("allBranches") : f.branchLabel} · ${fmtRange(f.from, f.to)}`}
        description={by === "modifier" ? t("addOnHelp") : t("salesByHelp")} />
      <ReportFilters {...filterProps(f)} selects={[{ name: "by", label: t("groupBy"), value: by, options: Object.entries(DIMS).map(([value, label]) => ({ value, label })) }]} />
      <ReportTable filename={`sales-by-${by}-${f.from}-${f.to}.csv`} data={rows} columns={[
        { key: "label", header: DIMS[by] },
        { key: "qty", header: t("qty"), kind: "int" },
        { key: "netSales", header: by === "modifier" ? t("addOnSales") : t("netSales"), kind: "money" },
        { key: "pct", header: t("share"), kind: "pct" },
      ]} />
    </>
  );
}
