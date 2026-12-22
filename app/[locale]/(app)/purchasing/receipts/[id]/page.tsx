import { paymentMethodLabel } from "@/lib/payment-method-label";
import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { ReceiptEditor } from "@/frontend/components/purchasing/receipt-editor";
import { Badge } from "@/frontend/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/frontend/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/frontend/components/ui/table";
import { getContext } from "@/backend/context";
import { todayLocal } from "@/lib/dates";
import { dec } from "@/lib/domain/money";
import { NotFoundError } from "@/lib/errors";
import { num, usd } from "@/lib/format";
import { ForbiddenError, hasPermission } from "@/backend/permissions";
import { getReceipt, listPaymentMethods, listPurchasableItems, listSupplierOptions } from "@/backend/queries/purchasing";
import { ReturnDialog } from "./return-dialog";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

const label = (n: number) => `GR-${String(n).padStart(6, "0")}`;

export default async function ReceiptPage({ params }: PageProps<"/[locale]/purchasing/receipts/[id]">) {
  const { id, locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("PurchaseReceipts");
  const methodsT = await getTranslations("PaymentMethods");
  const ctx = await getContext();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const r = await getReceipt(ctx, id).catch((err) => {
    if (err instanceof NotFoundError) notFound();
    if (err instanceof ForbiddenError) return null;
    throw err;
  });
  if (!r) return <AccessDenied permission="purchasing.view" />;
  const perm = r.purchaseType === "direct" ? "purchasing.direct" : "purchasing.receive";
  const canEdit = hasPermission(ctx, r.branchId, perm);
  const methods = await listPaymentMethods(ctx, r.branchId);

  if (r.status === "draft" && canEdit) {
    const [items, suppliers] = await Promise.all([listPurchasableItems(ctx), listSupplierOptions(ctx)]);
    return (
      <>
        <PageHeader title={t("draftNumber", { number: label(r.number) })} description={t("draftHelp")} />
        <ReceiptEditor
          type={r.purchaseType as "credit" | "direct"}
          branchId={r.branchId}
          items={items}
          suppliers={suppliers.map((s) => ({ id: s.id, name: s.name, paymentTermsDays: s.paymentTermsDays }))}
          methods={methods.filter((m) => m.type !== "account").map((m) => ({ id: m.id, name: m.name, type: m.type }))}
          today={todayLocal()}
          draft={{
            id: r.id, supplierId: r.supplierId, supplierNameText: r.supplierNameText, supplierInvoiceNo: r.supplierInvoiceNo,
            receiptDate: r.receiptDate, paymentTermsDays: r.paymentTermsDays, note: r.note,
            lines: r.lines.map((l) => {
              const opt = items.find((i) => i.id === l.itemId)?.unitOptions.find((u) => u.label === l.unitLabel);
              // Unit renamed since: fall back to the base unit with the stored base quantity and cost per base unit.
              return opt
                ? { itemId: l.itemId, unitKey: opt.key, qty: num(l.qtyEntered).replace(/,/g, ""), unitCost: String(Number(l.unitCostEntered)) }
                : { itemId: l.itemId, unitKey: "base", qty: l.qtyBase, unitCost: dec(l.lineTotal).div(l.qtyBase).toDecimalPlaces(6).toString() };
            }),
            extraCosts: r.extraCosts.map((e) => ({ description: e.description, amount: String(Number(e.amount)) })),
          }}
        />
      </>
    );
  }

  const supplier = r.supplierName ?? r.supplierNameText ?? "—";
  return (
    <>
      <PageHeader
        title={`${label(r.number)} · ${supplier}`}
        description={`${r.purchaseType === "direct" ? t("directPurchase") : t("creditPurchase")} · ${r.receiptDate}${r.supplierInvoiceNo ? ` · ${t("invoiceNumber", { number: r.supplierInvoiceNo })}` : ""}${r.dueDate ? ` · ${t("dueOn", { date: r.dueDate })}` : ""}`}
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{r.status === "posted" ? t("posted") : r.status}</Badge>
            {r.status === "posted" && <Badge variant={r.paymentStatus === "paid" ? "secondary" : "default"}>{r.paymentStatus === "paid" ? t("paid") : t("dueSum", { amount: usd(r.amountDue) })}</Badge>}
            {r.status === "posted" && canEdit && <ReturnDialog receipt={r} methods={methods.filter((m) => m.type !== "account").map((m) => ({ id: m.id, name: m.name, type: m.type }))} today={todayLocal()} />}
            {r.supplierId && <Link className="text-sm underline" href={`/purchasing/suppliers/${r.supplierId}`}>{t("supplier")}</Link>}
          </div>
        }
      />
      <div className="grid max-w-5xl gap-4">
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow><TableHead>{t("item")}</TableHead><TableHead className="text-right">{t("qty")}</TableHead><TableHead className="text-right">{t("unitCost")}</TableHead><TableHead className="text-right">{t("line")}</TableHead><TableHead className="text-right">{t("extra")}</TableHead><TableHead className="text-right">{t("landed")}</TableHead><TableHead className="text-right">{t("landedUnit")}</TableHead><TableHead className="text-right">{t("returned")}</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {r.lines.map((l) => (
                <TableRow key={l.id}>
                  <TableCell>{l.itemName}</TableCell>
                  <TableCell className="text-right">{num(l.qtyEntered)} {l.unitLabel}<span className="block text-xs text-muted-foreground">{num(l.qtyBase)} {l.baseUnit}</span></TableCell>
                  <TableCell className="text-right">{usd(l.unitCostEntered, 4)}</TableCell>
                  <TableCell className="text-right">{usd(l.lineTotal)}</TableCell>
                  <TableCell className="text-right">{usd(l.allocatedExtra)}</TableCell>
                  <TableCell className="text-right">{usd(l.landedTotal)}</TableCell>
                  <TableCell className="text-right">{usd(l.landedUnitCostBase, 6)} / {l.baseUnit}</TableCell>
                  <TableCell className="text-right">{Number(l.returnedQty) > 0 ? `${num(l.returnedQty)} ${l.unitLabel}` : "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>{t("totals")}</CardTitle></CardHeader>
            <CardContent className="grid gap-1 text-sm">
              <div className="flex justify-between"><span>{t("items")}</span><span>{usd(r.subtotal)}</span></div>
              {r.extraCosts.map((e) => <div key={e.id} className="flex justify-between"><span>{e.description}</span><span>{usd(e.amount)}</span></div>)}
              <div className="flex justify-between font-semibold"><span>{t("total")}</span><span>{usd(r.total)}</span></div>
              {Number(r.returnedTotal) > 0 && <div className="flex justify-between"><span>{t("returned")}</span><span>{usd(r.returnedTotal)}</span></div>}
              <div className="flex justify-between"><span>{t("paidCredited")}</span><span>{usd(r.amountPaid)}</span></div>
              <div className="flex justify-between font-medium"><span>{t("stillDue")}</span><span>{usd(r.amountDue)}</span></div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>{t("paymentsReturns")}</CardTitle></CardHeader>
            <CardContent className="grid gap-1 text-sm">
              {r.allocations.map((a) => (
                <div key={a.id} className="flex justify-between">
                  <span>{a.paymentDate} · {a.kind === "return_credit" ? t("returnCredit") : (a.method ? paymentMethodLabel(a.method, methodsT) : t("payment"))}{a.currencyCode !== "USD" ? ` (${Number(a.amount).toLocaleString()} ${a.currencyCode})` : ""}</span>
                  <span>{usd(a.amountBase)}</span>
                </div>
              ))}
              {r.returns.map((x) => (
                <div key={x.id} className="flex justify-between text-muted-foreground">
                  <span>{t("returnNumber", { number: x.number })} · {x.returnDate} · {x.reason}{x.refundAmount ? t("refunded") : ""}</span><span>−{usd(x.total)}</span>
                </div>
              ))}
              {r.allocations.length === 0 && r.returns.length === 0 && <p className="text-muted-foreground">{t("nothing")}</p>}
            </CardContent>
          </Card>
        </div>
        {r.note && <p className="text-sm text-muted-foreground">{t("note")} · {r.note}</p>}
      </div>
    </>
  );
}
