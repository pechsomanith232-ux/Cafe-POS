import { ReportFilters } from "@/frontend/components/reports/report-filters";
import { ReportHeader, fmtRange } from "@/frontend/components/reports/report-header";
import { ReportTable } from "@/frontend/components/reports/report-table";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { getContext } from "@/backend/context";
import { voidRefundLog } from "@/backend/queries/reports/logs";
import { filterProps, readReportFilter } from "@/backend/reports/filters";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/reports/void-refund">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "ReportDetail" });
  return { title: t("voidRefund") };
}

export default async function VoidRefundPage({ params, searchParams }: PageProps<"/[locale]/reports/void-refund">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("ReportDetail");
  const ctx = await getContext();
  const f = readReportFilter(ctx, await searchParams, "reports.sales");
  if (!f.branches.length) return <AccessDenied permission="reports.sales" />;
  const rows = await voidRefundLog(ctx, f);
  return (
    <>
      <ReportHeader title={t("voidRefund")} scope={`${f.branch === "all" ? t("allBranches") : f.branchLabel} · ${fmtRange(f.from, f.to)}`} description={t("voidHelp")} />
      <ReportFilters {...filterProps(f)} />
      <ReportTable filename={`voids-refunds-${f.from}-${f.to}.csv`} data={rows} columns={[
        { key: "at", header: t("when"), kind: "datetime" },
        { key: "kind", header: t("type"), labels: { void: t("void"), refund: t("refund") } },
        { key: "orderNo", header: t("order"), link: { prefix: "/receipt/", key: "orderId" } },
        { key: "branch", header: t("branch") },
        { key: "amount", header: t("amount"), kind: "money" },
        { key: "reason", header: t("reason") },
        { key: "byName", header: t("by") },
        { key: "approvedByName", header: t("approvedBy") },
      ]} />
    </>
  );
}
