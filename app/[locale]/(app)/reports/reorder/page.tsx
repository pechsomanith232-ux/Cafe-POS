import { ReportFilters } from "@/frontend/components/reports/report-filters";
import { ReportHeader } from "@/frontend/components/reports/report-header";
import { ReportTable } from "@/frontend/components/reports/report-table";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { getContext } from "@/backend/context";
import { reorderReport } from "@/backend/queries/reports/inventory";
import { filterProps, readReportFilter } from "@/backend/reports/filters";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export const metadata = { title: "Low stock & reorder · Café POS" };

export default async function ReorderPage({ params, searchParams }: PageProps<"/[locale]/reports/reorder">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const common = await getTranslations("Common");
  const ctx = await getContext();
  const f = readReportFilter(ctx, await searchParams, "reports.inventory");
  if (!f.branches.length) return <AccessDenied permission="reports.inventory" />;
  const rows = await reorderReport(ctx, { branch: f.branch });
  return (
    <>
      <ReportHeader title="Low stock & suggested reorder" scope={`${f.branchLabel} · now`}
        description="Items at or below their reorder level. The suggestion brings stock up to twice the reorder level, valued at the last purchase cost." />
      <ReportFilters {...filterProps(f)} dates="none" />
      <ReportTable filename="reorder.csv" data={rows} emptyText={common("noLowStock")} columns={[
        ...(f.branch === "all" ? [{ key: "branch", header: "Branch" }] : []),
        { key: "item", header: "Item" }, { key: "unit", header: "Unit" },
        { key: "onHand", header: "On hand", kind: "qty" }, { key: "reorderLevel", header: "Reorder level", kind: "qty" },
        { key: "suggested", header: "Suggested order", kind: "qty" }, { key: "suggestedValue", header: "Est. cost", kind: "money" },
        { key: "lastSupplier", header: "Last supplier" },
      ]} />
    </>
  );
}
