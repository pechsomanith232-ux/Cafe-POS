"use client";

import { useTranslations } from "next-intl";

import type { ColumnDef } from "@tanstack/react-table";
import { Link } from "@/i18n/navigation";
import { useRouter } from "@/i18n/navigation";
import { useCallback, useMemo } from "react";
import { DataTable } from "@/frontend/components/shared/data-table";
import { Badge } from "@/frontend/components/ui/badge";
import { Input } from "@/frontend/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/frontend/components/ui/select";
import { ADJUSTMENT_REASONS } from "@/lib/validators/inventory";
import { MOVEMENT_TYPES } from "@/lib/domain/wac";
import { fmtDateTime, num, usd } from "@/lib/format";
import type { MovementRow } from "@/backend/queries/inventory";

const ALL = "__all__";
type Filters = { itemId?: string; type?: string; from?: string; to?: string };

function RefLink({ r }: { r: MovementRow }) {
  const tr = useTranslations("Inventory");
  if (r.refType === "stock_adjustment" && r.refId) return <Link className="underline" href={`/inventory/adjustments/${r.refId}`}>{tr("adjustment")}</Link>;
  if (r.refType === "stock_count" && r.refId) return <Link className="underline" href={`/inventory/counts/${r.refId}`}>{tr("count")}</Link>;
  if (r.refType === "order_line") return tr("sale");
  if (r.refType === "refund_line" || r.refType === "refund") return tr("refund");
  if (r.refType === "stock_transfer" && r.refId) return <Link className="underline" href={`/inventory/transfers/${r.refId}`}>{tr("transfer")}</Link>;
  if (r.refType === "opening") return tr("opening");
  if (r.refType === "goods_receipt") return tr("purchase");
  if (r.refType === "supplier_return") return tr("purchase_return");
  return r.refType ?? "";
}

