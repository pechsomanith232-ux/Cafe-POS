import { ReportFilters } from "@/frontend/components/reports/report-filters";
import { ReportHeader, fmtRange } from "@/frontend/components/reports/report-header";
import { ReportTable } from "@/frontend/components/reports/report-table";
import { StatTiles } from "@/frontend/components/reports/stat-tiles";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { getContext } from "@/backend/context";
import { usd } from "@/lib/format";
import { hasPermission } from "@/backend/permissions";
import { listCustomers } from "@/backend/queries/customers";
import { customerStatement } from "@/backend/queries/reports/ar";
import { filterProps, readReportFilter, str } from "@/backend/reports/filters";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/reports/customer-statement">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "ReportDetail" });
  return { title: t("customerStatement") };
}

export default async function CustomerStatementPage({ params, searchParams }: PageProps<"/[locale]/reports/customer-statement">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("ReportDetail");
  const ctx = await getContext();
  if (!hasPermission(ctx, ctx.branchId, "reports.ar")) return <AccessDenied permission="reports.ar" />;
  const sp = await searchParams;
  const f = readReportFilter(ctx, sp, "reports.ar", { allowAll: false, defaultDays: 30 });
  const list = await listCustomers(ctx, { includeInactive: true });
  const customerId = list.find((c) => c.id === str(sp.customer))?.id;
  const st = customerId ? await customerStatement(ctx, { customerId, from: f.from, to: f.to }) : null;
  return (
    <>
      <ReportHeader title={st ? t("statementFor", { name: st.customer.name }) : t("customerStatement")} scope={`${t("allBranches")} · ${fmtRange(f.from, f.to)}`} description={t("customerHelp")} />
      <ReportFilters {...filterProps(f)} branches={[]} canAll={false} selects={[{ name: "customer", label: t("chooseCustomer"), value: customerId ?? "", width: "w-56", options: list.map((c) => ({ value: c.id, label: c.name })) }]} />
      {!st ? <p className="text-sm text-muted-foreground">{t("chooseCustomerHelp")}</p> : (
        <>
          <StatTiles tiles={[{ label: t("openingBalance"), value: usd(st.opening) }, { label: t("closingBalance"), value: usd(st.closing) }]} />
          <ReportTable filename={`customer-statement-${f.from}-${f.to}.csv`} data={st.rows} columns={[
            { key: "date", header: t("date") }, { key: "kind", header: t("type"), labels: { charge: t("charge"), refund: t("refund"), payment: t("payment") } }, { key: "ref", header: t("ref") },
            { key: "debit", header: t("debit"), kind: "money" }, { key: "credit", header: t("credit"), kind: "money" }, { key: "balance", header: t("balance"), kind: "money" },
          ]} />
        </>
      )}
    </>
  );
}
