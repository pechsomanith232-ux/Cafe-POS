"use client";

import { useTranslations } from "next-intl";
import type { ColumnDef } from "@tanstack/react-table";
import { useRouter } from "@/i18n/navigation";
import { DataTable } from "@/frontend/components/shared/data-table";
import { Input } from "@/frontend/components/ui/input";
import { usd } from "@/lib/format";
import type { arAging } from "@/backend/queries/customers";

type Data = Awaited<ReturnType<typeof arAging>>;
type Row = Data["rows"][number];

export function ArAgingTable({ data }: { data: Data }) {
  const t = useTranslations("Customers");
  const common = useTranslations("Common");
  const BUCKETS = [["current", t("current")], ["d1_30", "1–30"], ["d31_60", "31–60"], ["d61_90", "61–90"], ["d90_plus", "90+"], ["total", t("total")]] as const;
  const router = useRouter();
  const columns: ColumnDef<Row, unknown>[] = [
    { accessorKey: "customerName", header: t("customer") },
    ...BUCKETS.map(([k, label]) => ({ id: k, header: label, accessorFn: (r: Row) => Number(r[k]), cell: ({ row }: { row: { original: Row } }) => usd(row.original[k]), meta: { className: "text-right" } })),
  ];
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {t("asOf")} <Input type="date" className="w-44" aria-label={t("asOf")} defaultValue={data.asOf} onChange={(e) => e.target.value && router.push(`/customers/aging?asOf=${e.target.value}`)} />
        <span className="ml-auto">{t("totalOwed")} <b>{usd(data.totals.total)}</b></span>
      </div>
      <DataTable columns={columns} data={data.rows} searchPlaceholder={common("searchCustomers")} emptyText={common("noDebt")}
        csv={{ filename: `ar-aging-${data.asOf}.csv`, columns: [{ header: t("customer"), value: (r) => r.customerName }, ...BUCKETS.map(([k, label]) => ({ header: label, value: (r: Row) => r[k] }))] }} />
    </div>
  );
}
