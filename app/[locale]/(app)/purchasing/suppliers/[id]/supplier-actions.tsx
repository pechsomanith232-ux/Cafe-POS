"use client";

import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { allocateSupplierCreditAction, updateSupplierAction } from "@/app/[locale]/(app)/purchasing/actions";
import { SupplierDialog, type SupplierFormValue } from "@/frontend/components/purchasing/supplier-dialog";
import { Button } from "@/frontend/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/frontend/components/ui/dialog";
import { Input } from "@/frontend/components/ui/input";
import { autoAllocate } from "@/lib/domain/allocation";
import { dec, sum } from "@/lib/domain/money";
import { usd } from "@/lib/format";
import type { OpenReceipt } from "@/backend/queries/purchasing";

export function SupplierActions({ supplier }: { supplier: SupplierFormValue }) {
  const t = useTranslations("PurchaseSuppliers");
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();
  return (
    <>
      <Button variant="outline" onClick={() => setEditing(true)}>{t("edit")}</Button>
      <Button
        variant="ghost"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await updateSupplierAction(supplier.id, { ...supplier, isActive: !supplier.isActive });
            if (r.ok) { toast.success(supplier.isActive ? t("deactivated") : t("activated")); router.refresh(); } else toast.error(r.error);
          })
        }
      >
        {supplier.isActive ? t("deactivate") : t("activate")}
      </Button>
      {editing && <SupplierDialog supplier={supplier} onClose={() => setEditing(false)} />}
    </>
  );
}

export function AllocateCredit({ paymentId, unallocated, open }: { paymentId: string; unallocated: string; open: OpenReceipt[] }) {
  const t = useTranslations("PurchaseSuppliers");
  const router = useRouter();
  const [show, setShow] = useState(false);
  const initial = () => Object.fromEntries(autoAllocate(unallocated, open.map((r) => ({ receiptId: r.id, amountDue: r.amountDue }))).allocations.map((a) => [a.receiptId, String(Number(a.amount))]));
  const [amounts, setAmounts] = useState<Record<string, string>>(initial);
  const [pending, start] = useTransition();
  const total = sum(Object.values(amounts).filter((v) => /^\d+(\.\d+)?$/.test(v)));
  return (
    <>
      <Button size="sm" variant="outline" onClick={() => { setAmounts(initial()); setShow(true); }}>{t("applyCredit")}</Button>
      <Dialog open={show} onOpenChange={setShow}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("applyUnused")}</DialogTitle>
            <DialogDescription>{t("allocationHelp", { amount: usd(unallocated) })}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            {open.map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-2 text-sm">
                <span>{t("receiptDue", { ref: `GR-${String(r.number).padStart(6, "0")}`, amount: usd(r.amountDue) })}</span>
                <Input className="w-28" inputMode="decimal" value={amounts[r.id] ?? ""} onChange={(e) => setAmounts((a) => ({ ...a, [r.id]: e.target.value }))} aria-label={t("applyTo", { ref: `GR-${r.number}` })} />
              </div>
            ))}
          </div>
          <DialogFooter>
            <span className={`mr-auto text-sm ${total.gt(unallocated) ? "text-destructive" : "text-muted-foreground"}`}>{t("applying", { amount: usd(total.toFixed(2)) })}</span>
            <Button
              disabled={pending || total.lte(0) || total.gt(unallocated)}
              onClick={() =>
                start(async () => {
                  const allocations = Object.entries(amounts).filter(([, v]) => /^\d+(\.\d+)?$/.test(v) && dec(v).gt(0)).map(([receiptId, amount]) => ({ receiptId, amount }));
                  const r = await allocateSupplierCreditAction(paymentId, allocations);
                  if (r.ok) { toast.success(t("creditApplied")); setShow(false); router.refresh(); } else toast.error(r.error);
                })
              }
            >
              {t("apply")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