export function MovementsTable({ rows, items, filters, showCost }: { rows: MovementRow[]; items: { id: string; name: string }[]; filters: Filters; showCost: boolean }) {
  const tr = useTranslations("Inventory");
  const reasonLabel = useCallback((row: MovementRow) => {
    const reason = row.reason ?? "";
    if (row.refType === "stock_adjustment") {
      const key = ADJUSTMENT_REASONS.find((k) => reason === k || reason.startsWith(k + ": "));
      if (key) return tr(key) + reason.slice(key.length);
    }
    if (row.refType === "stock_count") return tr("stockCount");
    if (row.refType === "stock_transfer") return tr(row.movementType === "transfer_in" ? "transfer_in" : "transfer_out");
    if (row.refType === "supplier_return") return reason.replace(/^Return to supplier/, tr("purchase_return"));
    return reason;
  }, [tr]);
  const common = useTranslations("Common");
  const router = useRouter();
  const go = (patch: Partial<Filters>) => {
    const next = { ...filters, ...patch };
    const q = new URLSearchParams();
    if (next.itemId) q.set("item", next.itemId);
    if (next.type) q.set("type", next.type);
    if (next.from) q.set("from", next.from);
    if (next.to) q.set("to", next.to);
    router.push(`/inventory/movements?${q}`);
  };

  const columns = useMemo<ColumnDef<MovementRow, unknown>[]>(() => {
    const cols: ColumnDef<MovementRow, unknown>[] = [
      { id: "when", header: tr("when"), accessorFn: (r) => r.createdAt.getTime(), cell: ({ row }) => <span className="whitespace-nowrap">{fmtDateTime(row.original.createdAt)}</span> },
      { accessorKey: "itemName", header: tr("item"), cell: ({ row }) => <Link className="hover:underline" href={`/inventory/items/${row.original.itemId}`}>{row.original.itemName}</Link> },
      { accessorKey: "movementType", header: tr("type"), cell: ({ row }) => <Badge variant="secondary">{tr(row.original.movementType as typeof MOVEMENT_TYPES[number])}</Badge> },
      {
        id: "qty",
        header: tr("change"),
        accessorFn: (r) => Number(r.qtyBase),
        cell: ({ row }) => {
          const r = row.original;
          const positive = Number(r.qtyBase) > 0;
          return (
            <span className={positive ? "text-emerald-600" : "text-destructive"}>
              {positive ? "+" : ""}{num(r.qtyBase)} {r.baseUnit}
              {r.enteredUnitLabel && r.enteredUnitLabel !== r.baseUnit && <span className="block text-xs text-muted-foreground">{tr("entered")} {num(r.enteredQty)} {r.enteredUnitLabel}</span>}
            </span>
          );
        },
        meta: { className: "text-right" },
      },
      { id: "balance", header: tr("balance"), accessorFn: (r) => Number(r.qtyAfter), cell: ({ row }) => `${num(row.original.qtyAfter)} ${row.original.baseUnit}`, meta: { className: "text-right" } },
    ];
    if (showCost) {
      cols.push(
        { id: "unitCost", header: tr("unitCost"), accessorFn: (r) => Number(r.unitCost), cell: ({ row }) => usd(row.original.unitCost, 6), meta: { className: "text-right" } },
        { id: "total", header: tr("value"), accessorFn: (r) => Number(r.totalCost), cell: ({ row }) => usd(row.original.totalCost), meta: { className: "text-right" } },
      );
    }
    cols.push(
      { accessorKey: "userName", header: tr("by"), cell: ({ getValue }) => (getValue() as string) ?? "—" },
      { id: "ref", header: tr("source"), enableSorting: false, cell: ({ row }) => <span className="text-sm"><RefLink r={row.original} /> {row.original.reason && <span className="text-muted-foreground">{reasonLabel(row.original)}</span>}</span> },
    );
    return cols;
  }, [showCost, tr, reasonLabel]);

  return (
    <DataTable
      columns={columns}
      data={rows}
      searchPlaceholder={common("searchPage")}
      pageSize={100}
      emptyText={common("noMovements")}
      csv={{
        filename: "stock-movements.csv",
        columns: [
          { header: tr("when"), value: (r) => r.createdAt.toISOString() },
          { header: tr("item"), value: (r) => r.itemName },
          { header: tr("type"), value: (r) => tr(r.movementType as typeof MOVEMENT_TYPES[number]) },
          { header: tr("qtyBase"), value: (r) => r.qtyBase },
          { header: tr("baseUnit"), value: (r) => r.baseUnit },
          { header: tr("enteredQty"), value: (r) => r.enteredQty },
          { header: tr("enteredUnit"), value: (r) => r.enteredUnitLabel },
          { header: tr("balanceAfter"), value: (r) => r.qtyAfter },
          ...(showCost ? [{ header: tr("unitCost"), value: (r: MovementRow) => r.unitCost }, { header: tr("value"), value: (r: MovementRow) => r.totalCost }] : []),
          { header: tr("by"), value: (r) => r.userName },
          { header: tr("reason"), value: reasonLabel },
        ],
      }}
      toolbar={
        <>
          <Select value={filters.itemId ?? ALL} onValueChange={(v) => go({ itemId: v === ALL ? undefined : v })}>
            <SelectTrigger className="w-48" aria-label={tr("item")}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{tr("allItems")}</SelectItem>
              {items.map((i) => <SelectItem key={i.id} value={i.id}>{i.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filters.type ?? ALL} onValueChange={(v) => go({ type: v === ALL ? undefined : v })}>
            <SelectTrigger className="w-40" aria-label={tr("type")}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{tr("allTypes")}</SelectItem>
              {MOVEMENT_TYPES.map((t) => <SelectItem key={t} value={t}>{tr(t)}</SelectItem>)}
            </SelectContent>
          </Select>
          <Input type="date" className="w-40" aria-label={tr("from")} defaultValue={filters.from} onChange={(e) => go({ from: e.target.value || undefined })} />
          <Input type="date" className="w-40" aria-label={tr("to")} defaultValue={filters.to} onChange={(e) => go({ to: e.target.value || undefined })} />
        </>
      }
    />
  );
}
