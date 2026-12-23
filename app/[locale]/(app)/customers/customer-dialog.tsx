"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Field } from "@/frontend/components/shared/field";
import { Button } from "@/frontend/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/frontend/components/ui/dialog";
import { Input } from "@/frontend/components/ui/input";
import { Label } from "@/frontend/components/ui/label";
import { Switch } from "@/frontend/components/ui/switch";
import { saveCustomerAction } from "./actions";

type C = { id: string; name: string; phone: string | null; creditLimit: string | null; note: string | null; isActive: boolean };

export function CustomerDialog({ customer, onClose }: { customer: C | null; onClose: () => void }) {
  const t = useTranslations("Customers");
  const common = useTranslations("Common");
  const router = useRouter();
  const [pending, start] = useTransition();
  const [name, setName] = useState(customer?.name ?? "");
  const [phone, setPhone] = useState(customer?.phone ?? "");
  const [limit, setLimit] = useState(customer?.creditLimit ? String(Number(customer.creditLimit)) : "");
  const [note, setNote] = useState(customer?.note ?? "");
  const [isActive, setIsActive] = useState(customer?.isActive ?? true);
  const save = () => start(async () => {
    const r = await saveCustomerAction(customer?.id ?? null, { name, phone, creditLimit: limit.trim() || null, note, isActive });
    if (!r.ok) return void toast.error(r.error);
    toast.success(t("saved"));
    onClose();
    router.refresh();
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{customer ? t("edit", { name: customer.name }) : common("newCustomer")}</DialogTitle>
          <DialogDescription>{t("creditHelp")}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <Field label={t("name")}><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("phone")}><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
            <Field label={t("creditLimitUsd")}><Input inputMode="decimal" placeholder={t("noAccount")} value={limit} onChange={(e) => setLimit(e.target.value)} /></Field>
          </div>
          <Field label={t("note")}><Input value={note} onChange={(e) => setNote(e.target.value)} /></Field>
          {customer && <div className="flex items-center gap-3"><Switch id="cust-active" checked={isActive} onCheckedChange={setIsActive} /><Label htmlFor="cust-active">{t("active")}</Label></div>}
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>{common("cancel")}</Button><Button onClick={save} disabled={pending}>{common("save")}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
