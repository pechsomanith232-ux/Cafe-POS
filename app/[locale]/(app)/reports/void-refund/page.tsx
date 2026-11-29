import { ReportFilters } from "@/frontend/components/reports/report-filters";
import { ReportHeader, fmtRange } from "@/frontend/components/reports/report-header";
import { ReportTable } from "@/frontend/components/reports/report-table";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { getContext } from "@/backend/context";
import { voidRefundLog } from "@/backend/queries/reports/logs";
import { filterProps, readReportFilter } from "@/backend/reports/filters";
import type { Locale } from "next-intl";
import { setRequestLocale } from "next-intl/server";

export const metadata = { title: "Void & refund log · Café POS" };

export default async function VoidRefundPage({ params, searchParams }: PageProps<"/[locale]/reports/void-refund">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const ctx = await getContext();
  const f = readReportFilter(ctx, await searchParams, "reports.sales");
  if (!f.branches.length) return <AccessDenied permission="reports.sales" />;
  const rows = await voidRefundLog(ctx, f);
  return (
    <>
      <ReportHeader title="Void & refund log" scope={`${f.branchLabel} · ${fmtRange(f.from, f.to)}`} description="Every void and refund with who did it, who approved it and why." />
      <ReportFilters {...filterProps(f)} />
      <ReportTable filename={`voids-refunds-${f.from}-${f.to}.csv`} data={rows} columns={[
        { key: "at", header: "When", kind: "datetime" },
        { key: "kind", header: "Type", labels: { void: "Void", refund: "Refund" } },
        { key: "orderNo", header: "Order", link: { prefix: "/receipt/", key: "orderId" } },
        { key: "branch", header: "Branch" },
        { key: "amount", header: "Amount", kind: "money" },
        { key: "reason", header: "Reason" },
        { key: "byName", header: "By" },
        { key: "approvedByName", header: "Approved by" },
      ]} />
    </>
  );
}
