import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { AdjustmentEditor } from "@/frontend/components/inventory/adjustment-editor";
import { getContext } from "@/backend/context";
import { hasPermission } from "@/backend/permissions";
import { listItemOptions } from "@/backend/queries/inventory";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/inventory/adjustments/new">) {
  const tr = await getTranslations({ locale: (await params).locale as Locale, namespace: "Inventory" });
  return { title: tr("newAdjustment") };
}

export default async function NewAdjustmentPage({ params }: PageProps<"/[locale]/inventory/adjustments/new">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const tr = await getTranslations("Inventory");
  const ctx = await getContext();
  if (!hasPermission(ctx, ctx.branchId, "inventory.adjust")) return <AccessDenied permission="inventory.adjust" />;
  const items = await listItemOptions(ctx);
  const branch = ctx.access.get(ctx.branchId)!;
  return (
    <>
      <PageHeader title={tr("newStockAdjustment")} description={`${branch.branchCode} · ${branch.branchName}`} />
      <div className="max-w-5xl"><AdjustmentEditor branchId={ctx.branchId} items={items} /></div>
    </>
  );
}
