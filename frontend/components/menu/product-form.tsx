"use client";

import { useTranslations } from "next-intl";

import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { saveProductAction } from "@/app/[locale]/(app)/menu/actions";
import { Field } from "@/frontend/components/shared/field";
import { Badge } from "@/frontend/components/ui/badge";
import { Button } from "@/frontend/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/frontend/components/ui/card";
import { Checkbox } from "@/frontend/components/ui/checkbox";
import { Input } from "@/frontend/components/ui/input";
import { Label } from "@/frontend/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/frontend/components/ui/select";
import { Switch } from "@/frontend/components/ui/switch";
import { Textarea } from "@/frontend/components/ui/textarea";
import { liveRecipeCost, marginPct } from "@/lib/domain/recipe";
import { usd } from "@/lib/format";
import type { MenuCategoryRow, ModifierGroupRow, ProductDetail, RecipeItem } from "@/backend/queries/menu";
import { linesFromRecipe, newLine, RecipeEditor, recipeInput, type RecipeLineState } from "./recipe-editor";

type Deduct = "follow" | "yes" | "no";
type VariantState = { key: string; id?: string; name: string; price: string; sku: string; deduct: Deduct; isDefault: boolean; lines: RecipeLineState[] };

const toDeduct = (v: boolean | null): Deduct => (v === null ? "follow" : v ? "yes" : "no");
const fromDeduct = (d: Deduct) => (d === "follow" ? null : d === "yes");
let seq = 0;
const blankVariant = (isDefault: boolean, name = ""): VariantState => ({ key: `v${++seq}`, name, price: "", sku: "", deduct: "follow", isDefault, lines: [newLine()] });

