import { ReportFilters } from "@/frontend/components/reports/report-filters";
import { ReportHeader } from "@/frontend/components/reports/report-header";
import { ReportTable } from "@/frontend/components/reports/report-table";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { getContext } from "@/backend/context";
import { reorderReport } from "@/backend/queries/reports/inventory";
import { filterProps, readReportFilter } from "@/backend/reports/filters";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/reports/reorder">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "ReportDetail" });
  return { title: t("reorder") };
}

export default async function ReorderPage({ params, searchParams }: PageProps<"/[locale]/reports/reorder">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("ReportDetail");
  const common = await getTranslations("Common");
  const ctx = await getContext();
  const f = readReportFilter(ctx, await searchParams, "reports.inventory");
  if (!f.branches.length) return <AccessDenied permission="reports.inventory" />;
  const rows = await reorderReport(ctx, { branch: f.branch });
  return (
    <>
      <ReportHeader title={t("reorder")} scope={`${f.branch === "all" ? t("allBranches") : f.branchLabel} · ${t("now")}`}
        description={t("reorderHelp")} />
      <ReportFilters {...filterProps(f)} dates="none" />
      <ReportTable filename="reorder.csv" data={rows} emptyText={common("noLowStock")} columns={[
        ...(f.branch === "all" ? [{ key: "branch", header: t("branch") }] : []),
        { key: "item", header: t("item") }, { key: "unit", header: t("unit") },
        { key: "onHand", header: t("onHand"), kind: "qty" }, { key: "reorderLevel", header: t("reorderLevel"), kind: "qty" },
        { key: "suggested", header: t("suggestedOrder"), kind: "qty" }, { key: "suggestedValue", header: t("estimatedCost"), kind: "money" },
        { key: "lastSupplier", header: t("lastSupplier") },
      ]} />
    </>
  );
}
