import { notFound } from "next/navigation";
import { AutoPrint } from "@/frontend/components/print/auto-print";
import { getContext } from "@/backend/context";
import { cashDisplay } from "@/lib/domain/currency";
import { NotFoundError } from "@/lib/errors";
import { getReceiptData } from "@/backend/queries/pos";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

const usd = (v: string | number) => `$${Number(v).toFixed(2)}`;
const khr = (v: string) => `${Number(v).toLocaleString("en-US")}៛`;
const money = (code: string, v: string) => (code === "KHR" ? khr(v) : usd(v));

export default async function ReceiptPage({ params, searchParams }: PageProps<"/[locale]/receipt/[orderId]">) {
  const { orderId, locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const ctx = await getContext();
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) notFound();
  const refundId = typeof sp.refund === "string" ? sp.refund : null;
  const d = await getReceiptData(ctx, orderId, { refundId }).catch((e) => { if (e instanceof NotFoundError) notFound(); throw e; });
  const o = d.order;
  const k = (v: string) => (d.khrRate ? khr(cashDisplay(v, d.khrRate, "100")) : "");
  const when = o.paidAt ?? o.createdAt;
  const t = await getTranslations("Receipt");
  const s = d.store;
  const socials = [s.website, s.facebook && `Facebook: ${s.facebook}`, s.telegram && `Telegram: ${s.telegram}`].filter(Boolean) as string[];
  return (
    <main className="mx-auto w-[80mm] bg-white p-3 font-mono text-[12px] leading-snug text-black" data-testid="receipt">
      <AutoPrint enabled={sp.print === "1"} />
      {sp.reprint === "1" && <div className="mb-1 border border-black text-center font-bold">{t("reprint")}</div>}
      {d.refund && <div className="mb-1 border border-black text-center font-bold">{t("refundBanner")}</div>}
      <div className="text-center">
        {/* eslint-disable-next-line @next/next/no-img-element -- served by /api/uploads or the bucket */}
        {s.logoUrl && <img src={s.logoUrl} alt="" className="mx-auto mb-1 max-h-[18mm] max-w-[40mm] object-contain grayscale" />}
        <div className="text-[15px] font-bold">{s.name || d.branch.name}</div>
        {s.name && s.name !== d.branch.name && <div>{d.branch.name}</div>}
        {(d.branch.address || s.address) && <div className="whitespace-pre-line">{d.branch.address || s.address}</div>}
        {(d.branch.phone || s.phone) && <div>{d.branch.phone || s.phone}</div>}
        {s.email && <div>{s.email}</div>}
        {d.branch.header && <div className="whitespace-pre-line">{d.branch.header}</div>}
      </div>
      <div className="my-2 border-t border-dashed border-black" />
      <div className="flex justify-between"><span>{t("order", { orderNo: o.orderNo })}</span></div>
      <div className="flex justify-between"><span className="text-[18px] font-bold">{t("queue", { queue: o.queueNo })}</span><span>{o.orderType === "dine_in" ? `${t("dineIn")}${o.tableName ? ` ${o.tableName}` : ""}` : t("takeaway")}</span></div>
      <div className="flex justify-between"><span>{new Date(when).toLocaleString("en-GB", { timeZone: "Asia/Phnom_Penh", dateStyle: "short", timeStyle: "short" })}</span><span>{d.cashierName}</span></div>
      <div className="my-2 border-t border-dashed border-black" />
      {d.refund ? (
        <>
          {d.refund.lines.map((l) => <div key={l.id} className="flex justify-between"><span>{l.qty} × {l.name}{l.restock ? ` (${t("restocked")})` : ""}</span><span>-{usd(l.amount)}</span></div>)}
          <div className="my-2 border-t border-dashed border-black" />
          <div className="flex justify-between font-bold"><span>{t("refund")}</span><span>-{usd(d.refund.totalBase)}</span></div>
          {d.refund.payment && <div className="flex justify-between"><span>{d.refund.payment.method}</span><span>{money(d.refund.payment.p.currencyCode, d.refund.payment.p.amountTendered)}</span></div>}
          <div>{t("reason", { reason: d.refund.reason })}</div>
        </>
      ) : (
        <>
          {o.lines.map((l) => (
            <div key={l.id} className="mb-0.5">
              <div className="flex justify-between gap-2"><span>{l.qty} × {l.productName}{l.variantName !== l.productName ? ` ${l.variantName}` : ""}</span><span>{usd(((Number(l.unitPrice) + Number(l.modifiersTotal)) * l.qty).toFixed(2))}</span></div>
              {l.modifiers.map((m) => <div key={m.modifierId} className="pl-3">+ {m.name}{Number(m.priceDelta) ? ` ${usd(m.priceDelta)}` : ""}</div>)}
              {Number(l.lineDiscountAmount) > 0 && <div className="flex justify-between pl-3"><span>{t("discount")}</span><span>-{usd(l.lineDiscountAmount)}</span></div>}
              {l.note && <div className="pl-3 italic">“{l.note}”</div>}
            </div>
          ))}
          <div className="my-2 border-t border-dashed border-black" />
          <div className="flex justify-between"><span>{t("subtotal")}</span><span>{usd(o.subtotal)}</span></div>
          {Number(o.orderDiscountAmount) > 0 && <div className="flex justify-between"><span>{t("discount")}</span><span>-{usd(o.orderDiscountAmount)}</span></div>}
          {Number(o.taxTotal) > 0 && <div className="flex justify-between"><span>{o.taxInclusive ? t("taxIncluded", { rate: Number(o.taxRate) }) : t("tax", { rate: Number(o.taxRate) })}</span><span>{usd(o.taxTotal)}</span></div>}
          <div className="flex justify-between text-[15px] font-bold"><span>{t("total")}</span><span>{usd(o.total)}</span></div>
          {d.khrRate && <div className="flex justify-between"><span>(1 USD = {Number(d.khrRate).toLocaleString("en-US")}៛)</span><span>{k(o.total)}</span></div>}
          <div className="my-2 border-t border-dashed border-black" />
          {d.payments.map((p) => (
            <div key={p.id}>
              <div className="flex justify-between"><span>{p.method}</span><span>{money(p.currencyCode, p.amountTendered)}</span></div>
              {Number(p.changeAmount) > 0 && <div className="flex justify-between"><span>{t("change")}</span><span>{money(p.changeCurrency ?? "USD", p.changeAmount)}</span></div>}
            </div>
          ))}
          {Number(o.refundedTotal) > 0 && <div className="flex justify-between"><span>{t("refunded")}</span><span>-{usd(o.refundedTotal)}</span></div>}
          {o.status === "voided" && <div className="text-center font-bold">{t("voided")}</div>}
        </>
      )}
      <div className="my-2 border-t border-dashed border-black" />
      <div className="whitespace-pre-line text-center">{d.branch.footer ?? t("thanks")}</div>
      {socials.length > 0 && <div className="mt-1 text-center">{socials.map((x) => <div key={x}>{x}</div>)}</div>}
      {s.paymentQrUrl && !d.refund && (
        <div className="mt-2 text-center">
          {s.paymentNote && <div>{s.paymentNote}</div>}
          {/* eslint-disable-next-line @next/next/no-img-element -- served by /api/uploads or the bucket */}
          <img src={s.paymentQrUrl} alt="" className="mx-auto mt-1 w-[36mm]" />
        </div>
      )}
    </main>
  );
}
