import { paymentMethodLabel } from "@/lib/payment-method-label";
import { ReportFilters } from "@/frontend/components/reports/report-filters";
import { ReportHeader, fmtRange } from "@/frontend/components/reports/report-header";
import { ReportTable } from "@/frontend/components/reports/report-table";
import { StatTiles } from "@/frontend/components/reports/stat-tiles";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { getContext } from "@/backend/context";
import { dec, toMoneyString } from "@/lib/domain/money";
import { usd } from "@/lib/format";
import { directPurchases } from "@/backend/queries/reports/purchasing";
import { filterProps, readReportFilter } from "@/backend/reports/filters";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/reports/direct-purchases">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "ReportDetail" });
  return { title: t("directPurchases") };
}

export default async function DirectPurchasesPage({ params, searchParams }: PageProps<"/[locale]/reports/direct-purchases">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("ReportDetail");
  const methodsT = await getTranslations("PaymentMethods");
  const ctx = await getContext();
  const f = readReportFilter(ctx, await searchParams, "reports.ap");
  if (!f.branches.length) return <AccessDenied permission="reports.ap" />;
  const rows = await directPurchases(ctx, f);
  const total = toMoneyString(rows.reduce((a, r) => a.plus(r.total), dec(0)));
  const drawer = toMoneyString(rows.filter((r) => r.paidFromDrawer).reduce((a, r) => a.plus(r.total), dec(0)));
  return (
    <>
      <ReportHeader title={t("directPurchases")} scope={`${f.branch === "all" ? t("allBranches") : f.branchLabel} · ${fmtRange(f.from, f.to)}`} description={t("directHelp")} />
      <ReportFilters {...filterProps(f)} />
      <StatTiles tiles={[{ label: t("total"), value: usd(total) }, { label: t("paidDrawer"), value: usd(drawer) }, { label: t("purchases"), value: String(rows.length) }]} />
      <ReportTable filename={`direct-purchases-${f.from}-${f.to}.csv`} data={rows.map((row) => ({ ...row, method: row.method ? paymentMethodLabel(row.method, methodsT) : null }))} columns={[
        { key: "date", header: t("date") }, { key: "ref", header: t("receipt"), link: { prefix: "/purchasing/receipts/", key: "id" } },
        ...(f.branch === "all" ? [{ key: "branch", header: t("branch") }] : []),
        { key: "supplier", header: t("supplier") }, { key: "total", header: t("total"), kind: "money" },
        { key: "method", header: t("paidBy") }, { key: "currency", header: t("currency") }, { key: "amount", header: t("amountPaid"), kind: "qty" },
        { key: "paidFromDrawer", header: t("fromDrawer"), kind: "bool" },
      ]} />
    </>
  );
}
