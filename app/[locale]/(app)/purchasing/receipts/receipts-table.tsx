"use client";

import { useTranslations } from "next-intl";
import type { ColumnDef } from "@tanstack/react-table";
import { Link } from "@/i18n/navigation";
import { DataTable } from "@/frontend/components/shared/data-table";
import { Badge } from "@/frontend/components/ui/badge";
import { Button } from "@/frontend/components/ui/button";
import { usd } from "@/lib/format";
import type { ReceiptRow } from "@/backend/queries/purchasing";

const label = (n: number) => `GR-${String(n).padStart(6, "0")}`;


export function ReceiptsTable({ rows, type }: { rows: ReceiptRow[]; type?: string }) {
  const t = useTranslations("PurchaseReceipts");
  const PAY: Record<string, string> = { unpaid: t("unpaid"), partial: t("partial"), paid: t("paid") };
  const columns: ColumnDef<ReceiptRow, unknown>[] = [
    { id: "no", header: t("receipt"), accessorFn: (r) => r.number, cell: ({ row }) => <Link className="font-medium hover:underline" href={`/purchasing/receipts/${row.original.id}`}>{label(row.original.number)}</Link> },
    { accessorKey: "receiptDate", header: t("date") },
    { accessorKey: "purchaseType", header: t("type"), cell: ({ getValue }) => <Badge variant="outline">{getValue() === "direct" ? t("direct") : t("credit")}</Badge> },
    { accessorKey: "supplierName", header: t("supplier"), cell: ({ getValue }) => (getValue() as string) ?? "—" },
    { accessorKey: "supplierInvoiceNo", header: t("invoice"), cell: ({ getValue }) => (getValue() as string) ?? "—" },
    { id: "total", header: t("total"), accessorFn: (r) => Number(r.total), cell: ({ row }) => usd(row.original.total), meta: { className: "text-right" } },
    {
      id: "status", header: t("status"), accessorFn: (r) => r.status + r.paymentStatus,
      cell: ({ row }) => row.original.status === "draft"
        ? <Badge variant="outline">{t("draft")}</Badge>
        : <Badge variant={row.original.paymentStatus === "paid" ? "secondary" : "default"}>{PAY[row.original.paymentStatus]}{row.original.paymentStatus !== "paid" ? ` · ${t("dueSum", { amount: usd(row.original.amountDue) })}` : ""}</Badge>,
    },
    { accessorKey: "dueDate", header: t("due"), cell: ({ getValue }) => (getValue() as string) ?? "—" },
  ];
  const common = useTranslations("Common");
  return (
    <DataTable
      columns={columns}
      data={rows}
      searchPlaceholder={common("searchReceipts")}
      emptyText={common("noReceipts")}
      csv={{
        filename: "goods-receipts.csv",
        columns: [
          { header: t("receipt"), value: (r) => label(r.number) }, { header: t("date"), value: (r) => r.receiptDate }, { header: t("type"), value: (r) => t(r.purchaseType === "direct" ? "direct" : "credit") },
          { header: t("supplier"), value: (r) => r.supplierName }, { header: t("invoice"), value: (r) => r.supplierInvoiceNo }, { header: t("status"), value: (r) => t(r.status === "posted" ? "posted" : "draft") },
          { header: t("total"), value: (r) => r.total }, { header: t("amountDue"), value: (r) => r.amountDue }, { header: t("payment"), value: (r) => PAY[r.paymentStatus] }, { header: t("dueDate"), value: (r) => r.dueDate },
        ],
      }}
      toolbar={
        <div className="flex gap-1">
          {[[t("all"), undefined], [t("credit"), "credit"], [t("direct"), "direct"]].map(([l, t]) => (
            <Button key={l} asChild size="sm" variant={type === t ? "default" : "outline"}><Link href={t ? `/purchasing/receipts?type=${t}` : "/purchasing/receipts"}>{l}</Link></Button>
          ))}
        </div>
      }
    />
  );
}
