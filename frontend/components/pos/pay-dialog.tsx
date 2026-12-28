"use client";

import Image from "next/image";
import { Printer, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { customersAction } from "@/app/[locale]/pos/actions";
import { Button } from "@/frontend/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/frontend/components/ui/dialog";
import { Input } from "@/frontend/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/frontend/components/ui/select";
import { TogglePills } from "@/frontend/components/ui/toggle-pills";
import { cashDisplay, settlePayment, type SettleCurrency } from "@/lib/domain/currency";
import { dec } from "@/lib/domain/money";
import { num, usd } from "@/lib/format";
import { cn } from "@/lib/utils";

export type PayMethod = { id: string; name: string; type: string };
type TenderRow = { key: number; methodId: string; currencyCode: string; amount: string };
export type PayResult = { orderId: string; change: { currency: string; amount: string }; warnings: string[] };

const QUICK: Record<string, string[]> = { USD: ["1", "5", "10", "20"], KHR: ["5000", "10000", "20000", "50000"] };
const fmt = (code: string, v: string) => (code === "KHR" ? `${num(v, 0)}៛` : usd(v));

/** Pay dialog (plan §6): split payments, USD/KHR, quick cash, change in a chosen currency. */
export function PayDialog({
  total, methods, currencies, canChargeAccount, onClose, onPay, onNewOrder,
}: {
  total: string; methods: PayMethod[]; currencies: SettleCurrency[]; canChargeAccount: boolean;
  onClose: () => void;
  onPay: (pay: { tenders: { methodId: string; currencyCode: string; amount: string }[]; changeCurrency: string; customerId: string | null }) => Promise<{ ok: true; data: PayResult } | { ok: false; error: string }>;
  onNewOrder: () => void;
}) {
  const t = useTranslations("Pos.pay");
  const usable = methods.filter((m) => m.type !== "account" || canChargeAccount);
  const cashId = usable.find((m) => m.type === "cash")?.id ?? usable[0]?.id ?? "";
  const [methodId, setMethodId] = useState(cashId);
  const [currency, setCurrency] = useState("USD");
  const [amount, setAmount] = useState("");
  const [qrAmount, setQrAmount] = useState<string | null>(null);
  const [qrFailed, setQrFailed] = useState(false);
  const [tenders, setTenders] = useState<TenderRow[]>([]);
  const [changeCurrency, setChangeCurrency] = useState("USD");
  const [customers, setCustomers] = useState<{ id: string; name: string; balance: string; creditLimit: string | null }[] | null>(null);
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [result, setResult] = useState<PayResult | null>(null);
  const [pending, start] = useTransition();
  const cur = (code: string) => currencies.find((c) => c.code === code)!;
  const method = (id: string) => usable.find((m) => m.id === id);
  const isAccount = method(methodId)?.type === "account";
  const anyAccount = tenders.some((t) => method(t.methodId)?.type === "account");

  useEffect(() => { if (anyAccount || isAccount) customersAction().then((r) => (r.ok ? setCustomers(r.data) : toast.error(r.error))); }, [anyAccount, isAccount]);

  const settle = useMemo(() => {
    try {
      return { s: settlePayment(total, tenders.map((t) => ({ cash: method(t.methodId)?.type === "cash", currency: cur(t.currencyCode), amount: t.amount })), cur(changeCurrency)), error: null };
    } catch (e) {
      return { s: null, error: (e as Error).message };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total, tenders, changeCurrency]);
  const remaining = settle.s ? settle.s.remainingBase : total;
  const inCur = (base: string, code: string) => (code === "USD" ? dec(base).toFixed(2) : cashDisplay(base, cur(code).rate, cur(code).cashRounding));
  // "Exact": what's left, in the chosen currency, rounded UP to a payable amount.
  const exact = () => {
    const c = cur(currency);
    const raw = dec(remaining).times(c.rate);
    const step = method(methodId)?.type === "cash" ? dec(c.cashRounding) : dec(1).div(dec(10).pow(c.decimals));
    return raw.div(step).ceil().times(step).toFixed(c.decimals);
  };
  const add = (value: string) => {
    if (!/^\d+(\.\d{1,4})?$/.test(value) || Number(value) <= 0) return void toast.error(t("enterAmount"));
    if (method(methodId)?.type === "khqr") {
      setQrFailed(false);
      setQrAmount(value);
      return;
    }
    recordTender(value);
  };

  const recordTender = (value: string) => {
    setTenders((t) => [...t, { key: Date.now(), methodId, currencyCode: currency, amount: value }]);
    setAmount("");
  };

  const complete = () => start(async () => {
    if (anyAccount && !customerId) return void toast.error(t("chooseCustomer"));
    const r = await onPay({ tenders: tenders.map((t) => ({ methodId: t.methodId, currencyCode: t.currencyCode, amount: t.amount })), changeCurrency, customerId });
    if (!r.ok) return void toast.error(r.error);
    setResult(r.data);
    for (const w of r.data.warnings) toast.warning(w);
  });

  if (result) {
    const print = () => window.open(`/receipt/${result.orderId}?print=1`, "_blank", "noopener");
    return (
      <Dialog open onOpenChange={() => onNewOrder()}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{t("paid")}</DialogTitle></DialogHeader>
          <div className="py-4 text-center">
            <div className="text-sm text-muted-foreground">{t("change")}</div>
            <div className="text-4xl font-semibold tabular-nums" data-testid="change-due">{fmt(result.change.currency, result.change.amount)}</div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" className="h-12" onClick={print}><Printer /> {t("printReceipt")}</Button>
            <Button className="h-12" onClick={onNewOrder} autoFocus>{t("newOrder")}</Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[95vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-baseline justify-between gap-4 pe-6">
            <span>{t("title")}</span>
            <span className="tabular-nums">{usd(total)} <span className="text-base font-normal text-muted-foreground">· {fmt("KHR", inCur(total, "KHR"))}</span></span>
          </DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        {qrAmount && (
          <Dialog open onOpenChange={(open) => { if (!open) setQrAmount(null); }}>
            <DialogContent className="max-h-[95dvh] overflow-y-auto sm:max-w-sm">
              <DialogHeader>
                <DialogTitle>{t("qrTitle")}</DialogTitle>
                <DialogDescription>{t("qrVerify")}</DialogDescription>
              </DialogHeader>
              <p className="text-center text-2xl font-semibold tabular-nums">{fmt(currency, qrAmount)}</p>
              {qrFailed ? (
                <p role="alert" className="text-sm text-destructive">{t("qrMissing")}</p>
              ) : (
                <div className="relative mx-auto aspect-[450/610] w-full max-w-[40dvh] overflow-hidden rounded-lg">
                  {/* Frame the KHQR card within the original ABA portrait. */}
                  <Image unoptimized src="/khqr.jpg" alt={t("qrTitle")} width={905} height={1280}
                    className="absolute -left-[50.5%] -top-[47.5%] h-auto w-[201%] max-w-none"
                    onError={() => setQrFailed(true)} />
                </div>
              )}
              <Button className="h-12" onClick={() => { recordTender(qrAmount); setQrAmount(null); }}>
                {t("qrReceived")}
              </Button>
            </DialogContent>
          </Dialog>
        )}
        <div className="grid gap-4 md:grid-cols-[1fr_15rem]">
          <div className="grid content-start gap-3">
            <TogglePills className="grid grid-cols-3" itemClassName="h-12 min-w-0 px-2 leading-tight whitespace-normal" value={methodId}
              aria-label={t("method")}
              onValueChange={(id) => { setMethodId(id); if (method(id)?.type === "account") setCurrency("USD"); }}
              options={usable.map((m) => ({ value: m.id, label: m.name }))} />
            <TogglePills className="grid grid-cols-2" itemClassName="h-12" value={currency} onValueChange={setCurrency}
              aria-label={t("currency")}
              options={currencies.map((c) => ({ value: c.code, label: c.code === "KHR" ? t("riel") : t("usd"), disabled: isAccount && c.code !== "USD" }))} />
            {method(methodId)?.type === "cash" && (
              <div className="grid grid-cols-4 gap-2">
                {QUICK[currency]?.map((q) => <Button key={q} type="button" variant="outline" className="h-12 px-1 tabular-nums" onClick={() => add(q)}>{fmt(currency, q)}</Button>)}
              </div>
            )}
            <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-2">
              <Input className="h-12 text-lg" inputMode="decimal" aria-label={t("amount")} placeholder={t("amountPlaceholder", { currency })} value={amount}
                onChange={(e) => setAmount(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add(amount.trim())} />
              <Button type="button" variant="outline" className="h-12 px-5" onClick={() => add(exact())} disabled={dec(remaining).lte(0)}>{t("exact")}</Button>
              <Button type="button" variant="secondary" className="h-12 px-5" onClick={() => add(amount.trim())}>{t("add")}</Button>
            </div>
            {(anyAccount || isAccount) && (
              <Select value={customerId ?? ""} onValueChange={setCustomerId}>
                <SelectTrigger className="w-full data-[size=default]:h-12" aria-label={t("customer")}><SelectValue placeholder={customers === null ? t("loadingCustomers") : t("customer")} /></SelectTrigger>
                <SelectContent>
                  {customers?.map((c) => <SelectItem key={c.id} value={c.id}>{t("owes", { name: c.name, balance: usd(c.balance), limit: usd(c.creditLimit) })}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="grid content-start gap-2 rounded-lg border bg-muted/30 p-3 text-sm">
            {tenders.length === 0 && <p className="text-muted-foreground">{t("noPayments")}</p>}
            {tenders.map((tender) => (
              <div key={tender.key} className="flex items-center justify-between gap-2" data-testid="tender">
                <span>{method(tender.methodId)?.name}</span>
                <span className="ms-auto tabular-nums">{fmt(tender.currencyCode, tender.amount)}</span>
                <Button variant="ghost" size="icon" className="size-7" aria-label={t("removePayment")} onClick={() => setTenders((x) => x.filter((y) => y.key !== tender.key))}><Trash2 /></Button>
              </div>
            ))}
            <div className="mt-2 border-t pt-2">
              <div className={cn("-mx-1 grid gap-0.5 rounded-lg px-2 py-2", dec(remaining).gt(0) ? "bg-primary/10 text-primary" : "bg-success/10 text-success")}>
                <span className="text-xs font-medium">{t("remaining")}</span>
                <span className="text-lg font-semibold tabular-nums" data-testid="remaining">
                  {usd(dec(remaining).gt(0) ? remaining : 0)} · {fmt("KHR", dec(remaining).gt(0) ? inCur(remaining, "KHR") : "0")}
                </span>
              </div>
              {settle.s && dec(settle.s.change.amount).gt(0) && (
                <div className="mt-1 flex items-center justify-between">
                  <span>{t("change")}</span>
                  <span className="text-lg font-semibold tabular-nums" data-testid="change-preview">{fmt(settle.s.change.currency, settle.s.change.amount)}</span>
                </div>
              )}
              <div className="mt-2 grid gap-1.5">
                <span className="text-xs text-muted-foreground">{t("changeIn")}</span>
                <TogglePills className="grid grid-cols-2" itemClassName="h-12" value={changeCurrency} onValueChange={setChangeCurrency}
                  aria-label={t("changeIn")} options={currencies.map((c) => ({ value: c.code, label: c.code }))} />
              </div>
              {settle.error && <p className="mt-2 text-xs text-destructive">{settle.error}</p>}
            </div>
            <Button className="mt-2 h-14 text-base font-semibold shadow-sm" disabled={pending || !settle.s?.paid || (tenders.length === 0 && dec(total).gt(0))} onClick={complete}>
              {pending ? t("paying") : t("complete")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
