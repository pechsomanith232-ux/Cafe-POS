"use client";

import { useTranslations } from "next-intl";
import { PAYMENT_METHOD_TYPES } from "@/lib/validators/pos";

import { Pencil, Plus } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Field } from "@/frontend/components/shared/field";
import { Badge } from "@/frontend/components/ui/badge";
import { Button } from "@/frontend/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/frontend/components/ui/dialog";
import { Input } from "@/frontend/components/ui/input";
import { Label } from "@/frontend/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/frontend/components/ui/select";
import { Switch } from "@/frontend/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/frontend/components/ui/table";
import { num } from "@/lib/format";
import type { BranchSettings } from "@/lib/branch-settings";
import type { DiningTableRow } from "@/backend/queries/pos";
import { saveBranchPosSettingsAction, saveDiningTableAction, savePaymentMethodAction, setExchangeRateAction } from "./actions";

function TableDialog({ branchId, table, onClose }: { branchId: string; table: DiningTableRow | null; onClose: () => void }) {
  const t = useTranslations("Settings");
  const common = useTranslations("Common");
  const router = useRouter();
  const [pending, start] = useTransition();
  const [name, setName] = useState(table?.name ?? "");
  const [area, setArea] = useState(table?.area ?? "");
  const [seats, setSeats] = useState(table?.seats ? String(table.seats) : "");
  const [isActive, setIsActive] = useState(table?.isActive ?? true);
  const save = () => start(async () => {
    const r = await saveDiningTableAction(table?.id ?? null, { branchId, name, area, seats: seats ? Number(seats) : null, sortOrder: table?.sortOrder ?? 0, isActive });
    if (!r.ok) return void toast.error(r.error);
    toast.success(t("tableSaved"));
    onClose();
    router.refresh();
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader><DialogTitle>{table ? t("edit", { name: table.name }) : t("newTable")}</DialogTitle></DialogHeader>
        <div className="grid gap-3">
          <Field label={t("name")}><Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("tableExample")} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("area")}><Input value={area} onChange={(e) => setArea(e.target.value)} placeholder={t("areaExample")} /></Field>
            <Field label={t("seats")}><Input inputMode="numeric" value={seats} onChange={(e) => setSeats(e.target.value)} /></Field>
          </div>
          {table && <div className="flex items-center gap-3"><Switch id="t-active" checked={isActive} onCheckedChange={setIsActive} /><Label htmlFor="t-active">{t("active")}</Label></div>}
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>{common("cancel")}</Button><Button onClick={save} disabled={pending}>{common("save")}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type Method = { id: string; name: string; type: string; isActive: boolean };
const methodTypes = { cash: "cashType", card: "cardType", bank_transfer: "bankType", account: "accountType", other: "other" } as const;

function methodTypeLabel(type: string, translate: (key: (typeof methodTypes)[keyof typeof methodTypes]) => string) {
  return Object.hasOwn(methodTypes, type) ? translate(methodTypes[type as keyof typeof methodTypes]) : type === "khqr" ? "KHQR" : type;
}

function MethodDialog({ method, onClose }: { method: Method | null; onClose: () => void }) {
  const t = useTranslations("Settings");
  const common = useTranslations("Common");
  const router = useRouter();
  const [pending, start] = useTransition();
  const [name, setName] = useState(method?.name ?? "");
  const [type, setType] = useState(method?.type ?? "khqr");
  const [isActive, setIsActive] = useState(method?.isActive ?? true);
  const save = () => start(async () => {
    const r = await savePaymentMethodAction(method?.id ?? null, { name, type: type as "cash", isActive });
    if (!r.ok) return void toast.error(r.error);
    toast.success(t("methodSaved"));
    onClose();
    router.refresh();
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader><DialogTitle>{method ? t("edit", { name: method.name }) : t("newMethod")}</DialogTitle></DialogHeader>
        <div className="grid gap-3">
          <Field label={t("name")}><Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("methodExample")} /></Field>
          <Field label={t("type")}>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger className="w-full" aria-label={t("type")}><SelectValue /></SelectTrigger>
              <SelectContent>{PAYMENT_METHOD_TYPES.map((k) => <SelectItem key={k} value={k}>{methodTypeLabel(k, t)}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          {method && <div className="flex items-center gap-3"><Switch id="m-active" checked={isActive} onCheckedChange={setIsActive} /><Label htmlFor="m-active">{t("active")}</Label></div>}
          <p className="text-xs text-muted-foreground">{t("cashHelp")}</p>
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>{common("cancel")}</Button><Button onClick={save} disabled={pending}>{common("save")}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DrawerRules({ branchId, settings }: { branchId: string; settings: BranchSettings }) {
  const t = useTranslations("Settings");
  const router = useRouter();
  const [threshold, setThreshold] = useState(settings.varianceThreshold);
  const [pin, setPin] = useState(settings.variancePinRequired);
  const [negative, setNegative] = useState(settings.allowNegativeStock);
  const [kitchen, setKitchen] = useState(settings.kitchenEnabled);
  const [pending, start] = useTransition();
  const save = () => start(async () => {
    const r = await saveBranchPosSettingsAction({ branchId, varianceThreshold: threshold, variancePinRequired: pin, allowNegativeStock: negative, kitchenEnabled: kitchen });
    if (!r.ok) return void toast.error(r.error);
    toast.success(t("saved"));
    router.refresh();
  });
  return (
    <Card>
      <CardHeader><CardTitle>{t("drawerRules")}</CardTitle></CardHeader>
      <CardContent className="grid gap-3">
        <div className="flex items-center gap-3"><Switch id="v-pin" checked={pin} onCheckedChange={setPin} /><Label htmlFor="v-pin">{t("variancePin")}</Label></div>
        <Field label={t("varianceUsd")}><Input aria-label={t("variance")} inputMode="decimal" value={threshold} disabled={!pin} onChange={(e) => setThreshold(e.target.value)} /></Field>
        <p className="text-xs text-muted-foreground">{t("varianceHelp")}</p>
        <div className="flex items-center gap-3"><Switch id="neg" checked={negative} onCheckedChange={setNegative} /><Label htmlFor="neg">{t("allowNegative")}</Label></div>
        <div className="flex items-center gap-3"><Switch id="kitchen" checked={kitchen} onCheckedChange={setKitchen} /><Label htmlFor="kitchen">{t("kitchenEnabled")}</Label></div>
        <div><Button onClick={save} disabled={pending}>{t("saveRules")}</Button></div>
      </CardContent>
    </Card>
  );
}

export function PosSettings({ branchId, tables, khrRate, history, methods, settings }: {
  branchId: string; tables: DiningTableRow[]; khrRate: string | null;
  history: { id: string; currencyCode: string; rate: string; effectiveFrom: string; byName: string | null }[]; methods: Method[]; settings: BranchSettings;
}) {
  const t = useTranslations("Settings");
  const common = useTranslations("Common");
  const [editingMethod, setEditingMethod] = useState<Method | null | "new">(null);
  const router = useRouter();
  const [editing, setEditing] = useState<DiningTableRow | null | "new">(null);
  const [rate, setRate] = useState(khrRate ? String(Number(khrRate)) : "");
  const [pending, start] = useTransition();
  const saveRate = () => start(async () => {
    const r = await setExchangeRateAction({ branchId, currencyCode: "KHR", rate: rate.trim() });
    if (!r.ok) return void toast.error(r.error);
    toast.success(t("rateSaved"));
    router.refresh();
  });
  return (
    <div className="grid gap-4 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <Card>
        <CardHeader>
          <CardTitle>{t("exchangeRate")}</CardTitle>
          <CardDescription>{khrRate ? t("rateHelp", { rate: `${num(khrRate, 0)}៛` }) : t("rateNotSet")}</CardDescription>
        </CardHeader>
        <CardContent className="flex items-end gap-2">
          <Field label={t("rielPerUsd")}><Input aria-label={t("rielPerUsd")} inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} /></Field>
          <Button onClick={saveRate} disabled={pending || !rate.trim() || Number(rate) === Number(khrRate)}>{common("save")}</Button>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>{t("tables")}</CardTitle>
          <Button size="sm" onClick={() => setEditing("new")}><Plus /> {t("newTable")}</Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>{t("table")}</TableHead><TableHead>{t("area")}</TableHead><TableHead className="text-right">{t("seats")}</TableHead><TableHead /></TableRow></TableHeader>
            <TableBody>
              {tables.length === 0 && <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">{t("noTables")}</TableCell></TableRow>}
              {tables.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-medium">{row.name} {!row.isActive && <Badge variant="outline">{t("inactive")}</Badge>}</TableCell>
                  <TableCell>{row.area ?? "—"}</TableCell>
                  <TableCell className="text-right">{row.seats ?? "—"}</TableCell>
                  <TableCell className="text-right"><Button variant="ghost" size="icon" aria-label={t("edit", { name: row.name })} onClick={() => setEditing(row)}><Pencil /></Button></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <DrawerRules branchId={branchId} settings={settings} />
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div><CardTitle>{t("methods")}</CardTitle><p className="text-sm text-muted-foreground">{t("branchOnly")}</p></div>
          <Button size="sm" onClick={() => setEditingMethod("new")}><Plus /> {t("addMethod")}</Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>{t("method")}</TableHead><TableHead>{t("type")}</TableHead><TableHead /></TableRow></TableHeader>
            <TableBody>
              {methods.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="font-medium">{m.name} {!m.isActive && <Badge variant="outline">{t("inactive")}</Badge>}</TableCell>
                  <TableCell>{methodTypeLabel(m.type, t)}</TableCell>
                  <TableCell className="text-right"><Button variant="ghost" size="icon" aria-label={t("edit", { name: m.name })} onClick={() => setEditingMethod(m)}><Pencil /></Button></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <Card className="lg:col-span-2">
        <CardHeader><CardTitle>{t("rateHistory")}</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>{t("effectiveFrom")}</TableHead><TableHead>{t("currency")}</TableHead><TableHead className="text-right">{t("ratePerUsd")}</TableHead><TableHead>{t("setBy")}</TableHead></TableRow></TableHeader>
            <TableBody>
              {history.map((h) => (
                <TableRow key={h.id}>
                  <TableCell>{new Date(h.effectiveFrom).toLocaleString("en-GB", { timeZone: "Asia/Phnom_Penh", dateStyle: "short", timeStyle: "short" })}</TableCell>
                  <TableCell>{h.currencyCode}</TableCell>
                  <TableCell className="text-right tabular-nums">{num(h.rate, 2)}</TableCell>
                  <TableCell>{h.byName ?? t("default")}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      {editing && <TableDialog branchId={branchId} table={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
      {editingMethod && <MethodDialog method={editingMethod === "new" ? null : editingMethod} onClose={() => setEditingMethod(null)} />}
    </div>
  );
}
