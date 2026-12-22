"use client";

import { useTranslations } from "next-intl";
import type { ColumnDef } from "@tanstack/react-table";
import { ImageIcon, Plus } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { DataTable } from "@/frontend/components/shared/data-table";
import { Badge } from "@/frontend/components/ui/badge";
import { Button } from "@/frontend/components/ui/button";
import { usd } from "@/lib/format";
import type { ProductRow } from "@/backend/queries/menu";

type Row = ProductRow & { imageUrl: string | null };

const price = (r: Row) => (r.minPrice === null ? "—" : r.minPrice === r.maxPrice ? usd(r.minPrice) : `${usd(r.minPrice)} – ${usd(r.maxPrice)}`);

export function ProductsTable({ rows, canEdit }: { rows: Row[]; canEdit: boolean }) {
  const t = useTranslations("MenuManagement");
  const stationLabel: Record<string, string> = { bar: t("bar"), kitchen: t("kitchen"), none: "—" };
  const columns: ColumnDef<Row, unknown>[] = [
    {
      accessorKey: "name",
      header: t("product"),
      cell: ({ row: { original: r } }) => (
        <Link className="flex items-center gap-3 font-medium hover:underline" href={`/menu/products/${r.id}`}>
          <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded border bg-muted">
            {/* eslint-disable-next-line @next/next/no-img-element -- served by our own route or the bucket */}
            {r.imageUrl ? <img src={r.imageUrl} alt="" className="size-full object-cover" /> : <ImageIcon className="size-4 text-muted-foreground" />}
          </span>
          {r.name}
        </Link>
      ),
    },
    { id: "category", header: t("category"), accessorFn: (r) => r.categoryName ?? "", cell: ({ row }) => row.original.categoryName ?? "—" },
    { accessorKey: "variantCount", header: t("variants"), meta: { className: "text-right" } },
    { id: "price", header: t("price"), accessorFn: (r) => Number(r.minPrice ?? 0), cell: ({ row }) => price(row.original), meta: { className: "text-right" } },
    { id: "station", header: t("station"), accessorFn: (r) => r.kitchenStation, cell: ({ row }) => stationLabel[row.original.kitchenStation] },
    {
      id: "badges",
      header: "",
      enableSorting: false,
      cell: ({ row: { original: r } }) => (
        <div className="flex flex-wrap gap-1">
          {r.fromItemId && <Badge variant="secondary">{t("fromInventory")}</Badge>}
          {r.noStockDeduction && <Badge variant="secondary">{t("noDeduction")}</Badge>}
          {!r.hasRecipe && <Badge variant="outline" className="border-amber-500 text-amber-700">{t("noRecipe")}</Badge>}
          {!r.isActive && <Badge variant="outline">{t("inactive")}</Badge>}
        </div>
      ),
    },
  ];
  const common = useTranslations("Common");
  return (
    <DataTable
      columns={columns}
      data={rows}
      searchPlaceholder={common("searchProducts")}
      emptyText={common("noProducts")}
      csv={{
        filename: "products.csv",
        columns: [
          { header: t("product"), value: (r) => r.name }, { header: t("category"), value: (r) => r.categoryName }, { header: t("variants"), value: (r) => r.variantCount },
          { header: t("minPrice"), value: (r) => r.minPrice }, { header: t("maxPrice"), value: (r) => r.maxPrice }, { header: t("station"), value: (r) => stationLabel[r.kitchenStation] ?? r.kitchenStation },
          { header: t("deductsStock"), value: (r) => common(r.noStockDeduction ? "no" : "yes") }, { header: t("hasRecipe"), value: (r) => (r.hasRecipe ? common("yes") : common("no")) },
          { header: t("active"), value: (r) => (r.isActive ? common("yes") : common("no")) },
        ],
      }}
      toolbar={canEdit && <Button asChild><Link href="/menu/products/new"><Plus /> {t("newProduct")}</Link></Button>}
    />
  );
}
