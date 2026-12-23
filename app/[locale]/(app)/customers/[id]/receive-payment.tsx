"use client";

import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Field } from "@/frontend/components/shared/field";
import { Button } from "@/frontend/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/frontend/components/ui/dialog";
import { Input } from "@/frontend/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/frontend/components/ui/select";
import { paymentMethodLabel } from "@/lib/payment-method-label";
import { usd } from "@/lib/format";
import { customerPaymentAction } from "../actions";

export function ReceivePayment({ customerId, branchId, methods, drawers, owes }: {
  customerId: string; branchId: string; methods: { id: string; name: string; type: string }[]; drawers: { registerId: string; name: string }[]; owes: string;
}) {
  const t = useTranslations("Customers");
  const common = useTranslations("Common");
  const methodLabels = useTranslations("PaymentMethods");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [methodId, setMethodId] = useState(methods.find((m) => m.type === "cash")?.id ?? methods[0]?.id ?? "");
  const [currency, setCurrency] = useState("USD");
  const [amount, setAmount] = useState(Number(owes) > 0 ? Number(owes).toFixed(2) : "");
  const [registerId, setRegisterId] = useState(drawers[0]?.registerId ?? "");
  const [reference, setReference] = useState("");
  const [pending, start] = useTransition();
  const isCash = methods.find((m) => m.id === methodId)?.type === "cash";
  function openPayment() {
    setCurrency("USD");
    setAmount(Number(owes) > 0 ? Number(owes).toFixed(2) : "");
    setReference("");
    setOpen(true);
  }

  const save = () => start(async () => {
    const r = await customerPaymentAction({ customerId, branchId, registerId: isCash ? registerId || null : null, methodId, currencyCode: currency, amount: amount.trim(), reference });
    if (!r.ok) return void toast.error(r.error);
    toast.success(t("paymentSaved"));
    setOpen(false);
    router.refresh();
  });
  return (
    <>
      <Button onClick={openPayment}>{t("receive")}</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{t("receive")}</DialogTitle><DialogDescription>{t("paymentHelp", { amount: usd(owes) })}</DialogDescription></DialogHeader>
          <div className="grid gap-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label={t("method")}>
                <Select value={methodId} onValueChange={setMethodId}>
                  <SelectTrigger className="w-full" aria-label={t("paymentMethod")}><SelectValue /></SelectTrigger>
                  <SelectContent>{methods.map((m) => <SelectItem key={m.id} value={m.id}>{paymentMethodLabel(m.name, methodLabels)}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label={t("currency")}>
                <Select value={currency} onValueChange={setCurrency}>
                  <SelectTrigger className="w-full" aria-label={t("currency")}><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="USD">USD</SelectItem><SelectItem value="KHR">{t("riel")}</SelectItem></SelectContent>
                </Select>
              </Field>
            </div>
            <Field label={t("amount")}><Input aria-label={t("amount")} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
            {isCash && (
              drawers.length === 0 ? <p className="text-sm text-amber-700">{t("cashNeedsShift")}</p> : drawers.length > 1 && (
                <Field label={t("intoDrawer")}>
                  <Select value={registerId} onValueChange={setRegisterId}>
                    <SelectTrigger className="w-full" aria-label={t("drawer")}><SelectValue /></SelectTrigger>
                    <SelectContent>{drawers.map((d) => <SelectItem key={d.registerId} value={d.registerId}>{d.name}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
              )
            )}
            <Field label={t("reference")}><Input value={reference} onChange={(e) => setReference(e.target.value)} /></Field>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>{common("cancel")}</Button><Button onClick={save} disabled={pending || !amount.trim() || (isCash && !registerId)}>{common("save")}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
