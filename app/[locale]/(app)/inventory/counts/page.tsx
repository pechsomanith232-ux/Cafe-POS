import { Link } from "@/i18n/navigation";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { Badge } from "@/frontend/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/frontend/components/ui/table";
import { getContext } from "@/backend/context";
import { fmtDateTime } from "@/lib/format";
import { hasPermission } from "@/backend/permissions";
import { listCategories, listCounts } from "@/backend/queries/inventory";
import { StartCount } from "./start-count";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/inventory/counts">) {
  const tr = await getTranslations({ locale: (await params).locale as Locale, namespace: "Inventory" });
  return { title: tr("counts") };
}

export default async function CountsPage({ params }: PageProps<"/[locale]/inventory/counts">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const tr = await getTranslations("Inventory");
  const ctx = await getContext();
  if (!hasPermission(ctx, ctx.branchId, "inventory.count")) return <AccessDenied permission="inventory.count" />;
  const [rows, categories] = await Promise.all([listCounts(ctx, ctx.branchId), listCategories(ctx)]);
  return (
    <>
      <PageHeader
        title={tr("counts")}
        description={tr("countHelp")}
        actions={<StartCount branchId={ctx.branchId} categories={categories.filter((c) => c.isActive).map((c) => ({ id: c.id, name: c.name }))} />}
      />
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{tr("started")}</TableHead>
              <TableHead>{tr("scope")}</TableHead>
              <TableHead>{tr("counted")}</TableHead>
              <TableHead>{tr("by")}</TableHead>
              <TableHead>{tr("status")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((c) => (
              <TableRow key={c.id}>
                <TableCell><Link className="hover:underline" href={`/inventory/counts/${c.id}`}>{fmtDateTime(c.createdAt)}</Link></TableCell>
                <TableCell>{c.categoryName ?? tr("allItems")}</TableCell>
                <TableCell>{c.counted} / {c.lines}</TableCell>
                <TableCell>{c.createdByName ?? "—"}</TableCell>
                <TableCell><Badge variant={c.status === "draft" ? "outline" : "secondary"}>{({ draft: tr("inProgress"), posted: tr("posted"), cancelled: tr("cancelled") })[c.status] ?? c.status}</Badge></TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">{tr("noCounts")}</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
