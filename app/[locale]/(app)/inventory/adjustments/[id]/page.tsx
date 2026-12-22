import type { ADJUSTMENT_REASONS } from "@/lib/validators/inventory";
type AdjustmentReason = typeof ADJUSTMENT_REASONS[number];
import { notFound } from "next/navigation";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { AdjustmentEditor } from "@/frontend/components/inventory/adjustment-editor";
import { Badge } from "@/frontend/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/frontend/components/ui/table";
import { getContext } from "@/backend/context";
import { dec } from "@/lib/domain/money";
import { NotFoundError } from "@/lib/errors";
import { fmtDateTime, num, usd } from "@/lib/format";
import { ForbiddenError, hasPermission } from "@/backend/permissions";
import { getAdjustment, listItemOptions } from "@/backend/queries/inventory";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";


export default async function AdjustmentPage({ params }: PageProps<"/[locale]/inventory/adjustments/[id]">) {
  const { id, locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const tr = await getTranslations("Inventory");
  const ctx = await getContext();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const adj = await getAdjustment(ctx, id).catch((err) => {
    if (err instanceof NotFoundError) notFound();
    if (err instanceof ForbiddenError) return null;
    throw err;
  });
  if (!adj) return <AccessDenied permission="inventory.adjust" />;
  const showCost = hasPermission(ctx, adj.branchId, "inventory.view_cost");

  if (adj.status === "draft") {
    const items = await listItemOptions(ctx);
    const draft = {
      id: adj.id,
      reasonCode: adj.reasonCode,
      note: adj.note,
      lines: adj.lines.map((l) => {
        const opt = items.find((i) => i.id === l.itemId)?.unitOptions.find((u) => u.label === l.enteredUnitLabel);
        // If the entered unit was renamed or removed since, fall back to the
        // stored base quantity so the amount never silently changes.
        if (!opt) {
          return { itemId: l.itemId, qty: l.qtyBase, unitKey: "base", unitCost: showCost && l.unitCost ? l.unitCost : "" };
        }
        const perEntered =
          l.totalCost && dec(l.enteredQty).abs().gt(0) ? dec(l.totalCost).div(dec(l.enteredQty).abs()) : l.unitCost ? dec(l.unitCost).times(opt.factor) : null;
        return {
          itemId: l.itemId,
          qty: l.enteredQty,
          unitKey: opt.key,
          unitCost: showCost && perEntered ? perEntered.toDecimalPlaces(6).toString() : "",
        };
      }),
    };
    return (
      <>
        <PageHeader title={tr("draftAdjustment")} description={tr("draftHelp")} />
        <div className="max-w-5xl"><AdjustmentEditor branchId={adj.branchId} items={items} draft={draft} /></div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title={`${tr("adjustment")} · ${tr(adj.reasonCode as AdjustmentReason)}`}
        description={`${tr("posted")} ${adj.postedAt ? fmtDateTime(adj.postedAt) : ""}${adj.note ? ` — ${adj.note}` : ""}`}
        actions={<Badge variant="secondary">{tr("posted")}</Badge>}
      />
      <div className="max-w-3xl rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{tr("item")}</TableHead>
              <TableHead className="text-right">{tr("entered")}</TableHead>
              <TableHead className="text-right">{tr("inBase")}</TableHead>
              {showCost && <TableHead className="text-right">{tr("costGiven")}</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {adj.lines.map((l) => (
              <TableRow key={l.id}>
                <TableCell>{l.itemName}</TableCell>
                <TableCell className="text-right">{num(l.enteredQty)} {l.enteredUnitLabel}</TableCell>
                <TableCell className="text-right">{num(l.qtyBase)} {l.baseUnit}</TableCell>
                {showCost && <TableCell className="text-right">{l.unitCost ? `${usd(l.unitCost, 6)} / ${l.baseUnit}` : "avg"}</TableCell>}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">{tr("postedHelp")}</p>
    </>
  );
}
