"use client";

import { useTranslations } from "next-intl";
import type { ColumnDef } from "@tanstack/react-table";
import { Pencil, Plus } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useState } from "react";
import { DataTable } from "@/frontend/components/shared/data-table";
import { Badge } from "@/frontend/components/ui/badge";
import { Button } from "@/frontend/components/ui/button";
import { usd } from "@/lib/format";
import type { CustomerRow } from "@/backend/queries/customers";
import { CustomerDialog } from "./customer-dialog";

export function CustomersTable({ rows, canManage }: { rows: CustomerRow[]; canManage: boolean }) {
  const t = useTranslations("Customers");
  const common = useTranslations("Common");
  const [editing, setEditing] = useState<CustomerRow | null | "new">(null);
  const columns: ColumnDef<CustomerRow, unknown>[] = [
    { accessorKey: "name", header: t("customer"), cell: ({ row: { original: c } }) => <Link className="font-medium hover:underline" href={`/customers/${c.id}`}>{c.name} {!c.isActive && <Badge variant="outline">{t("inactive")}</Badge>}</Link> },
    { accessorKey: "phone", header: t("phone"), cell: ({ row }) => row.original.phone ?? "—" },
    { id: "limit", header: t("creditLimit"), accessorFn: (r) => Number(r.creditLimit ?? -1), cell: ({ row }) => (row.original.creditLimit === null ? <span className="text-muted-foreground">{t("noAccount")}</span> : usd(row.original.creditLimit)), meta: { className: "text-right" } },
    { id: "balance", header: t("owes"), accessorFn: (r) => Number(r.balance), cell: ({ row }) => <span className={Number(row.original.balance) > 0 ? "font-medium" : ""}>{usd(row.original.balance)}</span>, meta: { className: "text-right" } },
    { id: "credit", header: t("credit"), accessorFn: (r) => Number(r.credit), cell: ({ row }) => (Number(row.original.credit) > 0 ? usd(row.original.credit) : "—"), meta: { className: "text-right" } },
    { id: "edit", header: "", enableSorting: false, cell: ({ row }) => canManage && <Button variant="ghost" size="icon" aria-label={t("edit", { name: row.original.name })} onClick={() => setEditing(row.original)}><Pencil /></Button> },
  ];
  return (
    <>
      <DataTable columns={columns} data={rows} searchPlaceholder={common("searchCustomers")} emptyText={common("noCustomers")}
        csv={{ filename: "customers.csv", columns: [{ header: t("customer"), value: (r) => r.name }, { header: t("phone"), value: (r) => r.phone }, { header: t("creditLimit"), value: (r) => r.creditLimit }, { header: t("owes"), value: (r) => r.balance }, { header: t("credit"), value: (r) => r.credit }] }}
        toolbar={<>
          <Button asChild variant="outline"><Link href="/customers/aging">{t("aging")}</Link></Button>
          {canManage && <Button onClick={() => setEditing("new")}><Plus /> {common("newCustomer")}</Button>}
        </>} />
      {editing && <CustomerDialog customer={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}
