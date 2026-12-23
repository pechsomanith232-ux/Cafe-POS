import { ReportFilters } from "@/frontend/components/reports/report-filters";
import { ReportHeader, fmtRange } from "@/frontend/components/reports/report-header";
import { ReportTable } from "@/frontend/components/reports/report-table";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { getContext } from "@/backend/context";
import { usageVariance } from "@/backend/queries/reports/inventory";
import { filterProps, readReportFilter } from "@/backend/reports/filters";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/reports/usage">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "ReportDetail" });
  return { title: t("usage") };
}

export default async function UsagePage({ params, searchParams }: PageProps<"/[locale]/reports/usage">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("ReportDetail");
  const ctx = await getContext();
  const f = readReportFilter(ctx, await searchParams, "reports.inventory");
  if (!f.branches.length) return <AccessDenied permission="reports.inventory" />;
  const rows = await usageVariance(ctx, f);
  return (
    <>
      <ReportHeader title={t("usage")} scope={`${f.branch === "all" ? t("allBranches") : f.branchLabel} · ${fmtRange(f.from, f.to)}`} />
      <div className="mb-4 max-w-3xl text-sm text-muted-foreground print:hidden">
        <p>{t("usageHelp")}</p>
        <p className="mt-1">{t("usageFormula")}</p>
      </div>
      <ReportFilters {...filterProps(f)} />
      <ReportTable filename={`usage-variance-${f.from}-${f.to}.csv`} data={rows} columns={[
        { key: "item", header: t("item") }, { key: "unit", header: t("unit") },
        { key: "recorded", header: t("recorded"), kind: "qty" }, { key: "estimated", header: t("estimated"), kind: "qty" },
        { key: "adjustments", header: t("adjustments"), kind: "qty" }, { key: "countVariance", header: t("countVariance"), kind: "qty" },
        { key: "actual", header: t("actual"), kind: "qty" }, { key: "variance", header: t("variance"), kind: "qty" }, { key: "varianceValue", header: t("varianceValue"), kind: "money" },
      ]} />
    </>
  );
}
