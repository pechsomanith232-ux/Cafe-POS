import { ReportFilters } from "@/frontend/components/reports/report-filters";
import { ReportHeader } from "@/frontend/components/reports/report-header";
import { ReportTable } from "@/frontend/components/reports/report-table";
import { StatTiles } from "@/frontend/components/reports/stat-tiles";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { getContext } from "@/backend/context";
import { usd } from "@/lib/format";
import { apAgingReport } from "@/backend/queries/reports/purchasing";
import { asOfParam, filterProps, readReportFilter, str } from "@/backend/reports/filters";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/reports/ap-aging">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "ReportDetail" });
  return { title: t("apAging") };
}

export default async function ApAgingReportPage({ params, searchParams }: PageProps<"/[locale]/reports/ap-aging">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("ReportDetail");
  const BUCKETS = [["current", t("current")], ["d1_30", "1–30"], ["d31_60", "31–60"], ["d61_90", "61–90"], ["d90_plus", "90+"], ["total", t("total")]] as const;
  const common = await getTranslations("Common");
  const ctx = await getContext();
  const sp = await searchParams;
  const f = readReportFilter(ctx, sp, "reports.ap");
  if (!f.branches.length) return <AccessDenied permission="reports.ap" />;
  const asOf = asOfParam(sp.asOf, f.today);
  const data = await apAgingReport(ctx, { branch: f.branch, asOf });
  const supplier = str(sp.supplier);
  const picked = data.rows.find((r) => r.supplierId === supplier);
  const invoices = data.rows.filter((r) => !picked || r === picked).flatMap((r) => r.invoices.map((i) => ({ ...i, supplierName: r.supplierName, supplierId: r.supplierId })));
  return (
    <>
      <ReportHeader title={t("apAging")} scope={`${f.branch === "all" ? t("allBranches") : f.branchLabel} · ${t("asOfDate", { date: asOf })}`} description={t("apHelp")} />
      <ReportFilters {...filterProps(f)} dates="asOf" asOf={asOf} />
      <StatTiles tiles={BUCKETS.map(([k, label]) => ({ label: label === t("total") ? t("totalOwed") : k === "current" ? label : t("days", { count: label }), value: usd(data.totals[k]) }))} />
      <ReportTable filename={`ap-aging-${asOf}.csv`} emptyText={common("noPayables")} data={data.rows.map((r) => ({ ...r, drill: `?branch=${f.branch}&asOf=${asOf}&supplier=${r.supplierId}` }))} columns={[
        { key: "supplierName", header: t("supplier"), link: { prefix: "", key: "drill" } },
        ...BUCKETS.map(([k, label]) => ({ key: k, header: label, kind: "money" as const })),
      ]} />
      <h2 className="mt-6 mb-2 font-medium">{t("invoices")}{picked ? ` — ${picked.supplierName}` : ""}</h2>
      <ReportTable filename={`ap-invoices-${asOf}.csv`} emptyText={common("noInvoices")} data={invoices} columns={[
        { key: "ref", header: t("receipt"), link: { prefix: "/purchasing/receipts/", key: "receiptId" } },
        { key: "supplierName", header: t("supplier") }, { key: "invoiceNo", header: t("invoice") },
        { key: "receiptDate", header: t("date") }, { key: "dueDate", header: t("due") },
        { key: "total", header: t("total"), kind: "money" }, { key: "amountDue", header: t("stillOwed"), kind: "money" },
      ]} />
    </>
  );
}
