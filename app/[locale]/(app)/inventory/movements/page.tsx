import { Link } from "@/i18n/navigation";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { Button } from "@/frontend/components/ui/button";
import { getContext } from "@/backend/context";
import { MOVEMENT_TYPES } from "@/lib/domain/wac";
import { hasPermission } from "@/backend/permissions";
import { listItemOptions, listMovements } from "@/backend/queries/inventory";
import { MovementsTable } from "./movements-table";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/inventory/movements">) {
  const tr = await getTranslations({ locale: (await params).locale as Locale, namespace: "Inventory" });
  return { title: tr("movements") };
}
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f-]{36}$/i;

export default async function MovementsPage({ params, searchParams }: PageProps<"/[locale]/inventory/movements">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const tr = await getTranslations("Inventory");
  const ctx = await getContext();
  if (!hasPermission(ctx, ctx.branchId, "inventory.view")) return <AccessDenied permission="inventory.view" />;
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
  const filters = {
    itemId: UUID.test(one(sp.item) ?? "") ? one(sp.item) : undefined,
    type: (MOVEMENT_TYPES as readonly string[]).includes(one(sp.type) ?? "") ? one(sp.type) : undefined,
    from: DATE.test(one(sp.from) ?? "") ? one(sp.from) : undefined,
    to: DATE.test(one(sp.to) ?? "") ? one(sp.to) : undefined,
    page: Number(one(sp.page)) || 1,
  };
  const [{ rows, page, hasMore }, itemOptions] = await Promise.all([
    listMovements(ctx, { branchId: ctx.branchId, ...filters }),
    listItemOptions(ctx),
  ]);
  const href = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries({ item: filters.itemId, type: filters.type, from: filters.from, to: filters.to })) if (v) q.set(k, v);
    q.set("page", String(p));
    return `/inventory/movements?${q}`;
  };
  return (
    <>
      <PageHeader title={tr("movements")} description={tr("movementHelp")} />
      <MovementsTable
        rows={rows}
        items={itemOptions.map((i) => ({ id: i.id, name: i.name }))}
        filters={filters}
        showCost={hasPermission(ctx, ctx.branchId, "inventory.view_cost")}
      />
      <div className="mt-4 flex justify-between">
        {page > 1 ? <Button asChild variant="outline"><Link href={href(page - 1)}>{tr("newer")}</Link></Button> : <span />}
        {hasMore && <Button asChild variant="outline"><Link href={href(page + 1)}>{tr("older")}</Link></Button>}
      </div>
    </>
  );
}
