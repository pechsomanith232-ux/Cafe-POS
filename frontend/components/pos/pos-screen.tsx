"use client";

import { Ban, Banknote, ChefHat, Coffee, History, LayoutDashboard, LogOut, Menu as MenuIcon, Minus, Pause, Percent, Plus, ReceiptText, Search, Send, ShoppingBasket, Trash2, Wallet } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { openOrderAction, openOrdersAction, payAction, resumeOrderAction, saveOrderAction } from "@/app/[locale]/pos/actions";
import { LanguageSubMenu } from "@/frontend/components/shared/language-switcher";
import { ManagerPinDialog, type PinApproval } from "@/frontend/components/shared/manager-pin-dialog";
import { Badge } from "@/frontend/components/ui/badge";
import { Button } from "@/frontend/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/frontend/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/frontend/components/ui/dropdown-menu";
import { Input } from "@/frontend/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/frontend/components/ui/select";
import { TogglePills } from "@/frontend/components/ui/toggle-pills";
import { cashDisplay, type SettleCurrency } from "@/lib/domain/currency";
import { computeOrder, type TaxSetting } from "@/lib/domain/pricing";
import { num, usd } from "@/lib/format";
import { cartToInput, useCart, type CartLineState } from "@/lib/pos/cart-store";
import type { OpenOrderRow, PosMenu } from "@/backend/queries/pos";
import { cn } from "@/lib/utils";
import { categoryColorMap } from "./category-colors";
import { ProductDialog } from "./product-dialog";
import { CashMovementDialog, CloseShiftDialog, RecentOrdersDialog, RefundDialog, VoidDialog } from "./order-tools";
import { PayDialog, type PayMethod } from "./pay-dialog";
import { RegisterPicker } from "./shift-screens";

type Props = {
  branchId: string; branchName: string; registerId: string; registerName: string; registers: { id: string; name: string }[]; userName: string;
  shift: { id: string; openedAt: string; openedByName: string; cash: { currencyCode: string; openingFloat: string }[] };
  menu: PosMenu; images: Record<string, string>; tables: { id: string; name: string; area: string | null }[];
  khr: { rate: string; rounding: string } | null; tax: TaxSetting;
  /** max % without a PIN; null = no limit; -1 = may not discount without a PIN */
  discountLimit: number | null; reasons: string[]; heldCount: number; canHold: boolean; canCloseShift: boolean; userId: string;
  methods: PayMethod[]; currencies: SettleCurrency[]; canChargeAccount: boolean; canCashMovement: boolean; canQuickPurchase: boolean;
  kitchenEnabled: boolean;
};
type Disc = CartLineState["discount"];

