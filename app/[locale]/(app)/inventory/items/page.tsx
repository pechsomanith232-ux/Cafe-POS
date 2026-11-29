import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { getContext } from "@/backend/context";
import { hasPermission } from "@/backend/permissions";
import { listCategories, listItems } from "@/backend/queries/inventory";
import { ItemsTable } from "./items-table";
import type { Locale } from "next-intl";
import { setRequestLocale } from "next-intl/server";

export const metadata = { title: "Items & stock · Café POS" };

export default async function ItemsPage({ params, searchParams }: PageProps<"/[locale]/inventory/items">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const ctx = await getContext();
  if (!hasPermission(ctx, ctx.branchId, "inventory.view")) return <AccessDenied permission="inventory.view" />;
  const sp = await searchParams;
  const lowOnly = sp.filter === "low";
  const showInactive = sp.show === "all";
  const [items, categories] = await Promise.all([
    listItems(ctx, { branchId: ctx.branchId, lowOnly, includeInactive: showInactive }),
    listCategories(ctx),
  ]);
  const branch = ctx.access.get(ctx.branchId)!;
  return (
    <>
      <PageHeader title="Items & stock" description={`Stock on hand at ${branch.branchCode} · ${branch.branchName}`} />
      <ItemsTable
        items={items}
        categories={categories.map((c) => ({ id: c.id, name: c.name, isActive: c.isActive }))}
        lowOnly={lowOnly}
        showInactive={showInactive}
        canManage={hasPermission(ctx, ctx.branchId, "inventory.manage_items")}
        canSeeCost={hasPermission(ctx, ctx.branchId, "inventory.view_cost")}
      />
    </>
  );
}
