import { and, asc, eq, ne } from "drizzle-orm";
import { branches } from "@/backend/db/schema";
import { TransferEditor } from "@/frontend/components/inventory/transfer-editor";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { getContext } from "@/backend/context";
import { hasPermission } from "@/backend/permissions";
import { itemOptionsFor } from "@/backend/queries/inventory";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/inventory/transfers/new">) {
  const tr = await getTranslations({ locale: (await params).locale as Locale, namespace: "Inventory" });
  return { title: tr("newTransfer") };
}

export default async function NewTransferPage({ params }: PageProps<"/[locale]/inventory/transfers/new">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const tr = await getTranslations("Inventory");
  const ctx = await getContext();
  if (!hasPermission(ctx, ctx.branchId, "inventory.transfer")) return <AccessDenied permission="inventory.transfer" />;
  const [items, targets] = await Promise.all([
    itemOptionsFor(ctx),
    ctx.db.select({ id: branches.id, name: branches.name }).from(branches)
      .where(and(eq(branches.orgId, ctx.orgId), eq(branches.isActive, true), ne(branches.id, ctx.branchId))).orderBy(asc(branches.name)),
  ]);
  const branch = ctx.access.get(ctx.branchId)!;
  return (
    <>
      <PageHeader title={tr("newStockTransfer")} description={`${tr("from")} ${branch.branchCode} · ${branch.branchName}`} />
      {targets.length === 0
        ? <p className="text-sm text-muted-foreground">{tr("noBranch")}</p>
        : <div className="max-w-4xl"><TransferEditor fromBranchId={ctx.branchId} targets={targets} items={items} /></div>}
    </>
  );
}
