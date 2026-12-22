import { Plus } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { Button } from "@/frontend/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/frontend/components/ui/table";
import { getContext } from "@/backend/context";
import { paymentMethodLabel } from "@/lib/payment-method-label";
import { usd } from "@/lib/format";
import { hasPermission } from "@/backend/permissions";
import { listPayments } from "@/backend/queries/purchasing";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/purchasing/payments">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "PurchasePayments" });
  return { title: t("payments") };
}

export default async function PaymentsPage({ params }: PageProps<"/[locale]/purchasing/payments">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("PurchasePayments");
  const ctx = await getContext();
  if (!hasPermission(ctx, ctx.branchId, "purchasing.pay") && !hasPermission(ctx, ctx.branchId, "purchasing.view")) {
    return <AccessDenied permission="purchasing.view" />;
  }
  const methods = await getTranslations("PaymentMethods");
  const rows = await listPayments(ctx, ctx.branchId);
  return (
    <>
      <PageHeader title={t("payments")} description={t("paymentHelp")}
        actions={hasPermission(ctx, ctx.branchId, "purchasing.pay") ? <Button asChild><Link href="/purchasing/payments/new"><Plus /> {t("record")}</Link></Button> : undefined} />
      <div className="rounded-md border">
        <Table>
          <TableHeader><TableRow><TableHead>{t("number")}</TableHead><TableHead>{t("date")}</TableHead><TableHead>{t("supplier")}</TableHead><TableHead>{t("type")}</TableHead><TableHead>{t("method")}</TableHead><TableHead className="text-right">{t("amount")}</TableHead><TableHead className="text-right">{t("inUsd")}</TableHead><TableHead className="text-right">{t("unallocated")}</TableHead><TableHead>{t("referenceNote")}</TableHead></TableRow></TableHeader>
          <TableBody>
            {rows.map((p) => (
              <TableRow key={p.id}>
                <TableCell>PAY-{String(p.number).padStart(6, "0")}</TableCell>
                <TableCell>{p.paymentDate}</TableCell>
                <TableCell>{p.supplierId ? <Link className="hover:underline" href={`/purchasing/suppliers/${p.supplierId}`}>{p.supplierName}</Link> : "—"}</TableCell>
                <TableCell>{p.kind === "return_credit" ? t("returnCredit") : t("payment")}</TableCell>
                <TableCell>{p.method ? paymentMethodLabel(p.method, methods) : "—"}</TableCell>
                <TableCell className="text-right">{p.currencyCode === "USD" ? usd(p.amount) : `${Number(p.amount).toLocaleString()} ${p.currencyCode}`}</TableCell>
                <TableCell className="text-right">{usd(p.amountBase)}</TableCell>
                <TableCell className="text-right">{Number(p.unallocatedBase) > 0 ? usd(p.unallocatedBase) : "—"}</TableCell>
                <TableCell className="max-w-56 truncate text-sm text-muted-foreground">{[p.reference, p.note].filter(Boolean).join(" · ") || "—"}</TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && <TableRow><TableCell colSpan={9} className="py-8 text-center text-muted-foreground">{t("empty")}</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
