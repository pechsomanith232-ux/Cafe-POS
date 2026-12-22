"use client";

import { useTranslations } from "next-intl";
import type { ColumnDef } from "@tanstack/react-table";
import { Plus } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { DataTable } from "@/frontend/components/shared/data-table";
import { Badge } from "@/frontend/components/ui/badge";
import { Button } from "@/frontend/components/ui/button";
import type { ModifierGroupRow } from "@/backend/queries/menu";

export function ModifiersTable({ rows, canEdit, showInactive }: { rows: ModifierGroupRow[]; canEdit: boolean; showInactive: boolean }) {
  const t = useTranslations("MenuManagement");
  const rule = (g: ModifierGroupRow) => (g.isRequired ? t("chooseCount", { count: g.minSelect === g.maxSelect ? g.minSelect : `${g.minSelect}–${g.maxSelect}` }) : t("upTo", { count: g.maxSelect }));
  const columns: ColumnDef<ModifierGroupRow, unknown>[] = [
    {
      accessorKey: "name",
      header: t("group"),
      cell: ({ row: { original: g } }) => (
        <Link className="font-medium hover:underline" href={`/menu/modifiers/${g.id}`}>{g.name} {!g.isActive && <Badge variant="outline">{t("inactive")}</Badge>}</Link>
      ),
    },
    { id: "rule", header: t("rule"), accessorFn: rule, cell: ({ row }) => <span>{rule(row.original)} {row.original.isRequired && <Badge variant="secondary">{t("required")}</Badge>}</span> },
    { accessorKey: "modifierCount", header: t("options"), meta: { className: "text-right" } },
    { accessorKey: "productCount", header: t("usedBy"), meta: { className: "text-right" } },
  ];
  const common = useTranslations("Common");
  return (
    <DataTable
      columns={columns}
      data={rows}
      searchPlaceholder={common("searchModifiers")}
      emptyText={common("noModifiers")}
      csv={{
        filename: "modifier-groups.csv",
        columns: [
          { header: t("group"), value: (r) => r.name }, { header: t("min"), value: (r) => r.minSelect }, { header: t("max"), value: (r) => r.maxSelect },
          { header: t("options"), value: (r) => r.modifierCount }, { header: t("products"), value: (r) => r.productCount }, { header: t("active"), value: (r) => (r.isActive ? common("yes") : common("no")) },
        ],
      }}
      toolbar={
        <>
          <Button asChild variant="ghost"><Link href={showInactive ? "/menu/modifiers" : "/menu/modifiers?show=all"}>{showInactive ? t("hideInactive") : t("showInactive")}</Link></Button>
          {canEdit && <Button asChild><Link href="/menu/modifiers/new"><Plus /> {t("newGroup")}</Link></Button>}
        </>
      }
    />
  );
}
