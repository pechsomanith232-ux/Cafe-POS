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
import { setRequestLocale } from "next-intl/server";

export const metadata = { title: "Customer statement · Café POS" };

export default async function CustomerStatementPage({ params, searchParams }: PageProps<"/[locale]/reports/customer-statement">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const ctx = await getContext();
  if (!hasPermission(ctx, ctx.branchId, "reports.ar")) return <AccessDenied permission="reports.ar" />;
  const sp = await searchParams;
  const f = readReportFilter(ctx, sp, "reports.ar", { allowAll: false, defaultDays: 30 });
  const list = await listCustomers(ctx, { includeInactive: true });
  const customerId = list.find((c) => c.id === str(sp.customer))?.id;
  const st = customerId ? await customerStatement(ctx, { customerId, from: f.from, to: f.to }) : null;
  return (
    <>
      <ReportHeader title={st ? `Statement — ${st.customer.name}` : "Customer statement"} scope={`All branches · ${fmtRange(f.from, f.to)}`} description="Charges to account (debit), refunds to account and payments (credit), with a running balance." />
      <ReportFilters {...filterProps(f)} branches={[]} canAll={false} selects={[{ name: "customer", label: "Choose a customer", value: customerId ?? "", width: "w-56", options: list.map((c) => ({ value: c.id, label: c.name })) }]} />
      {!st ? <p className="text-sm text-muted-foreground">Choose a customer.</p> : (
        <>
          <StatTiles tiles={[{ label: "Opening balance", value: usd(st.opening) }, { label: "Closing balance", value: usd(st.closing) }]} />
          <ReportTable filename={`customer-statement-${f.from}-${f.to}.csv`} data={st.rows} columns={[
            { key: "date", header: "Date" }, { key: "kind", header: "Type", labels: { charge: "Charge", refund: "Refund", payment: "Payment" } }, { key: "ref", header: "Ref" },
            { key: "debit", header: "Debit", kind: "money" }, { key: "credit", header: "Credit", kind: "money" }, { key: "balance", header: "Balance", kind: "money" },
          ]} />
        </>
      )}
    </>
  );
}
