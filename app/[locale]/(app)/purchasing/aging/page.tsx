import { Link } from "@/i18n/navigation";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { Button } from "@/frontend/components/ui/button";
import { Input } from "@/frontend/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/frontend/components/ui/table";
import { getContext } from "@/backend/context";
import { todayLocal } from "@/lib/dates";
import { usd } from "@/lib/format";
import { hasPermission } from "@/backend/permissions";
import { apAging } from "@/backend/queries/purchasing";
import { AgingCsv } from "./aging-csv";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({ params }: PageProps<"/[locale]/purchasing/aging">) {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: "PurchaseSuppliers" });
  return { title: t("aging") };
}

export default async function AgingPage({ params, searchParams }: PageProps<"/[locale]/purchasing/aging">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const t = await getTranslations("PurchaseSuppliers");
  const ctx = await getContext();
  if (!hasPermission(ctx, ctx.branchId, "reports.ap")) return <AccessDenied permission="reports.ap" />;
  const sp = await searchParams;
  const asOf = typeof sp.asOf === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.asOf) ? sp.asOf : todayLocal();
  const aging = await apAging(ctx, { branchId: ctx.branchId, asOf });
  const cols = [["current", t("current")], ["d1_30", "1–30"], ["d31_60", "31–60"], ["d61_90", "61–90"], ["d90_plus", "90+"], ["total", t("total")]] as const;
  return (
    <>
      <PageHeader title={t("aging")} description={t("agingHelp")} />
      <form className="mb-4 flex flex-wrap items-end gap-2" action={`/${locale}/purchasing/aging`}>
        <label className="text-xs text-muted-foreground">{t("asOf")}<Input type="date" name="asOf" defaultValue={asOf} /></label>
        <Button type="submit" variant="outline">{t("show")}</Button>
        <AgingCsv rows={aging.rows} asOf={asOf} />
      </form>
      <div className="max-w-5xl rounded-md border">
        <Table>
          <TableHeader><TableRow><TableHead>{t("supplier")}</TableHead>{cols.map(([k, l]) => <TableHead key={k} className="text-right">{l}</TableHead>)}</TableRow></TableHeader>
          <TableBody>
            {aging.rows.map((r) => (
              <TableRow key={r.supplierId}>
                <TableCell><Link className="hover:underline" href={`/purchasing/suppliers/${r.supplierId}`}>{r.supplierName}</Link></TableCell>
                {cols.map(([k]) => <TableCell key={k} className={`text-right ${k === "total" ? "font-medium" : ""} ${k !== "current" && k !== "total" && Number(r[k]) > 0 ? "text-destructive" : ""}`}>{Number(r[k]) ? usd(r[k]) : "—"}</TableCell>)}
              </TableRow>
            ))}
            {aging.rows.length === 0 && <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">{t("noneOwed")}</TableCell></TableRow>}
            {aging.rows.length > 0 && (
              <TableRow className="font-semibold">
                <TableCell>{t("total")}</TableCell>
                {cols.map(([k]) => <TableCell key={k} className="text-right">{usd(aging.totals[k])}</TableCell>)}
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
