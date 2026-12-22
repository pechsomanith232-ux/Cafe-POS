import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { getContext } from "@/backend/context";
import { todayLocal } from "@/lib/dates";
import { hasPermission } from "@/backend/permissions";
import { listPaymentMethods, listSupplierOptions } from "@/backend/queries/purchasing";
import { PaymentForm } from "./payment-form";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/purchasing/payments/new">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "PurchasePayments" });
  return { title: t("recordSupplier") };
}

export default async function NewPaymentPage({ params, searchParams }: PageProps<"/[locale]/purchasing/payments/new">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("PurchasePayments");
  const ctx = await getContext();
  if (!hasPermission(ctx, ctx.branchId, "purchasing.pay")) {
    return <AccessDenied permission="purchasing.pay" />;
  }
  const sp = await searchParams;
  const [suppliers, methods] = await Promise.all([listSupplierOptions(ctx), listPaymentMethods(ctx)]);
  const preset = typeof sp.supplier === "string" && suppliers.some((s) => s.id === sp.supplier) ? sp.supplier : "";
  return (
    <>
      <PageHeader title={t("recordSupplier")} description={t("recordHelp")} />
      <PaymentForm branchId={ctx.branchId} suppliers={suppliers.map((s) => ({ id: s.id, name: s.name, owed: s.owed ?? "0" }))} methods={methods.map((m) => ({ id: m.id, name: m.name }))} today={todayLocal()} presetSupplierId={preset} />
    </>
  );
}
