"use client";

import { useTranslations } from "next-intl";
import { paymentMethodLabel } from "@/lib/payment-method-label";

import { useRouter } from "@/i18n/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { openReceiptsAction, recordSupplierPaymentAction } from "@/app/[locale]/(app)/purchasing/actions";
import { Field } from "@/frontend/components/shared/field";
import { Button } from "@/frontend/components/ui/button";
import { Card, CardContent } from "@/frontend/components/ui/card";
import { Input } from "@/frontend/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/frontend/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/frontend/components/ui/table";
import { autoAllocate } from "@/lib/domain/allocation";
import { dec, sum } from "@/lib/domain/money";
import { usd } from "@/lib/format";
import type { OpenReceipt } from "@/backend/queries/purchasing";

const isNum = (v: string) => /^\d+(\.\d+)?$/.test(v.trim());

export function PaymentForm({ branchId, suppliers, methods, today, presetSupplierId }: {
  branchId: string; suppliers: { id: string; name: string; owed: string }[]; methods: { id: string; name: string }[]; today: string; presetSupplierId: string;
}) {
  const t = useTranslations("PurchasePayments");
  const methodsT = useTranslations("PaymentMethods");
  const router = useRouter();
  const [pending, start] = useTransition();
  const [supplierId, setSupplierId] = useState(presetSupplierId);
  const [loaded, setLoaded] = useState<{ supplierId: string; receipts: OpenReceipt[] } | null>(null);
  const invoicesReady = loaded?.supplierId === supplierId;
  const open = invoicesReady ? loaded.receipts : [];
  const [date, setDate] = useState(today);
  const [methodId, setMethodId] = useState(methods.find((m) => m.name === "Bank transfer")?.id ?? methods[0]?.id ?? "");
  const [currency, setCurrency] = useState("USD");
  const [rate, setRate] = useState("");
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [alloc, setAlloc] = useState<Record<string, string>>({});
  /** Set once the user edits an allocation by hand; until then it follows the amount (oldest first). */
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!supplierId) return;
    let cancelled = false;
    openReceiptsAction(supplierId).then((r) => {
      if (cancelled) return;
      if (r.ok) setLoaded({ supplierId, receipts: r.data });
      else toast.error(r.error);
    });
    return () => { cancelled = true; };
  }, [supplierId]);

  const amountBase = isNum(amount) ? (currency === "USD" ? dec(amount) : isNum(rate) && dec(rate).gt(0) ? dec(amount).div(rate).toDecimalPlaces(4) : null) : null;
  const auto = (base: ReturnType<typeof dec> | null) =>
    base ? Object.fromEntries(autoAllocate(base, open.map((r) => ({ receiptId: r.id, amountDue: r.amountDue }))).allocations.map((x) => [x.receiptId, String(Number(x.amount))])) : {};
  // Until edited by hand, the allocation is always derived from the amount and the loaded invoices.
  const effective = touched ? alloc : auto(amountBase);
  const autoFill = (base: ReturnType<typeof dec> | null) => { setAlloc(auto(base)); setTouched(false); };
  const allocated = sum(Object.values(effective).filter(isNum));
  const unallocated = amountBase ? amountBase.minus(allocated) : null;

  return (
    <div className="grid max-w-4xl gap-4">
      <Card>
        <CardContent className="grid gap-3 pt-6 md:grid-cols-3">
          <Field label={t("supplier")}>
            <Select value={supplierId} onValueChange={(value) => { setLoaded(null); setTouched(false); setSupplierId(value); }}>
              <SelectTrigger className="w-full" aria-label={t("supplier")}><SelectValue placeholder={t("choose")} /></SelectTrigger>
              <SelectContent>{suppliers.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}{Number(s.owed) > 0 ? ` · ${t("amountOwed", { amount: usd(s.owed) })}` : ""}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label={t("date")}><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label={t("method")}>
            <Select value={methodId} onValueChange={setMethodId}>
              <SelectTrigger className="w-full" aria-label={t("method")}><SelectValue /></SelectTrigger>
              <SelectContent>{methods.map((m) => <SelectItem key={m.id} value={m.id}>{paymentMethodLabel(m.name, methodsT)}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label={t("currency")}>
            <Select value={currency} onValueChange={(v) => { setCurrency(v); setTouched(false); }}>
              <SelectTrigger className="w-full" aria-label={t("currency")}><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="USD">USD</SelectItem><SelectItem value="KHR">{t("riel")}</SelectItem></SelectContent>
            </Select>
          </Field>
          {currency !== "USD" && <Field label={t("rate")}><Input inputMode="decimal" placeholder="4100" value={rate} onChange={(e) => setRate(e.target.value)} /></Field>}
          <Field label={t("amountCurrency", { currency })}>
            <Input inputMode="decimal" aria-label={t("amount")} value={amount} onChange={(e) => setAmount(e.target.value)} />
          </Field>
          <Field label={t("reference")}><Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder={t("referenceHint")} /></Field>
        </CardContent>
      </Card>

      {invoicesReady && (
        <div className="min-w-0 rounded-md border">
          <Table>
            <TableHeader><TableRow><TableHead>{t("receipt")}</TableHead><TableHead>{t("date")}</TableHead><TableHead>{t("due")}</TableHead><TableHead className="text-right">{t("dueNow")}</TableHead><TableHead className="w-36 text-right">{t("payUsd")}</TableHead></TableRow></TableHeader>
            <TableBody>
              {open.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>GR-{String(r.number).padStart(6, "0")}{r.supplierInvoiceNo ? ` · ${r.supplierInvoiceNo}` : ""}</TableCell>
                  <TableCell>{r.receiptDate}</TableCell>
                  <TableCell>{r.dueDate ?? "—"}</TableCell>
                  <TableCell className="text-right">{usd(r.amountDue)}</TableCell>
                  <TableCell className="text-right">
                    <Input className="ml-auto w-28 text-right" inputMode="decimal" aria-label={t("payReceipt", { receipt: `GR-${r.number}` })} value={effective[r.id] ?? ""} onChange={(e) => { setAlloc({ ...effective, [r.id]: e.target.value }); setTouched(true); }} />
                  </TableCell>
                </TableRow>
              ))}
              {open.length === 0 && <TableRow><TableCell colSpan={5} className="py-6 text-center text-muted-foreground">{t("noOpen")}</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3 text-sm">
        {amountBase && <span>{t("paymentAmount", { amount: usd(amountBase.toFixed(2)) })}</span>}
        <span>{t("allocated", { amount: usd(allocated.toFixed(2)) })}</span>
        {unallocated && <span className={unallocated.isNegative() ? "text-destructive" : "text-muted-foreground"}>{unallocated.isNegative() ? t("overAllocated") : t("credit", { amount: usd(unallocated.toFixed(2)) })}</span>}
        <Button variant="outline" disabled={!amountBase || !open.length} onClick={() => autoFill(amountBase)}>{t("oldest")}</Button>
        <Button
          disabled={pending || !invoicesReady || !amountBase || !!unallocated?.isNegative()}
          onClick={() =>
            start(async () => {
              const r = await recordSupplierPaymentAction({
                branchId, supplierId, paymentDate: date, methodId, currencyCode: currency, rate: currency === "USD" ? null : rate, amount, reference: reference || null,
                allocations: touched ? Object.entries(alloc).filter(([, v]) => isNum(v) && dec(v).gt(0)).map(([receiptId, amount]) => ({ receiptId, amount })) : undefined,
              });
              if (r.ok) { toast.success(t("recorded")); router.push(`/purchasing/suppliers/${supplierId}`); router.refresh(); } else toast.error(r.error);
            })
          }
        >
          {t("record")}
        </Button>
      </div>
    </div>
  );
}
