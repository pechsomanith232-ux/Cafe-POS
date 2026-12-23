import { and, asc, eq } from "drizzle-orm";
import { suppliers } from "@/backend/db/schema";
import { ReportFilters } from "@/frontend/components/reports/report-filters";
import { ReportHeader, fmtRange } from "@/frontend/components/reports/report-header";
import { ReportTable } from "@/frontend/components/reports/report-table";
import { StatTiles } from "@/frontend/components/reports/stat-tiles";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { getContext } from "@/backend/context";
import { usd } from "@/lib/format";
import { supplierStatementReport } from "@/backend/queries/reports/purchasing";
import { filterProps, readReportFilter, str } from "@/backend/reports/filters";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/reports/supplier-statement">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "ReportDetail" });
  return { title: t("supplierStatement") };
}

export default async function SupplierStatementPage({ params, searchParams }: PageProps<"/[locale]/reports/supplier-statement">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("ReportDetail");
  const ctx = await getContext();
  const sp = await searchParams;
  const f = readReportFilter(ctx, sp, "reports.ap", { allowAll: false, defaultDays: 30 });
  if (!f.branches.length) return <AccessDenied permission="reports.ap" />;
  const list = await ctx.db.select({ id: suppliers.id, name: suppliers.name }).from(suppliers).where(and(eq(suppliers.orgId, ctx.orgId))).orderBy(asc(suppliers.name));
  const supplierId = list.find((s) => s.id === str(sp.supplier))?.id;
  const st = supplierId ? await supplierStatementReport(ctx, { supplierId, branchId: f.branch, from: f.from, to: f.to }) : null;
  const supplierLabels = await getTranslations("PurchaseSuppliers");
  function translateDescription(row: NonNullable<typeof st>["rows"][number]) {
    const { kind, description } = row;
    if (kind === "receipt") return description.replace(/^Direct purchase|^Invoice/, (label) => supplierLabels(label === "Invoice" ? "invoice" : "directPurchase"));
    if (kind === "return") return supplierLabels("returnReason", { reason: description.replace(/^Return: /, "") });
    if (kind === "refund") return supplierLabels("refundReceived");
    if (kind === "return_credit") return description.replace(/^Return credit$/, supplierLabels("returnCredit"));
    return description.replace(/^Payment$/, supplierLabels("payment"));
  }
  return (
    <>
      <ReportHeader title={st ? t("statementFor", { name: st.supplier.name }) : t("supplierStatement")} scope={`${f.branch === "all" ? t("allBranches") : f.branchLabel} · ${fmtRange(f.from, f.to)}`} description={t("supplierHelp")} />
      <ReportFilters {...filterProps(f)} selects={[{ name: "supplier", label: t("chooseSupplier"), value: supplierId ?? "", width: "w-56", options: list.map((s) => ({ value: s.id, label: s.name })) }]} />
      {!st ? <p className="text-sm text-muted-foreground">{t("chooseSupplierHelp")}</p> : (
        <>
          <StatTiles tiles={[{ label: t("openingBalance"), value: usd(st.opening) }, { label: t("closingBalance"), value: usd(st.closing) }]} />
          <ReportTable filename={`supplier-statement-${f.from}-${f.to}.csv`} data={st.rows.map((row) => ({ ...row, description: translateDescription(row) }))} columns={[
            { key: "date", header: t("date") }, { key: "ref", header: t("ref") }, { key: "description", header: t("description") },
            { key: "debit", header: t("debit"), kind: "money" }, { key: "credit", header: t("credit"), kind: "money" }, { key: "balance", header: t("balance"), kind: "money" },
          ]} />
        </>
      )}
    </>
  );
}
