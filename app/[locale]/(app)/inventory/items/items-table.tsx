"use client";

import { useTranslations } from "next-intl";

import type { ColumnDef } from "@tanstack/react-table";
import { Plus, Tags } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { createCategoryAction, updateCategoryAction } from "@/app/[locale]/(app)/inventory/actions";
import { DataTable } from "@/frontend/components/shared/data-table";
import { Badge } from "@/frontend/components/ui/badge";
import { Button } from "@/frontend/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/frontend/components/ui/dialog";
import { Input } from "@/frontend/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/frontend/components/ui/select";
import { Switch } from "@/frontend/components/ui/switch";
import { dec, sum } from "@/lib/domain/money";
import { breakdown } from "@/lib/domain/units";
import { usd } from "@/lib/format";
import type { ItemListRow } from "@/backend/queries/inventory";

type Category = { id: string; name: string; isActive: boolean };
const ALL = "__all__";

export function ItemsTable({
  items,
  categories,
  lowOnly,
  showInactive,
  canManage,
  canSeeCost,
}: {
  items: ItemListRow[];
  categories: Category[];
  lowOnly: boolean;
  showInactive: boolean;
  canManage: boolean;
  canSeeCost: boolean;
}) {
  const tr = useTranslations("Inventory");
  const common = useTranslations("Common");
  const [category, setCategory] = useState(ALL);
  const [managingCategories, setManagingCategories] = useState(false);
  const data = useMemo(() => (category === ALL ? items : items.filter((i) => i.categoryId === category)), [items, category]);

  const stockText = (i: ItemListRow) => breakdown(i.qtyOnHand, i.baseUnit, i.packaging);
  const columns = useMemo<ColumnDef<ItemListRow, unknown>[]>(() => {
    const cols: ColumnDef<ItemListRow, unknown>[] = [
      {
        accessorKey: "name",
        header: tr("item"),
        cell: ({ row }) => (
          <Link href={`/inventory/items/${row.original.id}`} className="font-medium hover:underline">
            {row.original.name}
            {!row.original.isActive && <Badge variant="outline" className="ml-2">{tr("inactive")}</Badge>}
          </Link>
        ),
      },
      { accessorKey: "sku", header: "SKU", cell: ({ getValue }) => (getValue() as string) ?? "—" },
      { accessorKey: "categoryName", header: tr("category"), cell: ({ getValue }) => (getValue() as string) ?? "—" },
      {
        id: "stock",
        header: tr("onHand"),
        accessorFn: (r) => Number(r.qtyOnHand),
        cell: ({ row }) => (
          <span className={dec(row.original.qtyOnHand).isNegative() ? "text-destructive" : undefined}>{stockText(row.original)}</span>
        ),
      },
      {
        id: "reorder",
        header: tr("reorderAt"),
        accessorFn: (r) => (r.reorderLevel === null ? -1 : dec(r.reorderLevel).toNumber()),
        cell: ({ row }) =>
          row.original.reorderLevel === null ? "—" : (
            <span className="inline-flex items-center gap-2">
              {breakdown(row.original.reorderLevel, row.original.baseUnit, row.original.packaging)}
              {row.original.isLow && <Badge variant="destructive">{tr("low")}</Badge>}
            </span>
          ),
      },
    ];
    if (canSeeCost) {
      cols.push(
        { id: "avg", header: tr("avgUnit"), accessorFn: (r) => Number(r.avgCost), cell: ({ row }) => `${usd(row.original.avgCost, 6)} / ${row.original.baseUnit}`, meta: { className: "text-right" } },
        { id: "value", header: tr("stockValue"), accessorFn: (r) => Number(r.stockValue), cell: ({ row }) => usd(row.original.stockValue), meta: { className: "text-right" } },
      );
    }
    return cols;
  }, [canSeeCost, tr]);

  return (
    <>
      <DataTable
        columns={columns}
        data={data}
        searchPlaceholder={common("searchItems")}
        emptyText={lowOnly ? common("noLowStock") : common("noItems")}
        csv={{
          filename: "stock.csv",
          columns: [
            { header: tr("item"), value: (r) => r.name },
            { header: "SKU", value: (r) => r.sku },
            { header: tr("category"), value: (r) => r.categoryName },
            { header: tr("baseUnit"), value: (r) => r.baseUnit },
            { header: tr("onHandBase"), value: (r) => r.qtyOnHand },
            { header: tr("onHand"), value: stockText },
            { header: tr("reorderBase"), value: (r) => r.reorderLevel },
            ...(canSeeCost
              ? [
                  { header: tr("avgBase"), value: (r: ItemListRow) => r.avgCost },
                  { header: tr("stockValue"), value: (r: ItemListRow) => r.stockValue },
                ]
              : []),
          ],
        }}
        toolbar={
          <>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-44" aria-label={tr("category")}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{tr("allCategories")}</SelectItem>
                {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button asChild variant={lowOnly ? "default" : "outline"}>
              <Link href={lowOnly ? "/inventory/items" : "/inventory/items?filter=low"}>{tr("lowOnly")}</Link>
            </Button>
            <Button asChild variant="ghost">
              <Link href={showInactive ? "/inventory/items" : "/inventory/items?show=all"}>{showInactive ? tr("hideInactive") : tr("showInactive")}</Link>
            </Button>
            {canManage && (
              <>
                <Button variant="outline" onClick={() => setManagingCategories(true)}><Tags /> {tr("categories")}</Button>
                <Button asChild><Link href="/inventory/items/new"><Plus /> {tr("newItem")}</Link></Button>
              </>
            )}
          </>
        }
      />
      {canSeeCost && (
        <p className="mt-2 text-right text-sm text-muted-foreground">
          {tr("totalValue")} {usd(sum(data.map((i) => i.stockValue ?? "0")).toFixed(2))}
        </p>
      )}
      <CategoriesDialog open={managingCategories} onOpenChange={setManagingCategories} categories={categories} />
    </>
  );
}

function CategoriesDialog({ open, onOpenChange, categories }: { open: boolean; onOpenChange: (o: boolean) => void; categories: Category[] }) {
  const tr = useTranslations("Inventory");
  const [name, setName] = useState("");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader><DialogTitle>{tr("itemCategories")}</DialogTitle></DialogHeader>
        <form
          className="flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            const r = await createCategoryAction(name);
            if (r.ok) { toast.success(tr("added")); setName(""); } else toast.error(r.error);
          }}
        >
          <Input aria-label={tr("newCategory")} placeholder={tr("newCategory")} value={name} onChange={(e) => setName(e.target.value)} />
          <Button type="submit" disabled={!name.trim()}>{tr("add")}</Button>
        </form>
        <div className="grid gap-2">
          {categories.map((c) => (
            <label key={c.id} className="flex items-center justify-between text-sm">
              {c.name}
              <Switch
                checked={c.isActive}
                aria-label={tr("categoryActive", { name: c.name })}
                onCheckedChange={async (on) => {
                  const r = await updateCategoryAction(c.id, c.name, on);
                  if (!r.ok) toast.error(r.error);
                }}
              />
            </label>
          ))}
          {categories.length === 0 && <p className="text-sm text-muted-foreground">{tr("noCategories")}</p>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
