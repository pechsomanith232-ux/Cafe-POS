"use client";

import { useTranslations } from "next-intl";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { createItemAction, updateItemAction } from "@/app/[locale]/(app)/inventory/actions";
import { Field } from "@/frontend/components/shared/field";
import { Button } from "@/frontend/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/frontend/components/ui/card";
import { Checkbox } from "@/frontend/components/ui/checkbox";
import { Input } from "@/frontend/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/frontend/components/ui/select";
import { Switch } from "@/frontend/components/ui/switch";
import { BASE_UNIT_CODES, ITEM_TYPES, itemInput } from "@/lib/validators/inventory";

type In = z.input<typeof itemInput>;
type Out = z.output<typeof itemInput>;
const NONE = "__none__";

export function ItemForm({
  item,
  categories,
  baseUnitLocked,
}: {
  item?: { id: string; isActive: boolean } & In;
  categories: { id: string; name: string }[];
  baseUnitLocked?: boolean;
}) {
  const tr = useTranslations("Inventory");
  const router = useRouter();
  const form = useForm<In, unknown, Out>({
    resolver: zodResolver(itemInput),
    defaultValues: item ?? { name: "", sku: "", categoryId: null, baseUnitCode: "ml", itemType: "ingredient", units: [] },
  });
  const unitsArray = useFieldArray({ control: form.control, name: "units" });
  const base = useWatch({ control: form.control, name: "baseUnitCode" });
  const e = form.formState.errors;
  const unitError = e.units?.message ?? e.units?.root?.message;

  async function onSubmit(values: Out) {
    if (item) {
      const r = await updateItemAction(item.id, { ...values, isActive: item.isActive });
      if (r.ok) toast.success(tr("itemSaved"));
      else toast.error(r.error);
    } else {
      const r = await createItemAction(values);
      if (r.ok) {
        toast.success(tr("itemCreated"));
        router.push(`/inventory/items/${r.data.id}`);
      } else toast.error(r.error);
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      <Card>
        <CardHeader><CardTitle>{tr("details")}</CardTitle></CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-3 md:grid-cols-3">
            <div className="md:col-span-2"><Field label={tr("name")} error={e.name && tr("invalidName")}><Input {...form.register("name")} placeholder={tr("milk")} /></Field></div>
            <Field label={tr("sku")} error={e.sku && tr("invalidSku")}><Input {...form.register("sku")} /></Field>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <Field label={tr("category")}>
              <Controller control={form.control} name="categoryId" render={({ field }) => (
                <Select value={field.value ?? NONE} onValueChange={(v) => field.onChange(v === NONE ? null : v)}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>{tr("noCategory")}</SelectItem>
                    {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              )} />
            </Field>
            <Field label={tr("baseHelp")} error={baseUnitLocked ? undefined : e.baseUnitCode && tr("baseHelp")}>
              <Controller control={form.control} name="baseUnitCode" render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange} disabled={baseUnitLocked}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>{BASE_UNIT_CODES.map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
                </Select>
              )} />
              {baseUnitLocked && <p className="text-xs text-muted-foreground">{tr("locked")}</p>}
            </Field>
            <Field label={tr("type")}>
              <Controller control={form.control} name="itemType" render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>{ITEM_TYPES.map((t) => <SelectItem key={t} value={t}>{tr(t)}</SelectItem>)}</SelectContent>
                </Select>
              )} />
            </Field>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <div>
                <div className="text-sm font-medium">{tr("packages")}</div>
                <div className="text-xs text-muted-foreground">{tr("packExample", { base })}</div>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => unitsArray.append({ name: "", factor: "", isPurchaseDefault: false, isCountDefault: false })}>
                <Plus /> {tr("addUnit")}
              </Button>
            </div>
            <div className="grid gap-2">
              {unitsArray.fields.map((f, i) => (
                <div key={f.id} className="grid grid-cols-3 sm:grid-cols-[1fr_1fr_auto_auto_auto] items-center gap-2">
                  <Input className="col-span-3 sm:col-span-1" aria-label={tr("unitName")} placeholder={tr("bottle")} {...form.register(`units.${i}.name`)} />
                  <div className="col-span-3 flex items-center gap-1 sm:col-span-1">
                    <span className="text-sm text-muted-foreground">=</span>
                    <Input aria-label={tr("factor")} inputMode="decimal" placeholder="1000" {...form.register(`units.${i}.factor`)} />
                    <span className="text-sm text-muted-foreground">{base}</span>
                  </div>
                  <Controller control={form.control} name={`units.${i}.isPurchaseDefault`} render={({ field }) => (
                    <label className="flex items-center gap-1 text-xs"><Checkbox checked={!!field.value} onCheckedChange={(v) => field.onChange(v === true)} />{tr("purchase")}</label>
                  )} />
                  <Controller control={form.control} name={`units.${i}.isCountDefault`} render={({ field }) => (
                    <label className="flex items-center gap-1 text-xs"><Checkbox checked={!!field.value} onCheckedChange={(v) => field.onChange(v === true)} />{tr("count")}</label>
                  )} />
                  <Button type="button" variant="ghost" size="icon" aria-label={tr("removeUnit")} onClick={() => unitsArray.remove(i)}><Trash2 /></Button>
                </div>
              ))}
              {e.units && <p className="text-xs text-destructive">{tr(unitError === "Unit names must be different" ? "duplicateUnits" : unitError?.startsWith("Only one unit") ? "defaultUnits" : "invalidUnits")}</p>}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            {item && <ActiveToggle item={item} values={form.getValues} />}
            <Button type="submit" disabled={form.formState.isSubmitting}>{item ? tr("saveItem") : tr("createItem")}</Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}

function ActiveToggle({ item, values }: { item: { id: string; isActive: boolean }; values: () => In }) {
  const tr = useTranslations("Inventory");
  return (
    <label className="mr-auto flex items-center gap-2 text-sm">
      <Switch
        checked={item.isActive}
        onCheckedChange={async (on) => {
          const r = await updateItemAction(item.id, { ...values(), isActive: on });
          if (r.ok) toast.success(on ? tr("activated") : tr("deactivated"));
          else toast.error(r.error);
        }}
      />
      {tr("active")}
    </label>
  );
}