export function ProductForm({
  product, categories, groups, items, showCost, canEdit,
}: {
  product?: ProductDetail; categories: MenuCategoryRow[]; groups: ModifierGroupRow[]; items: RecipeItem[]; showCost: boolean; canEdit: boolean;
}) {
  const t = useTranslations("MenuManagement");
  const common = useTranslations("Common");
  const router = useRouter();
  const [pending, start] = useTransition();
  const uid = useId();
  const [name, setName] = useState(product?.name ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [categoryId, setCategoryId] = useState(product?.categoryId ?? "");
  const [station, setStation] = useState(product?.kitchenStation ?? "bar");
  const [deductStock, setDeductStock] = useState(product?.deductStock ?? true);
  const [isActive, setIsActive] = useState(product?.isActive ?? true);
  const [groupIds, setGroupIds] = useState<string[]>(product?.modifierGroupIds ?? []);
  const [variants, setVariants] = useState<VariantState[]>(
    product?.variants.map((v) => ({
      key: v.id, id: v.id, name: v.name, price: String(Number(v.price)), sku: v.sku ?? "", deduct: toDeduct(v.deductStock), isDefault: v.isDefault,
      lines: linesFromRecipe(v.recipe, items),
    })) ?? [blankVariant(true, t("regular"))],
  );
  const updateVariant = (i: number, patch: Partial<VariantState>) => setVariants((vs) => vs.map((v, j) => (j === i ? { ...v, ...patch } : v)));
  const makeDefault = (i: number) => setVariants((vs) => vs.map((v, j) => ({ ...v, isDefault: j === i })));
  const removeVariant = (i: number) => setVariants((vs) => {
    const next = vs.filter((_, j) => j !== i);
    if (next.length && !next.some((v) => v.isDefault)) next[0] = { ...next[0], isDefault: true };
    return next;
  });

  const snapshot = JSON.stringify([name, description, categoryId, station, deductStock, isActive, groupIds, variants]);
  const [savedSnapshot, setSavedSnapshot] = useState(snapshot);

  const save = () =>
    start(async () => {
      const unpriced = variants.find((v) => !v.price.trim());
      if (unpriced) return void toast.error(t("enterPrice", { name: unpriced.name || t("everyVariant") }));
      const r = await saveProductAction(product?.id ?? null, {
        name, description, categoryId: categoryId || null, kitchenStation: station as "bar", deductStock, isActive,
        modifierGroupIds: groupIds,
        variants: variants.map((v) => ({ id: v.id, name: v.name, price: v.price.trim(), sku: v.sku, deductStock: fromDeduct(v.deduct), isDefault: v.isDefault, recipe: recipeInput(v.lines) })),
      });
      if (!r.ok) return void toast.error(r.error);
      setSavedSnapshot(snapshot);
      toast.success(product ? t("productSaved") : t("productAdded"));
      if (!product) router.push(`/menu/products/${r.data.id}`);
      router.refresh();
    });

  return (
    <fieldset disabled={!canEdit || pending} className="grid gap-4">
      <Card>
        <CardHeader><CardTitle>{t("details")}</CardTitle></CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          <Field label={t("name")}><Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("latteExample")} /></Field>
          <Field label={t("category")}>
            <Select value={categoryId || "none"} onValueChange={(v) => setCategoryId(v === "none" ? "" : v)}>
              <SelectTrigger className="w-full" aria-label={t("category")}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">{t("noCategory")}</SelectItem>
                {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field label={t("kitchenStation")}>
            <Select value={station} onValueChange={setStation}>
              <SelectTrigger className="w-full" aria-label={t("kitchenStation")}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="bar">{t("bar")}</SelectItem>
                <SelectItem value="kitchen">{t("kitchen")}</SelectItem>
                <SelectItem value="none">{t("noTicket")}</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label={t("description")}><Textarea rows={1} value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
          <div className="flex items-center gap-3">
            <Switch id={`${uid}-deduct`} checked={deductStock} onCheckedChange={setDeductStock} />
            <Label htmlFor={`${uid}-deduct`}>{t("deductOnSale")}</Label>
            {!deductStock && <Badge variant="secondary">{t("recipeOnly")}</Badge>}
          </div>
          <div className="flex items-center gap-3">
            <Switch id={`${uid}-active`} checked={isActive} onCheckedChange={setIsActive} />
            <Label htmlFor={`${uid}-active`}>{t("shownOnPos")}</Label>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>{t("groups")}</CardTitle></CardHeader>
        <CardContent className="flex flex-wrap gap-4">
          {groups.length === 0 && <p className="text-sm text-muted-foreground">{t("noGroups")}</p>}
          {groups.map((g) => (
            <label key={g.id} className="flex items-center gap-2 text-sm">
              <Checkbox checked={groupIds.includes(g.id)} onCheckedChange={(c) => setGroupIds((ids) => (c ? [...ids, g.id] : ids.filter((x) => x !== g.id)))} />
              {g.name} <span className="text-muted-foreground">({g.isRequired ? t("chooseCount", { count: g.minSelect === g.maxSelect ? g.minSelect : `${g.minSelect}–${g.maxSelect}` }) : t("upTo", { count: g.maxSelect })})</span>
            </label>
          ))}
        </CardContent>
      </Card>

      {variants.map((v, i) => {
        const cost = liveRecipeCost(v.lines, items).cost;
        const margin = showCost && v.price ? marginPct(v.price, cost) : null;
        return (
          <Card key={v.key}>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle>{t("variantLabel")} {v.name || "(unnamed)"} {v.isDefault && <Badge variant="outline">{t("default")}</Badge>}</CardTitle>
              {showCost && <span className="text-sm">{t("price")} {usd(v.price || 0)} · {t("cost")} {usd(cost, 4)} · {t("margin")} <span className="font-medium">{margin === null ? "—" : `${margin}%`}</span></span>}
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
                <Field label={t("name")}><Input aria-label={t("variantName", { number: i + 1 })} value={v.name} onChange={(e) => updateVariant(i, { name: e.target.value })} placeholder={t("largeExample")} /></Field>
                <Field label={t("priceUsd")}><Input aria-label={t("variantPrice", { number: i + 1 })} inputMode="decimal" value={v.price} onChange={(e) => updateVariant(i, { price: e.target.value })} /></Field>
                <Field label="SKU"><Input value={v.sku} onChange={(e) => updateVariant(i, { sku: e.target.value })} /></Field>
                <Field label={t("deductStock")}>
                  <Select value={v.deduct} onValueChange={(d) => updateVariant(i, { deduct: d as Deduct })}>
                    <SelectTrigger className="w-full" aria-label={t("variantDeduct", { number: i + 1 })}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="follow">{t("follow", { value: common(deductStock ? "yes" : "no") })}</SelectItem>
                      <SelectItem value="yes">{common("yes")}</SelectItem>
                      <SelectItem value="no">{common("no")}</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <div className="flex items-end gap-2 pb-1">
                  <Button type="button" variant={v.isDefault ? "secondary" : "outline"} size="sm" onClick={() => makeDefault(i)} disabled={v.isDefault}>
                    {v.isDefault ? t("default") : t("makeDefault")}
                  </Button>
                  {variants.length > 1 && (
                    <Button type="button" variant="ghost" size="icon" aria-label={t("removeVariant", { name: v.name || t("variantNumber", { number: i + 1 }) })} onClick={() => removeVariant(i)}><Trash2 /></Button>
                  )}
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label>{t("recipe")}</Label>
                <RecipeEditor label={t("variantNumber", { number: i + 1 })} items={items} lines={v.lines} onChange={(lines) => updateVariant(i, { lines })} showCost={showCost} disabled={!canEdit} />
              </div>
            </CardContent>
          </Card>
        );
      })}

      {canEdit && snapshot !== savedSnapshot && <p role="status" className="text-sm text-muted-foreground">{t("unsaved")}</p>}
      {canEdit && (
        <div className="flex flex-wrap justify-between gap-2">
          <Button type="button" variant="outline" onClick={() => setVariants((vs) => [...vs, blankVariant(vs.length === 0)])}><Plus /> {t("addVariant")}</Button>
          <Button type="button" onClick={save}>{pending ? t("saving") : product ? t("saveProduct") : t("createProduct")}</Button>
        </div>
      )}
    </fieldset>
  );
}
