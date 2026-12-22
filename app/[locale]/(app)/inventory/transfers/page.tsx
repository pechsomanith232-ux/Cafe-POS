import { Plus } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ReportTable } from "@/frontend/components/reports/report-table";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { Button } from "@/frontend/components/ui/button";
import { getContext } from "@/backend/context";
import { hasPermission } from "@/backend/permissions";
import { listTransfers } from "@/backend/queries/inventory";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/inventory/transfers">) {
  const tr = await getTranslations({ locale: (await params).locale as Locale, namespace: "Inventory" });
  return { title: tr("transfers") };
}

export default async function TransfersPage({ params }: PageProps<"/[locale]/inventory/transfers">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const tr = await getTranslations("Inventory");
  const common = await getTranslations("Common");
  const ctx = await getContext();
  if (!ctx.branchIds.some((b) => hasPermission(ctx, b, "inventory.transfer"))) return <AccessDenied permission="inventory.transfer" />;
  const rows = await listTransfers(ctx);
  return (
    <>
      <PageHeader title={tr("transfers")} description={tr("transferHelp")}
        actions={hasPermission(ctx, ctx.branchId, "inventory.transfer") ? <Button asChild><Link href="/inventory/transfers/new"><Plus /> {tr("newTransfer")}</Link></Button> : null} />
      <ReportTable filename="transfers.csv" emptyText={common("noTransfers")} data={rows} columns={[
        { key: "ref", header: tr("transfer"), link: { prefix: "/inventory/transfers/", key: "id" } },
        { key: "createdAt", header: tr("created"), kind: "datetime" },
        { key: "fromBranch", header: tr("from") }, { key: "toBranch", header: tr("to") },
        { key: "status", header: tr("status"), labels: { draft: tr("draft"), sent: tr("sent"), received: tr("received"), cancelled: tr("cancelled") } },
        { key: "lines", header: tr("items"), kind: "int" },
        { key: "valueSent", header: tr("sentValue"), kind: "money" }, { key: "lossValue", header: tr("loss"), kind: "money" },
      ]} />
    </>
  );
}
