import { notFound } from "next/navigation";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/frontend/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/frontend/components/ui/table";
import { getContext } from "@/backend/context";
import { NotFoundError } from "@/lib/errors";
import { paymentMethodLabel } from "@/lib/payment-method-label";
import { num, usd } from "@/lib/format";
import { hasPermission } from "@/backend/permissions";
import { getCustomer } from "@/backend/queries/customers";
import { getOpenShift, listRegisters } from "@/backend/queries/pos";
import { listPaymentMethods } from "@/backend/queries/purchasing";
import { ReceivePayment } from "./receive-payment";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export default async function CustomerPage({ params }: PageProps<"/[locale]/customers/[id]">) {
  const { id, locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("Customers");
  const ctx = await getContext();
  if (!hasPermission(ctx, ctx.branchId, "customers.manage") && !hasPermission(ctx, ctx.branchId, "ar.receive_payment")) return <AccessDenied permission="customers.manage" />;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const c = await getCustomer(ctx, id).catch((e) => { if (e instanceof NotFoundError) notFound(); throw e; });
  const canReceive = hasPermission(ctx, ctx.branchId, "ar.receive_payment");
  const [methods, registers] = canReceive ? await Promise.all([listPaymentMethods(ctx), listRegisters(ctx, ctx.branchId)]) : [[], []];
  const drawers = (await Promise.all(registers.map(async (r) => ((await getOpenShift(ctx, ctx.branchId, r.id)) ? { registerId: r.id, name: r.name } : null)))).filter((d) => d !== null);
  const methodLabels = await getTranslations("PaymentMethods");
  const summary = [
    c.phone ?? t("noPhone"),
    t("balance", { amount: usd(c.balance) }),
    c.creditLimit === null ? t("noAccount") : t("limit", { amount: usd(c.creditLimit) }),
    Number(c.credit) > 0 ? t("availableCredit", { amount: usd(c.credit) }) : null,
  ].filter(Boolean).join(" · ");
  const fmt = (d: Date | string | null) => (d ? new Date(d).toLocaleDateString("en-GB", { timeZone: "Asia/Phnom_Penh" }) : "—");
  return (
    <>
      <PageHeader title={c.name} description={summary}
        actions={canReceive && <ReceivePayment customerId={c.id} branchId={ctx.branchId} methods={methods.filter((m) => m.type !== "account").map((m) => ({ id: m.id, name: m.name, type: m.type }))} drawers={drawers} owes={c.balance} />} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>{t("openOrders")}</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow><TableHead>{t("order")}</TableHead><TableHead>{t("date")}</TableHead><TableHead className="text-right">{t("total")}</TableHead><TableHead className="text-right">{t("owes")}</TableHead></TableRow></TableHeader>
              <TableBody>
                {c.openOrders.length === 0 && <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">{t("nothingOwed")}</TableCell></TableRow>}
                {c.openOrders.map((o) => <TableRow key={o.id}><TableCell>{o.orderNo}</TableCell><TableCell>{fmt(o.paidAt)}</TableCell><TableCell className="text-right">{usd(o.total)}</TableCell><TableCell className="text-right font-medium">{usd(o.accountDue)}</TableCell></TableRow>)}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>{t("payments")}</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow><TableHead>{t("date")}</TableHead><TableHead>{t("method")}</TableHead><TableHead className="text-right">{t("amount")}</TableHead><TableHead className="text-right">USD</TableHead></TableRow></TableHeader>
              <TableBody>
                {c.payments.length === 0 && <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">{t("noPayments")}</TableCell></TableRow>}
                {c.payments.map((p) => <TableRow key={p.id}><TableCell>{fmt(p.paymentDate)}</TableCell><TableCell>{p.method ? paymentMethodLabel(p.method, methodLabels) : "—"}</TableCell><TableCell className="text-right">{p.currencyCode === "KHR" ? `${num(p.amount, 0)}៛` : usd(p.amount)}</TableCell><TableCell className="text-right">{usd(p.amountBase)}</TableCell></TableRow>)}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
