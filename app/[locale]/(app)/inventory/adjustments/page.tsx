import type { ADJUSTMENT_REASONS } from "@/lib/validators/inventory";
type AdjustmentReason = typeof ADJUSTMENT_REASONS[number];
import { Plus } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { Badge } from "@/frontend/components/ui/badge";
import { Button } from "@/frontend/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/frontend/components/ui/table";
import { getContext } from "@/backend/context";
import { fmtDateTime } from "@/lib/format";
import { hasPermission } from "@/backend/permissions";
import { listAdjustments } from "@/backend/queries/inventory";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/inventory/adjustments">) {
  const tr = await getTranslations({ locale: (await params).locale as Locale, namespace: "Inventory" });
  return { title: tr("adjustments") };
}

export default async function AdjustmentsPage({ params }: PageProps<"/[locale]/inventory/adjustments">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const tr = await getTranslations("Inventory");
  const ctx = await getContext();
  if (!hasPermission(ctx, ctx.branchId, "inventory.adjust")) return <AccessDenied permission="inventory.adjust" />;
  const rows = await listAdjustments(ctx, ctx.branchId);
  return (
    <>
      <PageHeader
        title={tr("adjustments")}
        description={tr("adjustmentHelp")}
        actions={<Button asChild><Link href="/inventory/adjustments/new"><Plus /> {tr("newAdjustment")}</Link></Button>}
      />
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{tr("created")}</TableHead>
              <TableHead>{tr("reason")}</TableHead>
              <TableHead>{tr("note")}</TableHead>
              <TableHead>{tr("lines")}</TableHead>
              <TableHead>{tr("by")}</TableHead>
              <TableHead>{tr("status")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((a) => (
              <TableRow key={a.id}>
                <TableCell><Link className="hover:underline" href={`/inventory/adjustments/${a.id}`}>{fmtDateTime(a.createdAt)}</Link></TableCell>
                <TableCell>{tr(a.reasonCode as AdjustmentReason)}</TableCell>
                <TableCell className="max-w-64 truncate">{a.note ?? "—"}</TableCell>
                <TableCell>{a.lineCount}</TableCell>
                <TableCell>{a.createdByName ?? "—"}</TableCell>
                <TableCell><Badge variant={a.status === "posted" ? "secondary" : "outline"}>{a.status === "posted" ? tr("posted") : tr("draft")}</Badge></TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">{tr("noAdjustments")}</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
