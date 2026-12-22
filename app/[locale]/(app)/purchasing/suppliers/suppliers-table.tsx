"use client";

import { useTranslations } from "next-intl";
import type { ColumnDef } from "@tanstack/react-table";
import { Plus } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useState } from "react";
import { SupplierDialog } from "@/frontend/components/purchasing/supplier-dialog";
import { DataTable } from "@/frontend/components/shared/data-table";
import { Badge } from "@/frontend/components/ui/badge";
import { Button } from "@/frontend/components/ui/button";
import { usd } from "@/lib/format";
import type { SupplierRow } from "@/backend/queries/purchasing";


export function SuppliersTable({ suppliers, canEdit, showInactive }: { suppliers: SupplierRow[]; canEdit: boolean; showInactive: boolean }) {
  const t = useTranslations("PurchaseSuppliers");
  const common = useTranslations("Common");
  const columns: ColumnDef<SupplierRow, unknown>[] = [
    {
      accessorKey: "name",
      header: t("supplier"),
      cell: ({ row }) => (
        <Link className="font-medium hover:underline" href={`/purchasing/suppliers/${row.original.id}`}>
          {row.original.name} {!row.original.isActive && <Badge variant="outline">{t("inactive")}</Badge>}
        </Link>
      ),
    },
    { accessorKey: "contactName", header: t("contact"), cell: ({ getValue }) => (getValue() as string) ?? "—" },
    { accessorKey: "phone", header: t("phone"), cell: ({ getValue }) => (getValue() as string) ?? "—" },
    { accessorKey: "paymentTermsDays", header: t("terms"), cell: ({ getValue }) => t("days", { count: Number(getValue()) }) },
    { id: "owed", header: t("owed"), accessorFn: (r) => Number(r.owed), cell: ({ row }) => usd(row.original.owed), meta: { className: "text-right" } },
    { id: "credit", header: t("credit"), accessorFn: (r) => Number(r.credit), cell: ({ row }) => (Number(row.original.credit) > 0 ? usd(row.original.credit) : "—"), meta: { className: "text-right" } },
  ];
  const [adding, setAdding] = useState(false);
  return (
    <>
      <DataTable
        columns={columns}
        data={suppliers}
        searchPlaceholder={common("searchSuppliers")}
        emptyText={common("noSuppliers")}
        csv={{
          filename: "suppliers.csv",
          columns: [
            { header: t("name"), value: (r) => r.name }, { header: t("contact"), value: (r) => r.contactName }, { header: t("phone"), value: (r) => r.phone },
            { header: t("email"), value: (r) => r.email }, { header: t("termsDays"), value: (r) => r.paymentTermsDays }, { header: t("owed"), value: (r) => r.owed }, { header: t("credit"), value: (r) => r.credit },
          ],
        }}
        toolbar={
          <>
            <Button asChild variant="ghost"><Link href={showInactive ? "/purchasing/suppliers" : "/purchasing/suppliers?show=all"}>{showInactive ? t("hide") : t("showInactive")}</Link></Button>
            {canEdit && <Button onClick={() => setAdding(true)}><Plus /> {common("newSupplier")}</Button>}
          </>
        }
      />
      {adding && <SupplierDialog supplier={null} onClose={() => setAdding(false)} />}
    </>
  );
}
