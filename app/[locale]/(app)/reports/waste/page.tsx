import { ADJUSTMENT_REASONS } from "@/lib/validators/inventory";
import { ReportFilters } from "@/frontend/components/reports/report-filters";
import { ReportHeader, fmtRange } from "@/frontend/components/reports/report-header";
import { ReportTable } from "@/frontend/components/reports/report-table";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { getContext } from "@/backend/context";
import { wasteReport } from "@/backend/queries/reports/inventory";
import { filterProps, readReportFilter } from "@/backend/reports/filters";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/reports/waste">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "ReportDetail" });
  return { title: t("waste") };
}

export default async function WastePage({ params, searchParams }: PageProps<"/[locale]/reports/waste">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("ReportDetail");
  const inventory = await getTranslations("Inventory");
  const reasonLabels = Object.fromEntries(ADJUSTMENT_REASONS.map((reason) => [reason, inventory(reason)]));
  const ctx = await getContext();
  const f = readReportFilter(ctx, await searchParams, "reports.inventory");
  if (!f.branches.length) return <AccessDenied permission="reports.inventory" />;
  const w = await wasteReport(ctx, f);
  return (
    <>
      <ReportHeader title={t("waste")} scope={`${f.branch === "all" ? t("allBranches") : f.branchLabel} · ${fmtRange(f.from, f.to)}`} description={t("wasteHelp")} />
      <ReportFilters {...filterProps(f)} />
      <h2 className="mb-2 font-medium">{t("byReason")}</h2>
      <ReportTable filename={`waste-by-reason-${f.from}-${f.to}.csv`} data={w.byReason} columns={[
        { key: "reason", header: t("reason"), labels: reasonLabels }, { key: "lines", header: t("lines"), kind: "int" }, { key: "value", header: t("lostValue"), kind: "money" },
      ]} />
      <h2 className="mt-6 mb-2 font-medium">{t("lines")}</h2>
      <ReportTable filename={`waste-lines-${f.from}-${f.to}.csv`} data={w.rows} columns={[
        { key: "date", header: t("date"), link: { prefix: "/inventory/adjustments/", key: "adjustmentId" } },
        ...(f.branch === "all" ? [{ key: "branch", header: t("branch") }] : []),
        { key: "reason", header: t("reason"), labels: reasonLabels }, { key: "item", header: t("item") },
        { key: "qty", header: t("qty"), kind: "qty" }, { key: "unit", header: t("unit") }, { key: "value", header: t("value"), kind: "money" }, { key: "note", header: t("note") },
      ]} />
    </>
  );
}
