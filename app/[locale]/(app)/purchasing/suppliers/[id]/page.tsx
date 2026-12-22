import { paymentMethodLabel } from "@/lib/payment-method-label";
import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { Badge } from "@/frontend/components/ui/badge";
import { Button } from "@/frontend/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/frontend/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/frontend/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/frontend/components/ui/tabs";
import { getContext } from "@/backend/context";
import { todayLocal } from "@/lib/dates";
import { NotFoundError } from "@/lib/errors";
import { usd } from "@/lib/format";
import { hasPermission } from "@/backend/permissions";
import { getSupplier, supplierStatement } from "@/backend/queries/purchasing";
import { AllocateCredit, SupplierActions } from "./supplier-actions";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

const label = (n: number, p = "GR") => `${p}-${String(n).padStart(6, "0")}`;

export async function generateMetadata({ params }: PageProps<"/[locale]/purchasing/suppliers/[id]">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "PurchaseSuppliers" });
  return { title: t("suppliers") };
}

export default async function SupplierPage({ params }: PageProps<"/[locale]/purchasing/suppliers/[id]">) {
  const { id, locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("PurchaseSuppliers");
  const methods = await getTranslations("PaymentMethods");
  const ctx = await getContext();
  if (!hasPermission(ctx, ctx.branchId, "purchasing.view")) return <AccessDenied permission="purchasing.view" />;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const today = todayLocal();
  const s = await getSupplier(ctx, id, today).catch((err) => {
    if (err instanceof NotFoundError) notFound();
    throw err;
  });
  const statement = await supplierStatement(ctx, { supplierId: id, branchId: ctx.branchId });
  function statementDescription(row: (typeof statement.rows)[number]) {
    const { kind, description } = row;
    switch (kind) {
      case "receipt":
        return description.replace(/^Direct purchase|^Invoice/, (label) => t(label === "Invoice" ? "invoice" : "directPurchase"));
      case "return":
        return t("returnReason", { reason: description.replace(/^Return: /, "") });
      case "refund":
        return t("refundReceived");
      case "return_credit":
        return description.replace(/^Return credit$/, t("returnCredit"));
      case "payment":
        return description.replace(/^Payment$/, t("payment"));
    }
  }
  const canPay = hasPermission(ctx, ctx.branchId, "purchasing.pay");
  const canEdit = canPay || hasPermission(ctx, ctx.branchId, "purchasing.receive");
  const branch = ctx.access.get(ctx.branchId)!;
  const buckets: [string, string][] = [[t("current"), s.aging.current], ["1–30", s.aging.d1_30], ["31–60", s.aging.d31_60], ["61–90", s.aging.d61_90], ["90+", s.aging.d90_plus]];

  return (
    <>
      <PageHeader
        title={s.name}
        description={[s.contactName, s.phone, s.email, t("termsPeriod", { count: s.paymentTermsDays })].filter(Boolean).join(" · ")}
        actions={
          <div className="flex flex-wrap gap-2">
            {!s.isActive && <Badge variant="outline">{t("inactive")}</Badge>}
            {canPay && <Button asChild><Link href={`/purchasing/payments/new?supplier=${s.id}`}>{t("recordPayment")}</Link></Button>}
            {hasPermission(ctx, ctx.branchId, "purchasing.receive") && <Button asChild variant="outline"><Link href={`/purchasing/receipts/new?type=credit&supplier=${s.id}`}>{t("newReceipt")}</Link></Button>}
            {canEdit && <SupplierActions supplier={{ id: s.id, isActive: s.isActive, name: s.name, contactName: s.contactName ?? "", phone: s.phone ?? "", email: s.email ?? "", address: s.address ?? "", paymentTermsDays: s.paymentTermsDays, note: s.note ?? "" }} />}
          </div>
        }
      />
      <div className="mb-6 grid max-w-5xl gap-4 sm:grid-cols-3">
        <Card><CardHeader><CardTitle className="text-sm font-medium text-muted-foreground">{t("owedAt", { branch: branch.branchCode })}</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{usd(s.owed)}</CardContent></Card>
        <Card><CardHeader><CardTitle className="text-sm font-medium text-muted-foreground">{t("unused")}</CardTitle></CardHeader><CardContent className="text-2xl font-semibold">{usd(s.creditBalance)}</CardContent></Card>
        <Card>
          <CardHeader><CardTitle className="text-sm font-medium text-muted-foreground">{t("agingDays")}</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-5 gap-1 text-center text-xs">
            {buckets.map(([k, v]) => <div key={k}><div className="text-muted-foreground">{k}</div><div className="font-medium">{usd(v, 0)}</div></div>)}
          </CardContent>
        </Card>
      </div>
      <Tabs defaultValue="open" className="max-w-5xl">
        <TabsList>
          <TabsTrigger value="open">{t("openInvoices", { count: s.openReceipts.length })}</TabsTrigger>
          <TabsTrigger value="payments">{t("payments")}</TabsTrigger>
          <TabsTrigger value="statement">{t("statement")}</TabsTrigger>
        </TabsList>
        <TabsContent value="open">
          <div className="rounded-md border">
            <Table>
              <TableHeader><TableRow><TableHead>{t("receipt")}</TableHead><TableHead>{t("invoiceNo")}</TableHead><TableHead>{t("date")}</TableHead><TableHead>{t("due")}</TableHead><TableHead className="text-right">{t("total")}</TableHead><TableHead className="text-right">{t("dueNow")}</TableHead></TableRow></TableHeader>
              <TableBody>
                {s.openReceipts.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell><Link className="hover:underline" href={`/purchasing/receipts/${r.id}`}>{label(r.number)}</Link></TableCell>
                    <TableCell>{r.supplierInvoiceNo ?? "—"}</TableCell>
                    <TableCell>{r.receiptDate}</TableCell>
                    <TableCell className={r.dueDate && r.dueDate < today ? "text-destructive" : undefined}>{r.dueDate ?? "—"}</TableCell>
                    <TableCell className="text-right">{usd(r.total)}</TableCell>
                    <TableCell className="text-right">{usd(r.amountDue)}</TableCell>
                  </TableRow>
                ))}
                {s.openReceipts.length === 0 && <TableRow><TableCell colSpan={6} className="py-6 text-center text-muted-foreground">{t("noneOwed")}</TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
        <TabsContent value="payments">
          <div className="rounded-md border">
            <Table>
              <TableHeader><TableRow><TableHead>{t("number")}</TableHead><TableHead>{t("date")}</TableHead><TableHead>{t("type")}</TableHead><TableHead>{t("method")}</TableHead><TableHead className="text-right">{t("amount")}</TableHead><TableHead className="text-right">{t("inUsd")}</TableHead><TableHead className="text-right">{t("unallocated")}</TableHead><TableHead /></TableRow></TableHeader>
              <TableBody>
                {s.payments.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>{label(p.number, "PAY")}</TableCell>
                    <TableCell>{p.paymentDate}</TableCell>
                    <TableCell>{p.kind === "return_credit" ? t("returnCredit") : t("payment")}</TableCell>
                    <TableCell>{p.method ? paymentMethodLabel(p.method, methods) : "—"}</TableCell>
                    <TableCell className="text-right">{p.currencyCode === "USD" ? usd(p.amount) : `${Number(p.amount).toLocaleString()} ${p.currencyCode}`}</TableCell>
                    <TableCell className="text-right">{usd(p.amountBase)}</TableCell>
                    <TableCell className="text-right">{Number(p.unallocatedBase) > 0 ? usd(p.unallocatedBase) : "—"}</TableCell>
                    <TableCell className="text-right">{canPay && Number(p.unallocatedBase) > 0 && s.openReceipts.length > 0 && <AllocateCredit paymentId={p.id} unallocated={p.unallocatedBase} open={s.openReceipts} />}</TableCell>
                  </TableRow>
                ))}
                {s.payments.length === 0 && <TableRow><TableCell colSpan={8} className="py-6 text-center text-muted-foreground">{t("noPayments")}</TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
        <TabsContent value="statement">
          <div className="rounded-md border">
            <Table>
              <TableHeader><TableRow><TableHead>{t("date")}</TableHead><TableHead>{t("ref")}</TableHead><TableHead>{t("description")}</TableHead><TableHead className="text-right">{t("charges")}</TableHead><TableHead className="text-right">{t("paymentsCredits")}</TableHead><TableHead className="text-right">{t("balance")}</TableHead></TableRow></TableHeader>
              <TableBody>
                {statement.rows.map((r, i) => (
                  <TableRow key={i}>
                    <TableCell>{r.date}</TableCell><TableCell>{r.ref}</TableCell><TableCell>{statementDescription(r)}</TableCell>
                    <TableCell className="text-right">{r.debit ? usd(r.debit) : ""}</TableCell>
                    <TableCell className="text-right">{r.credit ? usd(r.credit) : ""}</TableCell>
                    <TableCell className="text-right font-medium">{usd(r.balance)}</TableCell>
                  </TableRow>
                ))}
                {statement.rows.length === 0 && <TableRow><TableCell colSpan={6} className="py-6 text-center text-muted-foreground">{t("noActivity")}</TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>
    </>
  );
}
