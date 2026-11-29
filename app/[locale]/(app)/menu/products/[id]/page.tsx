import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { BranchPricesCard, ComboCostCard, ProductImageCard } from "@/frontend/components/menu/product-extras";
import { ProductForm } from "@/frontend/components/menu/product-form";
import { getContext } from "@/backend/context";
import { NotFoundError } from "@/lib/errors";
import { canManageMenu, canViewMenu } from "@/backend/menu-access";
import { canSeeCost, getModifierGroup, getProduct, listMenuCategories, listModifierGroups, listRecipeItems, recipeItemIds } from "@/backend/queries/menu";
import { getStorage } from "@/backend/storage";
import type { Locale } from "next-intl";
import { setRequestLocale } from "next-intl/server";

export default async function ProductPage({ params }: PageProps<"/[locale]/menu/products/[id]">) {
  const { id, locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const ctx = await getContext();
  if (!canViewMenu(ctx)) return <AccessDenied permission="menu.view" />;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const product = await getProduct(ctx, id).catch((err) => {
    if (err instanceof NotFoundError) notFound();
    throw err;
  });
  const [categories, groups, items, attached] = await Promise.all([
    listMenuCategories(ctx, { includeInactive: true }), listModifierGroups(ctx), listRecipeItems(ctx, { includeItemIds: recipeItemIds(product.variants) }),
    Promise.all(product.modifierGroupIds.map((g) => getModifierGroup(ctx, g))),
  ]);
  const imageUrl = product.imageKey ? await getStorage().url(product.imageKey) : null;
  const canEdit = canManageMenu(ctx);
  const showCost = canSeeCost(ctx);
  const branch = ctx.access.get(ctx.branchId)!;
  return (
    <>
      <PageHeader title={product.name} description={showCost ? `Costs use average ingredient costs at ${branch.branchName}.` : undefined} />
      <div className="grid gap-4">
        <div className="grid gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
          <ProductImageCard productId={product.id} imageUrl={imageUrl} canEdit={canEdit} />
          <BranchPricesCard product={product} branchId={ctx.branchId} branchLabel={branch.branchName} canEdit={canEdit} />
        </div>
        {showCost && <ComboCostCard product={product} groups={attached.filter((g) => g.isActive)} />}
        {product.sourceItemId ? (
          // Item-managed (Sell on POS): price, unit and on/off live on the inventory item.
          <p className="rounded-lg border bg-card p-4 text-sm">
            This product is sold straight from an inventory item. Change its price, unit and whether it&apos;s on sale from{" "}
            <Link href={`/inventory/items/${product.sourceItemId}`} className="font-medium text-primary underline underline-offset-4">the item</Link>.
          </p>
        ) : (
          <ProductForm key={product.updatedAt.toISOString()} product={product} categories={categories} groups={groups} items={items} showCost={showCost} canEdit={canEdit} />
        )}
      </div>
    </>
  );
}
