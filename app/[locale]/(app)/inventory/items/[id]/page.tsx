import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { ItemForm } from "@/frontend/components/inventory/item-form";
import { Button } from "@/frontend/components/ui/button";
import { getContext } from "@/backend/context";
import { NotFoundError } from "@/lib/errors";
import { hasPermission } from "@/backend/permissions";
import { getItem, listCategories } from "@/backend/queries/inventory";
import { getItemSale, listMenuCategories } from "@/backend/queries/menu";
import { ItemSaleCard } from "@/frontend/components/inventory/item-sale-card";
import { BranchStock } from "./branch-stock";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export default async function ItemPage({ params }: PageProps<"/[locale]/inventory/items/[id]">) {
  const { id, locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const tr = await getTranslations("Inventory");
  const ctx = await getContext();
  if (!hasPermission(ctx, ctx.branchId, "inventory.view")) return <AccessDenied permission="inventory.view" />;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const item = await getItem(ctx, id).catch((err) => {
    if (err instanceof NotFoundError) notFound();
    throw err;
  });
  const canManage = hasPermission(ctx, ctx.branchId, "inventory.manage_items");
  const categories = (await listCategories(ctx)).filter((c) => c.isActive || c.id === item.categoryId);
  // Sell on POS sets a menu price, so it needs menu.manage.
  const canSell = hasPermission(ctx, ctx.branchId, "menu.manage");
  const [sale, menuCategories] = canSell ? await Promise.all([getItemSale(ctx, item.id), listMenuCategories(ctx)]) : [null, []];

  return (
    <>
      <PageHeader
        title={item.name}
        description={tr("kept", { unit: item.baseUnit }) + (item.sku ? ` · SKU ${item.sku}` : "")}
        actions={<Button asChild variant="outline"><Link href={`/inventory/movements?item=${item.id}`}>{tr("history")}</Link></Button>}
      />
      <div className="grid max-w-5xl gap-6">
        <BranchStock item={item} />
        {canManage ? (
          <ItemForm
            item={{
              id: item.id,
              isActive: item.isActive,
              name: item.name,
              sku: item.sku ?? "",
              categoryId: item.categoryId,
              baseUnitCode: item.baseUnit as "ml",
              itemType: item.itemType as "ingredient",
              units: item.units.map((u) => ({
                id: u.id,
                name: u.name,
                factor: String(Number(u.factorToBase)),
                isPurchaseDefault: u.isPurchaseDefault,
                isCountDefault: u.isCountDefault,
              })),
            }}
            categories={categories}
            baseUnitLocked={item.hasMovements}
          />
        ) : null}
        {canSell && (
          <ItemSaleCard
            itemId={item.id}
            sale={sale}
            categories={menuCategories.map((c) => ({ id: c.id, name: c.name }))}
            unitOptions={item.unitOptions.map((u) => ({ key: u.key, label: u.label }))}
          />
        )}
      </div>
    </>
  );
}
