import { paymentMethodLabel } from "@/lib/payment-method-label";
import { ReportFilters } from "@/frontend/components/reports/report-filters";
import { ReportHeader, fmtRange } from "@/frontend/components/reports/report-header";
import { ReportTable } from "@/frontend/components/reports/report-table";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { getContext } from "@/backend/context";
import { salesByPayment } from "@/backend/queries/reports/sales";
import { filterProps, readReportFilter } from "@/backend/reports/filters";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/reports/payments">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "ReportDetail" });
  return { title: t("paymentsCurrency") };
}

export default async function PaymentsReportPage({ params, searchParams }: PageProps<"/[locale]/reports/payments">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("ReportDetail");
  const methodsT = await getTranslations("PaymentMethods");
  const common = await getTranslations("Common");
  const ctx = await getContext();
  const f = readReportFilter(ctx, await searchParams, "reports.sales");
  if (!f.branches.length) return <AccessDenied permission="reports.sales" />;
  const p = await salesByPayment(ctx, f);
  return (
    <>
      <ReportHeader title={t("paymentsCurrency")} scope={`${f.branch === "all" ? t("allBranches") : f.branchLabel} · ${fmtRange(f.from, f.to)}`}
        description={t("paymentsHelp")} />
      <ReportFilters {...filterProps(f)} />
      <h2 className="mb-2 font-medium">{t("cashCurrency")}</h2>
      <p className="mb-2 text-sm text-muted-foreground">{t("cashHelp")}</p>
      <ReportTable filename={`cash-by-currency-${f.from}-${f.to}.csv`} data={p.cash} emptyText={common("noCash")} columns={[
        { key: "currency", header: t("currency") },
        { key: "received", header: t("received"), kind: "qty" },
        { key: "change", header: t("changeGiven"), kind: "qty" },
        { key: "refunded", header: t("refunded"), kind: "qty" },
        { key: "net", header: t("netCash"), kind: "qty" },
      ]} />
      <h2 className="mt-6 mb-2 font-medium">{t("byMethod")}</h2>
      <ReportTable filename={`payments-by-method-${f.from}-${f.to}.csv`} data={p.methods.map((row) => ({ ...row, method: paymentMethodLabel(row.method, methodsT) }))} columns={[
        { key: "method", header: t("method") },
        { key: "currency", header: t("currency") },
        { key: "count", header: t("payments"), kind: "int" },
        { key: "received", header: t("received"), kind: "qty" },
        { key: "receivedBase", header: t("receivedUsd"), kind: "money" },
        { key: "refunded", header: t("refunded"), kind: "qty" },
        { key: "refundedBase", header: t("refundedUsd"), kind: "money" },
      ]} />
    </>
  );
}
