import { notFound } from "next/navigation";
import { AutoPrint } from "@/frontend/components/print/auto-print";
import { getContext } from "@/backend/context";
import { NotFoundError } from "@/lib/errors";
import { getShiftReport } from "@/backend/queries/pos";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

const usd = (v: string | number) => `$${Number(v).toFixed(2)}`;
const money = (code: string, v: string | null) => (v === null ? "—" : code === "KHR" ? `${Number(v).toLocaleString("en-US")}៛` : usd(v));
const time = (d: Date | null) => (d ? new Date(d).toLocaleString("en-GB", { timeZone: "Asia/Phnom_Penh", dateStyle: "short", timeStyle: "short" }) : "—");

function Row({ l, v }: { l: string; v: string }) {
  return <div className="flex justify-between gap-2"><span>{l}</span><span>{v}</span></div>;
}

/** X report while the shift is open, Z report once closed (plan §4.8). 80 mm print layout. */
export default async function ShiftReportPage({ params, searchParams }: PageProps<"/[locale]/pos/shift/[id]/report">) {
  const { id, locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const ctx = await getContext();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const r = await getShiftReport(ctx, id).catch((e) => { if (e instanceof NotFoundError) notFound(); throw e; });
  const closed = r.shift.status === "closed";
  const t = await getTranslations("ShiftReport");
  return (
    <main className="mx-auto w-[80mm] bg-white p-3 font-mono text-[12px] leading-snug text-black" data-testid="shift-report">
      <style>{`@page { size: 80mm auto; margin: 0 }`}</style>
      <AutoPrint enabled={(await searchParams).print === "1"} />
      <div className="text-center text-[15px] font-bold">{closed ? t("zTitle") : t("xTitle")}</div>
      <div className="text-center">{r.shift.register}</div>
      <div className="my-2 border-t border-dashed border-black" />
      <Row l={t("opened")} v={`${time(r.shift.openedAt)} ${r.shift.openedByName}`} />
      <Row l={t("closed")} v={closed ? time(r.shift.closedAt) : t("stillOpen")} />
      <div className="my-2 border-t border-dashed border-black" />
      <Row l={t("orders")} v={String(r.orderCount)} />
      <Row l={t("sales")} v={usd(r.salesTotal)} />
      <Row l={t("discounts")} v={usd(r.discountTotal)} />
      <Row l={t("tax")} v={usd(r.taxTotal)} />
      <Row l={t("refunds", { count: r.refundCount })} v={`-${usd(r.refundTotal)}`} />
      <Row l={t("voided")} v={String(r.voidCount)} />
      <div className="my-2 border-t border-dashed border-black" />
      <div className="font-bold">{t("payments")}</div>
      {r.byMethod.map((m) => <Row key={m.method + m.currencyCode} l={`${m.method} ${m.currencyCode}`} v={money(m.currencyCode, m.amount)} />)}
      {r.changeGiven.map((c) => <Row key={"c" + c.currencyCode} l={t("changeGiven", { currency: c.currencyCode })} v={`-${money(c.currencyCode, c.amount)}`} />)}
      {r.refundsByMethod.map((m) => <Row key={"r" + m.method + m.currencyCode} l={t("refundBy", { method: m.method, currency: m.currencyCode })} v={`-${money(m.currencyCode, m.amount)}`} />)}
      {r.customerCash.map((c) => <Row key={"ar" + c.currencyCode} l={t("customerCash", { currency: c.currencyCode })} v={money(c.currencyCode, c.amount)} />)}
      {r.cashMovements.length > 0 && (
        <>
          <div className="my-2 border-t border-dashed border-black" />
          <div className="font-bold">{t("cashMoves")}</div>
          {r.cashMovements.map((m) => <Row key={m.id} l={`${m.type === "pay_in" ? t("in") : t("out")}: ${m.reason}`} v={`${m.type === "pay_in" ? "" : "-"}${money(m.currencyCode, m.amount)}`} />)}
        </>
      )}
      <div className="my-2 border-t border-dashed border-black" />
      <div className="font-bold">{t("drawer")}</div>
      {r.cash.map((c) => (
        <div key={c.currencyCode} className="mb-1">
          <Row l={t("float", { currency: c.currencyCode })} v={money(c.currencyCode, c.openingFloat)} />
          <Row l={t("expected", { currency: c.currencyCode })} v={money(c.currencyCode, c.expected)} />
          {closed && <Row l={t("counted", { currency: c.currencyCode })} v={money(c.currencyCode, c.counted)} />}
          {closed && <Row l={t("difference", { currency: c.currencyCode })} v={money(c.currencyCode, c.variance)} />}
        </div>
      ))}
    </main>
  );
}
