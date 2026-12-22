import { notFound } from "next/navigation";
import { DraftActions, ReceiveForm } from "@/frontend/components/inventory/transfer-actions";
import { NotFoundError } from "@/lib/errors";
import { ReportTable } from "@/frontend/components/reports/report-table";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { Card, CardContent } from "@/frontend/components/ui/card";
import { getContext } from "@/backend/context";
import { fmtDateTime, usd } from "@/lib/format";
import { hasPermission } from "@/backend/permissions";
import { getTransfer } from "@/backend/queries/inventory";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export default async function TransferPage({ params }: PageProps<"/[locale]/inventory/transfers/[id]">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const tr = await getTranslations("Inventory");
  const ctx = await getContext();
  if (!ctx.branchIds.some((b) => hasPermission(ctx, b, "inventory.transfer"))) return <AccessDenied permission="inventory.transfer" />;
  const t = await getTransfer(ctx, (await params).id).catch((e) => { if (e instanceof NotFoundError) notFound(); throw e; });
  const status = { draft: tr("draft"), sent: tr("sent"), received: tr("received"), cancelled: tr("cancelled") }[t.status] ?? t.status;
  const canSend = t.status === "draft" && hasPermission(ctx, t.fromBranchId, "inventory.transfer");
  const canReceive = t.status === "sent" && hasPermission(ctx, t.toBranchId, "inventory.transfer");
  return (
    <>
      <PageHeader title={`${tr("transfer")} ${t.ref}`} description={`${t.fromBranch} → ${t.toBranch} · ${status}`} actions={canSend ? <DraftActions id={t.id} /> : null} />
      <p className="mb-4 text-sm text-muted-foreground">
        {tr("created")} {fmtDateTime(new Date(t.createdAt))}{t.sentAt && ` · ${tr("sentAt", { date: fmtDateTime(new Date(t.sentAt)) })}`}{t.receivedAt && ` · ${tr("receivedAt", { date: fmtDateTime(new Date(t.receivedAt)) })}`}
        {t.note && ` · ${t.note}`}{t.status === "received" && ` · ${tr("value")} ${usd(t.valueSent, 4)}, ${tr("loss")} ${usd(t.lossValue, 4)}`}
      </p>
      {canReceive && <Card className="mb-4 max-w-2xl"><CardContent className="pt-6"><ReceiveForm id={t.id} lines={t.lines} /></CardContent></Card>}
      {t.status === "sent" && !canReceive && <p className="mb-4 text-sm">{tr("inTransit", { branch: t.toBranch })}</p>}
      <ReportTable filename={`${t.ref}.csv`} data={t.lines} columns={[
        { key: "item", header: tr("item") }, { key: "enteredQty", header: tr("entered"), kind: "qty" }, { key: "enteredUnitLabel", header: tr("unit") },
        { key: "qtySent", header: tr("sentBase"), kind: "qty" }, { key: "qtyReceived", header: tr("received"), kind: "qty" }, { key: "unit", header: tr("baseUnit") },
        { key: "unitCost", header: tr("unitCost"), kind: "unitCost" }, // 4 decimals so sent = received + loss adds up on screen.
        { key: "valueSent", header: tr("sentValue"), kind: "unitCost" },
        { key: "valueReceived", header: tr("receivedValue"), kind: "unitCost" }, { key: "lossValue", header: tr("loss"), kind: "unitCost" },
      ]} />
    </>
  );
}