function DiscountDialog({ title, base, current, reasons, limit, onApply, onClose }: {
  title: string; base: string; current: Disc; reasons: string[]; limit: number | null; onApply: (d: Disc) => void; onClose: () => void;
}) {
  const t = useTranslations("Pos.discount");
  const [type, setType] = useState<"percent" | "amount">(current?.type ?? "percent");
  const [value, setValue] = useState(current ? String(Number(current.value)) : "");
  const [reason, setReason] = useState(current?.reason ?? "");
  const quick = type === "percent" ? ["5", "10", "15", "20", "50", "100"] : ["0.25", "0.50", "1", "2"];
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{t("on", { amount: usd(base) })}{limit === -1 ? ` ${t("anyNeedsPin")}` : limit !== null ? ` ${t("aboveNeedsPin", { limit })}` : ""}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <TogglePills className="grid grid-cols-2" itemClassName="h-12" value={type} onValueChange={setType}
            options={[{ value: "percent", label: "%" }, { value: "amount", label: t("amount") }]} />
          <Input aria-label={t("value")} inputMode="decimal" className="h-12 text-lg" value={value} onChange={(e) => setValue(e.target.value)} placeholder={type === "percent" ? t("examplePercent") : t("exampleAmount")} autoFocus />
          <div className="flex flex-wrap gap-2">{quick.map((q) => <Button key={q} type="button" variant="outline" className="h-12 min-w-16" onClick={() => setValue(q)}>{type === "percent" ? `${q}%` : usd(q)}</Button>)}</div>
          <Select value={reason || "none"} onValueChange={(r) => setReason(r === "none" ? "" : r)}>
            <SelectTrigger className="w-full" aria-label={t("reason")}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">{t("noReason")}</SelectItem>
              {reasons.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <DialogFooter>
          {current && <Button variant="ghost" className="me-auto" onClick={() => { onApply(null); onClose(); }}>{t("remove")}</Button>}
          <Button onClick={() => {
            const v = value.trim();
            if (!/^\d+(\.\d{1,4})?$/.test(v) || Number(v) <= 0) return void toast.error(t("errPositive"));
            if (type === "percent" && Number(v) > 100) return void toast.error(t("errOver100"));
            const pct = type === "percent" ? Number(v) : Number(base) > 0 ? (Number(v) / Number(base)) * 100 : 0;
            if ((limit === -1 || (limit !== null && pct > limit)) && !reason) return void toast.error(t("errReason"));
            onApply({ type, value: v, reason: reason || null }); onClose();
          }}>{t("apply")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function OrdersDialog({ currentId, onClose, onPick }: { currentId: string | null; onClose: () => void; onPick: (o: OpenOrderRow) => void }) {
  const t = useTranslations("Pos.orders");
  const [rows, setRows] = useState<OpenOrderRow[] | null>(null);
  useEffect(() => { openOrdersAction().then((r) => (r.ok ? setRows(r.data.filter((o) => o.id !== currentId)) : toast.error(r.error))); }, [currentId]);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader><DialogTitle>{t("title")}</DialogTitle><DialogDescription>{t("description")}</DialogDescription></DialogHeader>
        <div className="grid max-h-[60vh] gap-2 overflow-y-auto">
          {rows === null && <p className="text-sm text-muted-foreground">{t("loading")}</p>}
          {rows?.length === 0 && <p className="text-sm text-muted-foreground">{t("none")}</p>}
          {rows?.map((h) => (
            <button key={h.id} type="button" onClick={() => onPick(h)} className="flex items-center justify-between rounded-md border p-3 text-left hover:bg-accent">
              <span>
                <span className="font-medium">#{h.queueNo} · {h.orderNo} <Badge variant={h.status === "held" ? "secondary" : "outline"}>{h.status === "held" ? t("held") : t("open")}</Badge></span>
                <span className="block text-xs text-muted-foreground">
                  {h.orderType === "dine_in" ? `${t("dineIn")}${h.tableName ? ` · ${h.tableName}` : ""}` : t("takeaway")} · {t("items", { count: h.itemCount })} · {h.createdByName} · {new Date(h.heldAt ?? h.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </span>
              </span>
              <span className="font-medium tabular-nums">{usd(h.total)}</span>
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function PosScreen(p: Props) {
  const router = useRouter();
  const th = useTranslations("Pos.header");
  const tc = useTranslations("Pos.cart");
  const cart = useCart();
  const [hydrated, setHydrated] = useState(false);
  const [category, setCategory] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [dialogProduct, setDialogProduct] = useState<PosMenu["products"][number] | null>(null);
  const [discountFor, setDiscountFor] = useState<string | "order" | null>(null);
  const [pinFor, setPinFor] = useState<null | "hold" | "send" | "save">(null);
  const [showHeld, setShowHeld] = useState(false);
  const [closing, setClosing] = useState(false);
  const [paying, setPaying] = useState(false);
  const [recent, setRecent] = useState(false);
  const [refundId, setRefundId] = useState<string | null>(null);
  const [voiding, setVoiding] = useState(false);
  const [cashMove, setCashMove] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [pending, start] = useTransition();
  const search = useRef<HTMLInputElement>(null);
  const saving = useRef(false);

  // Restore the cart, but only if it belongs to this branch and this user.
  useEffect(() => {
    void Promise.resolve(useCart.persist.rehydrate()).then(() => {
      useCart.getState().claim(`${p.branchId}:${p.userId}`);
      setHydrated(true);
    });
  }, [p.branchId, p.userId]);

  const products = useMemo(() => p.menu.products.filter((x) =>
    (category === "all" || x.categoryId === category) && (!query.trim() || x.name.toLowerCase().includes(query.trim().toLowerCase()))), [p.menu.products, category, query]);
  const totals = computeOrder(cart.lines.map((l) => ({ unitPrice: l.unitPrice, qty: l.qty, modifiers: l.modifiers.map((m) => m.priceDelta), discount: l.discount })), cart.orderDiscount, p.tax);
  const colors = useMemo(() => categoryColorMap(p.menu.categories.map((c) => c.id)), [p.menu.categories]);
  const khr = (v: string) => (p.khr ? `${num(cashDisplay(v, p.khr.rate, p.khr.rounding), 0)}៛` : "");
  const unsaved = cart.lines.some((l) => !l.id) || cart.lines.length > 0 && !cart.orderId;

  const tap = (prod: PosMenu["products"][number]) => {
    const avail = prod.variants.filter((v) => v.isAvailable);
    if (!avail.length) return void toast.error(tc("soldOutHere", { name: prod.name }));
    if (prod.variants.length === 1 && prod.groupIds.length === 0) {
      const v = avail[0];
      cart.add({ variantId: v.id, productId: prod.id, productName: prod.name, variantName: v.name, unitPrice: v.price, qty: 1, modifiers: [], note: "", discount: null });
      return;
    }
    setDialogProduct(prod);
  };

  const save = (then: "hold" | "send" | "save", approval?: PinApproval) => {
    const run = async () => {
      const r = await saveOrderAction({ ...cartToInput(useCart.getState(), p.branchId, p.registerId), then: then === "save" ? null : then, approval: approval ?? null });
      if (!r.ok) {
        if (r.code === "approval_required" && !approval) { setPinFor(then); return r; }
        if (!approval) toast.error(r.error);
        return r;
      }
      if (then === "hold") {
        cart.clear();
        toast.success(tc("held", { queue: r.data.queueNo }));
        router.refresh();
      } else {
        cart.load(r.data);
        toast.success(then === "send" ? tc("sent", { queue: r.data.queueNo }) : tc("saved", { orderNo: r.data.orderNo }));
      }
      return r;
    };
    if (approval) return run();
    // One save at a time (double taps, F9 auto-repeat): a second one could create a duplicate order.
    if (saving.current) return Promise.resolve(null);
    saving.current = true;
    start(async () => { try { await run(); } finally { saving.current = false; } });
    return Promise.resolve(null);
  };

  const pick = (o: OpenOrderRow) => {
    if (cart.lines.length) return void toast.error(cart.orderId ? tc("holdFirst") : tc("holdOrClearFirst"));
    start(async () => {
      const r = o.status === "held" ? await resumeOrderAction(o.id, p.registerId) : await openOrderAction(o.id);
      if (!r.ok) return void toast.error(r.error);
      cart.load(r.data);
      setShowHeld(false);
      toast.success(o.status === "held" ? tc("resumed", { queue: r.data.queueNo }) : tc("reopened", { queue: r.data.queueNo }));
      router.refresh();
    });
  };

  // Desktop shortcuts (plan §6): F2 search, F9 hold.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "F2") { e.preventDefault(); search.current?.focus(); }
      const dialogOpen = Boolean(dialogProduct || discountFor || pinFor || showHeld || closing || paying || recent || refundId || voiding || cashMove);
      if (e.key === "F8" && !e.repeat && !dialogOpen && !pending && useCart.getState().lines.length) { e.preventDefault(); setPaying(true); }
      if (e.key === "F9" && !e.repeat && !dialogOpen && !pending && p.canHold && useCart.getState().lines.length) { e.preventDefault(); save("hold"); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const discountTarget = discountFor && discountFor !== "order" ? cart.lines.find((l) => l.key === discountFor) : null;
  const lineIndex = discountTarget ? cart.lines.indexOf(discountTarget) : -1;

  return (
    <div className="grid h-screen grid-cols-[minmax(0,1fr)_380px] grid-rows-[4rem_minmax(0,1fr)] bg-muted/40">
      {/* Header */}
      <header className="col-span-2 flex items-center gap-3 border-b bg-card px-3 shadow-xs">
        <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Coffee className="size-5" /></span>
        <span className="font-semibold">{p.branchName}</span>
        <span className="text-sm text-muted-foreground">{p.registerName} · {p.userName}</span>
        <RegisterPicker registers={p.registers} registerId={p.registerId} />
        <div className="ms-auto flex items-center gap-2">
          {p.khr && <Badge variant="secondary" className="h-7 px-2.5 tabular-nums">1 USD = {num(p.khr.rate, 0)}៛</Badge>}
          {(
            <Button variant="outline" className="h-12" onClick={() => setShowHeld(true)}>
              <ReceiptText /> {th("orders")} {p.heldCount > 0 && <Badge className="ms-1" data-testid="held-count">{p.heldCount}</Badge>}
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="ghost" className="h-12" aria-label={th("menuLabel")}><MenuIcon /> {th("menu")}</Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setRecent(true)}><History /> {th("recent")}</DropdownMenuItem>
              {p.canCashMovement && <DropdownMenuItem onSelect={() => setCashMove(true)}><Banknote /> {th("cashMove")}</DropdownMenuItem>}
              {p.canQuickPurchase && <DropdownMenuItem asChild><Link href={`/purchasing/receipts/new?type=direct&register=${p.registerId}`}><ShoppingBasket /> {th("quickPurchase")}</Link></DropdownMenuItem>}
              {p.kitchenEnabled && <DropdownMenuItem asChild><Link href="/kitchen"><ChefHat /> {th("kitchen")}</Link></DropdownMenuItem>}
              <DropdownMenuItem asChild><Link href="/dashboard"><LayoutDashboard /> {th("backOffice")}</Link></DropdownMenuItem>
              <LanguageSubMenu />
              {p.canCloseShift && (<><DropdownMenuSeparator /><DropdownMenuItem onSelect={() => setClosing(true)}><LogOut /> {th("closeShift")}</DropdownMenuItem></>)}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Products */}
      <section className="flex min-h-0 flex-col gap-3 p-3">
        <div className="flex gap-2">
          <div className="relative w-56 shrink-0">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input ref={search} className="h-12 bg-card ps-9" placeholder={tc("search")} aria-label={tc("searchLabel")} value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <TogglePills pill className="min-w-0 overflow-x-auto pb-1 [scrollbar-width:thin]" itemClassName="h-12 shrink-0 px-5" value={category} onValueChange={setCategory}
            aria-label={tc("categories")}
            options={[{ value: "all", label: tc("all") }, ...p.menu.categories.map((c) => ({ value: c.id, label: c.name, color: colors[c.id] }))]} />
        </div>
        <div className="grid min-h-0 flex-1 auto-rows-min content-start grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-3 overflow-y-auto pe-1 pb-1">
          {products.map((prod) => {
            const prices = prod.variants.map((v) => Number(v.price));
            const soldOut = prod.variants.every((v) => !v.isAvailable);
            const color = prod.categoryId ? colors[prod.categoryId] : undefined;
            const img = p.images[prod.id];
            return (
              <button key={prod.id} type="button" onClick={() => tap(prod)} disabled={soldOut}
                className="group relative flex min-h-24 flex-col overflow-hidden rounded-lg border bg-card text-start shadow-xs transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md active:translate-y-0 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50">
                <span aria-hidden className={cn("h-1.5 w-full shrink-0", !color && "bg-primary/40")} style={color ? { backgroundColor: color } : undefined} />
                {img && (
                  // eslint-disable-next-line @next/next/no-img-element -- served by our own route or the bucket
                  <img src={img} alt="" className="h-16 w-full shrink-0 object-cover" />
                )}
                <span className="flex flex-1 flex-col justify-center gap-0.5 px-3 py-2">
                  <span className="line-clamp-2 text-sm font-medium leading-snug">{prod.name}</span>
                  <span className={cn("text-sm font-semibold tabular-nums", soldOut ? "text-muted-foreground" : "text-primary")}>
                    {soldOut ? tc("soldOut") : Math.min(...prices) === Math.max(...prices) ? usd(prices[0]) : `${usd(Math.min(...prices))}+`}
                  </span>
                </span>
              </button>
            );
          })}
          {products.length === 0 && <p className="col-span-full p-6 text-center text-sm text-muted-foreground">{query ? tc("noMatch", { query }) : tc("noProducts")}</p>}
        </div>
      </section>

      {/* Cart */}
      <aside className="flex min-h-0 flex-col border-s bg-card">
        <div className="flex items-center gap-2 border-b p-3">
          <TogglePills className="grid flex-1 grid-cols-2" itemClassName="h-12" value={cart.orderType} onValueChange={(t) => cart.setOrderType(t)}
            options={[{ value: "takeaway", label: tc("takeaway") }, { value: "dine_in", label: tc("dineIn") }]} />
          {cart.orderType === "dine_in" && (
            <Select value={cart.tableId ?? "none"} onValueChange={(v) => cart.setTable(v === "none" ? null : v)}>
              <SelectTrigger className="data-[size=default]:h-12 w-28" aria-label={tc("table")}><SelectValue placeholder={tc("table")} /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">{tc("noTable")}</SelectItem>
                {p.tables.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}{t.area ? ` · ${t.area}` : ""}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
        </div>
        <div className="flex min-h-10 items-center justify-between px-3 pt-2 text-xs text-muted-foreground">
          <span data-testid="order-label">{cart.orderNo ? `#${cart.queueNo} · ${cart.orderNo}` : tc("newOrder")}</span>
          {cart.lines.length > 0 && (cart.orderId ? (
            // A saved order is never dropped: "New order" holds it (it stays under Orders).
            p.canHold && <button type="button" className="hover:text-foreground" disabled={pending} onClick={() => save("hold")}>{tc("holdAndNew")}</button>
          ) : (
            <button type="button" className={cn("hover:text-destructive", confirmClear && "font-medium text-destructive")}
              onClick={() => { if (!confirmClear) { setConfirmClear(true); setTimeout(() => setConfirmClear(false), 3000); return; } cart.clear(); setConfirmClear(false); }}>
              {confirmClear ? tc("tapAgain") : tc("clear")}
            </button>
          ))}
        </div>
        <ul className="grid min-h-0 flex-1 content-start gap-2 overflow-y-auto px-3 pb-2" aria-label={tc("cart")}>
          {hydrated && cart.lines.length === 0 && (
            <li className="flex flex-col items-center gap-3 py-16 text-center">
              <span className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary"><ShoppingBasket className="size-6" /></span>
              <span className="text-sm font-medium">{tc("emptyTitle")}</span>
              <span className="max-w-56 text-xs text-muted-foreground">{tc("emptyHint")}</span>
            </li>
          )}
          {hydrated && cart.lines.map((l, i) => {
            const t = totals.lines[i];
            const unit = Number(l.unitPrice) + l.modifiers.reduce((sum, m) => sum + Number(m.priceDelta), 0);
            // Compact card: name + total on top, price × qty and the controls below, so more lines fit.
            const stepBtn = "size-9 rounded-lg border-border bg-card shadow-xs";
            return (
              <li key={l.key} className="rounded-xl border bg-muted/40 px-3 py-2" data-testid="cart-line">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium leading-tight" title={l.productName}>{l.productName}{l.variantName !== l.productName && <span className="font-normal text-muted-foreground"> · {l.variantName}</span>}</div>
                    {l.modifiers.length > 0 && <div className="truncate text-xs text-muted-foreground">{l.modifiers.map((m) => m.name).join(", ")}</div>}
                    {l.note && <div className="truncate text-xs italic text-muted-foreground">“{l.note}”</div>}
                    {l.discount && <div className="text-xs text-success">−{l.discount.type === "percent" ? `${Number(l.discount.value)}%` : usd(l.discount.value)} ({usd(t?.lineDiscount)}){l.discount.reason ? ` · ${l.discount.reason}` : ""}</div>}
                    {l.sent && <Badge variant="secondary" className="mt-0.5 text-[10px]">{tc("sentBadge")}</Badge>}
                  </div>
                  <span className="text-sm font-semibold tabular-nums">{usd(t?.net)}</span>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <span className="me-auto text-xs text-muted-foreground tabular-nums">{usd(unit)} × {l.qty}</span>
                  {!l.sent && (
                    <>
                      <Button variant="outline" size="sm" className={cn("h-9 rounded-lg bg-card px-2.5 shadow-xs", l.discount && "border-success/50 text-success")} aria-label={tc("lineDiscount", { name: l.productName })} title={tc("discount")} onClick={() => setDiscountFor(l.key)}><Percent /></Button>
                      <div className="flex items-center gap-1">
                        <Button variant="outline" size="icon" className={stepBtn} aria-label={tc("less", { name: l.productName })} onClick={() => (l.qty > 1 ? cart.setQty(l.key, l.qty - 1) : cart.remove(l.key))}><Minus /></Button>
                        <span className="w-7 text-center text-sm font-semibold tabular-nums">{l.qty}</span>
                        <Button variant="outline" size="icon" className={cn(stepBtn, "border-primary/40 text-primary hover:bg-primary/10 hover:text-primary")} aria-label={tc("more", { name: l.productName })} onClick={() => cart.setQty(l.key, l.qty + 1)}><Plus /></Button>
                      </div>
                      <Button variant="ghost" size="icon" className="size-9 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive" aria-label={tc("removeLine", { name: l.productName })} onClick={() => cart.remove(l.key)}><Trash2 /></Button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        <div className="grid gap-1.5 border-t bg-muted/30 p-3 text-sm">
          <div className="flex justify-between"><span>{tc("subtotal")}</span><span className="tabular-nums">{usd(totals.subtotal)}</span></div>
          <div className="flex items-center justify-between">
            <button type="button" className="text-left text-success hover:underline disabled:text-muted-foreground" disabled={!cart.lines.length} onClick={() => setDiscountFor("order")}>
              {cart.orderDiscount ? `${tc("orderDiscount")} ${cart.orderDiscount.type === "percent" ? `${Number(cart.orderDiscount.value)}%` : ""}` : tc("addOrderDiscount")}
            </button>
            {Number(totals.orderDiscount) > 0 && <span className="tabular-nums text-success">−{usd(totals.orderDiscount)}</span>}
          </div>
          {Number(p.tax.rate) > 0 && (
            <div className="flex justify-between text-muted-foreground"><span>{p.tax.inclusive ? tc("taxIncluded", { rate: Number(p.tax.rate) }) : tc("tax", { rate: Number(p.tax.rate) })}</span><span className="tabular-nums">{usd(totals.taxTotal)}</span></div>
          )}
          <div className="flex items-baseline justify-between pt-1 text-lg font-semibold">
            <span>{tc("total")}</span>
            <span className="text-right tabular-nums" data-testid="cart-total">{usd(totals.total)}<span className="block text-sm font-normal text-muted-foreground" data-testid="cart-total-khr">{khr(totals.total)}</span></span>
          </div>
          <div className={cn("mt-2 grid gap-2", p.kitchenEnabled ? "grid-cols-2" : "grid-cols-1")}>
            <Button variant="outline" className="h-12 bg-card" disabled={!cart.lines.length || pending || !p.canHold} onClick={() => save("hold")}><Pause /> {tc("hold")}</Button>
            {p.kitchenEnabled && <Button variant="outline" className="h-12 bg-card" disabled={!cart.lines.length || pending} onClick={() => save("send")}><Send /> {tc("kitchen")}</Button>}
          </div>
          <Button className="h-16 text-lg font-semibold shadow-sm [&_svg:not([class*='size-'])]:size-5" disabled={!cart.lines.length || pending} onClick={() => setPaying(true)}>
            <Wallet /> {tc("pay", { amount: usd(totals.total) })}
          </Button>
          {unsaved && cart.orderId && <p className="text-xs text-amber-600">{p.kitchenEnabled ? tc("unsavedKitchen") : tc("unsaved")}</p>}
          {cart.orderId && <button type="button" className="mt-1 flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive" onClick={() => setVoiding(true)}><Ban className="size-3" /> {tc("void")}</button>}
        </div>
      </aside>

      {dialogProduct && (
        <ProductDialog product={dialogProduct} groups={p.menu.groups} onClose={() => setDialogProduct(null)}
          onAdd={(v) => { cart.add({ ...v, productId: dialogProduct.id, productName: dialogProduct.name, discount: null }); setDialogProduct(null); }} />
      )}
      {discountFor && (
        <DiscountDialog
          title={discountFor === "order" ? tc("orderDiscount") : tc("lineDiscount", { name: discountTarget?.productName ?? "" })}
          base={discountFor === "order" ? totals.subtotal : totals.lines[lineIndex]?.gross ?? "0"}
          current={discountFor === "order" ? cart.orderDiscount : discountTarget?.discount ?? null}
          reasons={p.reasons} limit={p.discountLimit}
          onApply={(d) => (discountFor === "order" ? cart.setOrderDiscount(d) : cart.setLineDiscount(discountFor, d))}
          onClose={() => setDiscountFor(null)}
        />
      )}
      <ManagerPinDialog
        open={pinFor !== null}
        onOpenChange={(o) => !o && setPinFor(null)}
        permission="pos.discount.override"
        title={tc("approveDiscount")}
        description={tc("approveDiscountHint")}
        onConfirm={async (approval) => (await save(pinFor ?? "save", approval)) ?? { ok: true, data: null }}
      />
      {showHeld && <OrdersDialog currentId={cart.orderId} onClose={() => setShowHeld(false)} onPick={pick} />}
      {closing && <CloseShiftDialog shiftId={p.shift.id} onClose={() => setClosing(false)} />}
      {paying && (
        <PayDialog total={totals.total} methods={p.methods} currencies={p.currencies} canChargeAccount={p.canChargeAccount}
          onClose={() => setPaying(false)}
          onPay={(pay) => payAction(cartToInput(useCart.getState(), p.branchId, p.registerId), { registerId: p.registerId, ...pay })}
          onNewOrder={() => { setPaying(false); cart.clear(); router.refresh(); }} />
      )}
      {recent && <RecentOrdersDialog formatKhr={khr} onClose={() => setRecent(false)} onRefund={(id) => { setRecent(false); setRefundId(id); }} />}
      {refundId && <RefundDialog orderId={refundId} registerId={p.registerId} methods={p.methods} onClose={() => setRefundId(null)} />}
      {voiding && cart.orderId && <VoidDialog orderId={cart.orderId} orderLabel={`#${cart.queueNo}`} onClose={() => setVoiding(false)} onVoided={() => { setVoiding(false); cart.clear(); router.refresh(); }} />}
      {cashMove && <CashMovementDialog branchId={p.branchId} registerId={p.registerId} onClose={() => setCashMove(false)} />}
    </div>
  );
}
