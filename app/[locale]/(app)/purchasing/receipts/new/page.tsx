import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { ReceiptEditor } from "@/frontend/components/purchasing/receipt-editor";
import { getContext } from "@/backend/context";
import { todayLocal } from "@/lib/dates";
import { currentRate, getOpenShift, listRegisters } from "@/backend/queries/pos";
import { hasPermission } from "@/backend/permissions";
import { listPaymentMethods, listPurchasableItems, listSupplierOptions } from "@/backend/queries/purchasing";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/purchasing/receipts/new">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "PurchaseReceipts" });
  return { title: t("newTitle") };
}

export default async function NewReceiptPage({ params, searchParams }: PageProps<"/[locale]/purchasing/receipts/new">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("PurchaseReceipts");
  const ctx = await getContext();
  const sp = await searchParams;
  const type = sp.type === "direct" ? "direct" : "credit";
  const perm = type === "direct" ? "purchasing.direct" : "purchasing.receive";
  if (!hasPermission(ctx, ctx.branchId, perm)) return <AccessDenied permission={perm} />;
  const [items, suppliers, methods, registers, rate] = await Promise.all([
    listPurchasableItems(ctx), listSupplierOptions(ctx), listPaymentMethods(ctx), listRegisters(ctx, ctx.branchId), currentRate(ctx, ctx.branchId, "KHR"),
  ]);
  const drawers = (await Promise.all(registers.map(async (r) => ((await getOpenShift(ctx, ctx.branchId, r.id)) ? { registerId: r.id, name: r.name } : null)))).filter((d) => d !== null);
  const branch = ctx.access.get(ctx.branchId)!;
  const preset = typeof sp.supplier === "string" && suppliers.some((s) => s.id === sp.supplier) ? sp.supplier : undefined;
  return (
    <>
      <PageHeader
        title={type === "direct" ? t("quickTitle") : t("newTitle")}
        description={type === "direct" ? t("directHelp", { branch: `${branch.branchCode} · ${branch.branchName}` }) : t("creditHelp", { branch: `${branch.branchCode} · ${branch.branchName}` })}
      />
      <ReceiptEditor
        type={type}
        branchId={ctx.branchId}
        items={items}
        suppliers={suppliers.map((s) => ({ id: s.id, name: s.name, paymentTermsDays: s.paymentTermsDays }))}
        methods={methods.filter((m) => m.type !== "account").map((m) => ({ id: m.id, name: m.name, type: m.type }))}
        drawers={drawers}
        presetRegisterId={typeof sp.register === "string" ? sp.register : undefined}
        branchRate={rate}
        today={todayLocal()}
        presetSupplierId={preset}
      />
    </>
  );
}
