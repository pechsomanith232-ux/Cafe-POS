"use client";

import { useTranslations } from "next-intl";

import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { saveModifierGroupAction } from "@/app/[locale]/(app)/menu/actions";
import { Field } from "@/frontend/components/shared/field";
import { Button } from "@/frontend/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/frontend/components/ui/card";
import { Input } from "@/frontend/components/ui/input";
import { Label } from "@/frontend/components/ui/label";
import { Switch } from "@/frontend/components/ui/switch";
import { usd } from "@/lib/format";
import type { ModifierGroupDetail, RecipeItem } from "@/backend/queries/menu";
import { linesFromRecipe, RecipeEditor, recipeInput, type RecipeLineState } from "./recipe-editor";

type Option = { key: string; id?: string; name: string; priceDelta: string; deductStock: boolean; lines: RecipeLineState[] };
let seq = 0;
const blank = (): Option => ({ key: `m${++seq}`, name: "", priceDelta: "0", deductStock: true, lines: [] });

export function ModifierGroupForm({ group, items, showCost, canEdit }: { group?: ModifierGroupDetail; items: RecipeItem[]; showCost: boolean; canEdit: boolean }) {
  const t = useTranslations("MenuManagement");
  const router = useRouter();
  const [pending, start] = useTransition();
  const uid = useId();
  const [name, setName] = useState(group?.name ?? "");
  const [minSelect, setMin] = useState(String(group?.minSelect ?? 0));
  const [maxSelect, setMax] = useState(String(group?.maxSelect ?? 1));
  const [isActive, setIsActive] = useState(group?.isActive ?? true);
  const [options, setOptions] = useState<Option[]>(
    group?.modifiers.map((m) => ({ key: m.id, id: m.id, name: m.name, priceDelta: String(Number(m.priceDelta)), deductStock: m.deductStock, lines: linesFromRecipe(m.recipe, items) })) ?? [blank()],
  );
  const update = (i: number, patch: Partial<Option>) => setOptions((os) => os.map((o, j) => (j === i ? { ...o, ...patch } : o)));
  const min = Number(minSelect), max = Number(maxSelect);
  const limitsValid = minSelect.trim() !== "" && maxSelect.trim() !== ""
    && Number.isInteger(min) && Number.isInteger(max) && min >= 0 && min <= max && max >= 1 && max <= 20;
  const rule = limitsValid
    ? min >= 1 ? t("requiredCount", { count: min === max ? min : `${min}–${max}` }) : t("optionalCount", { count: max })
    : "";

  const snapshot = JSON.stringify([name, minSelect, maxSelect, isActive, options]);
  const [savedSnapshot, setSavedSnapshot] = useState(snapshot);

  const save = () =>
    start(async () => {
      if (!limitsValid) return void toast.error(t("invalidLimits"));
      if (options.length < min) return void toast.error(t("needOptions", { count: min }));
      const r = await saveModifierGroupAction(group?.id ?? null, {
        name, minSelect: Number(minSelect), maxSelect: Number(maxSelect), isActive,
        modifiers: options.map((o) => ({ id: o.id, name: o.name, priceDelta: o.priceDelta || "0", deductStock: o.deductStock, recipe: recipeInput(o.lines) })),
      });
      if (!r.ok) return void toast.error(r.error);
      setSavedSnapshot(snapshot);
      toast.success(group ? t("groupSaved") : t("groupAdded"));
      if (!group) router.push(`/menu/modifiers/${r.data.id}`);
      router.refresh();
    });

  return (
    <fieldset disabled={!canEdit || pending} className="grid gap-4">
      <Card>
        <CardHeader><CardTitle>{t("group")}</CardTitle></CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-4">
          <Field label={t("name")}><Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("milkExample")} /></Field>
          <Field label={t("minChoose")}><Input aria-label={t("minChoose")} inputMode="numeric" value={minSelect} onChange={(e) => setMin(e.target.value)} /></Field>
          <Field label={t("maxChoose")}><Input aria-label={t("maxChoose")} inputMode="numeric" value={maxSelect} onChange={(e) => setMax(e.target.value)} /></Field>
          <div className="flex items-end gap-3 pb-2">
            <Switch id={`${uid}-active`} checked={isActive} onCheckedChange={setIsActive} /><Label htmlFor={`${uid}-active`}>{t("active")}</Label>
          </div>
          <p className="text-sm text-muted-foreground md:col-span-4">{rule}</p>
        </CardContent>
      </Card>

      {options.map((o, i) => (
        <Card key={o.key}>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle>{t("option")} {o.name || "(unnamed)"} {Number(o.priceDelta) !== 0 && <span className="font-normal text-muted-foreground">{Number(o.priceDelta) > 0 ? "+" : ""}{usd(o.priceDelta)}</span>}</CardTitle>
            <Button type="button" variant="ghost" size="icon" aria-label={t("removeOption", { name: o.name || t("optionNumber", { number: i + 1 }) })} onClick={() => setOptions((os) => os.filter((_, j) => j !== i))}><Trash2 /></Button>
          </CardHeader>
          <CardContent className="grid gap-3">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              <Field label={t("name")}><Input aria-label={t("optionName", { number: i + 1 })} value={o.name} onChange={(e) => update(i, { name: e.target.value })} placeholder={t("oatExample")} /></Field>
              <Field label={t("priceChange")}><Input aria-label={t("optionPrice", { number: i + 1 })} inputMode="decimal" value={o.priceDelta} onChange={(e) => update(i, { priceDelta: e.target.value })} /></Field>
              <div className="flex items-end gap-3 pb-2">
                <Switch id={`${uid}-deduct-${o.key}`} checked={o.deductStock} onCheckedChange={(d) => update(i, { deductStock: d })} />
                <Label htmlFor={`${uid}-deduct-${o.key}`}>{t("deductOnSale")}</Label>
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label>{t("recipeChange")}</Label>
              <RecipeEditor label={t("optionNumber", { number: i + 1 })} items={items} lines={o.lines} onChange={(lines) => update(i, { lines })} showCost={showCost} allowNegative disabled={!canEdit} />
            </div>
          </CardContent>
        </Card>
      ))}

      {canEdit && snapshot !== savedSnapshot && <p role="status" className="text-sm text-muted-foreground">{t("unsaved")}</p>}
      {canEdit && (
        <div className="flex flex-wrap justify-between gap-2">
          <Button type="button" variant="outline" onClick={() => setOptions((os) => [...os, blank()])}><Plus /> {t("addOption")}</Button>
          <Button type="button" onClick={save}>{pending ? t("saving") : group ? t("saveGroup") : t("createGroup")}</Button>
        </div>
      )}
    </fieldset>
  );
}
