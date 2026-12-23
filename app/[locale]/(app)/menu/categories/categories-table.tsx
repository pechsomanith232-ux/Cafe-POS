"use client";

import { useTranslations } from "next-intl";
import type { ColumnDef } from "@tanstack/react-table";
import { Pencil, Plus } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { createMenuCategoryAction, updateMenuCategoryAction } from "@/app/[locale]/(app)/menu/actions";
import { DataTable } from "@/frontend/components/shared/data-table";
import { Field } from "@/frontend/components/shared/field";
import { Badge } from "@/frontend/components/ui/badge";
import { Button } from "@/frontend/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/frontend/components/ui/dialog";
import { Input } from "@/frontend/components/ui/input";
import { Label } from "@/frontend/components/ui/label";
import { Switch } from "@/frontend/components/ui/switch";
import type { MenuCategoryRow } from "@/backend/queries/menu";

function CategoryDialog({ category, onClose }: { category: MenuCategoryRow | null; onClose: () => void }) {
  const common = useTranslations("Common");
  const t = useTranslations("MenuManagement");
  const router = useRouter();
  const [pending, start] = useTransition();
  const [name, setName] = useState(category?.name ?? "");
  const [color, setColor] = useState(category?.color ?? "#7c3aed");
  const [sortOrder, setSortOrder] = useState(String(category?.sortOrder ?? 0));
  const [isActive, setIsActive] = useState(category?.isActive ?? true);
  const save = () =>
    start(async () => {
      const input = { name, color, sortOrder: Number(sortOrder) || 0 };
      const r = category ? await updateMenuCategoryAction(category.id, { ...input, isActive }) : await createMenuCategoryAction(input);
      if (!r.ok) return void toast.error(r.error);
      toast.success(t("categorySaved"));
      onClose();
      router.refresh();
    });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>{category ? t("edit", { name: category.name }) : t("newMenuCategory")}</DialogTitle></DialogHeader>
        <div className="grid gap-3">
          <Field label={t("name")}><Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("coffeeExample")} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("colour")}><Input type="color" aria-label={t("colour")} value={color} onChange={(e) => setColor(e.target.value)} className="h-9 p-1" /></Field>
            <Field label={t("sortOrder")}><Input inputMode="numeric" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} /></Field>
          </div>
          {category && <div className="flex items-center gap-3"><Switch id="c-active" checked={isActive} onCheckedChange={setIsActive} /><Label htmlFor="c-active">{t("active")}</Label></div>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{common("cancel")}</Button>
          <Button onClick={save} disabled={pending}>{pending ? t("saving") : common("save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function CategoriesTable({ rows, canEdit }: { rows: MenuCategoryRow[]; canEdit: boolean }) {
  const t = useTranslations("MenuManagement");
  const common = useTranslations("Common");
  const [editing, setEditing] = useState<MenuCategoryRow | null | "new">(null);
  const columns: ColumnDef<MenuCategoryRow, unknown>[] = [
    {
      accessorKey: "name",
      header: t("category"),
      cell: ({ row: { original: c } }) => (
        <span className="flex items-center gap-2 font-medium">
          <span className="size-3 rounded-full border" style={{ background: c.color ?? "transparent" }} />{c.name}
          {!c.isActive && <Badge variant="outline">{t("inactive")}</Badge>}
        </span>
      ),
    },
    { accessorKey: "sortOrder", header: t("sort"), meta: { className: "text-right" } },
    { accessorKey: "productCount", header: t("products"), meta: { className: "text-right" } },
    {
      id: "edit", header: "", enableSorting: false,
      cell: ({ row }) => canEdit && <Button variant="ghost" size="icon" aria-label={t("edit", { name: row.original.name })} onClick={() => setEditing(row.original)}><Pencil /></Button>,
    },
  ];
  return (
    <>
      <DataTable
        columns={columns}
        data={rows}
        searchPlaceholder={common("searchCategories")}
        emptyText={common("noCategories")}
        csv={{ filename: "menu-categories.csv", columns: [{ header: t("category"), value: (r) => r.name }, { header: t("sort"), value: (r) => r.sortOrder }, { header: t("products"), value: (r) => r.productCount }, { header: t("active"), value: (r) => (r.isActive ? common("yes") : common("no")) }] }}
        toolbar={canEdit && <Button onClick={() => setEditing("new")}><Plus /> {t("newCategory")}</Button>}
      />
      {editing && <CategoryDialog category={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}
