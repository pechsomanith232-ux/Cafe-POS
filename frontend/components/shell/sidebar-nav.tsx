"use client";

import {
  BarChart3,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  Repeat,
  ArrowLeftRight,
  CalendarClock,
  FileText,
  ShoppingBasket,
  Truck,
  Wallet,
  Boxes,
  Building2,
  ClipboardCheck,
  ChefHat,
  Coffee,
  Contact,
  LayoutGrid,
  MonitorSmartphone,
  SlidersHorizontal,
  ListPlus,
  History,
  LayoutDashboard,
  Menu,
  ShieldCheck,
  UserCircle,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { usePathname } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useState, useSyncExternalStore } from "react";
import { Button } from "@/frontend/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/frontend/components/ui/sheet";
import type { NavGroup, NavIcon } from "@/lib/nav";
import type { StoreProfileView } from "@/lib/store-profile";
import { cn } from "@/lib/utils";
import { LowStockBadge } from "@/frontend/components/inventory/low-stock-badge";
import { BranchSwitcher } from "./branch-switcher";
import { ProfileDialog } from "./profile-dialog";

export type SidebarData = {
  userName: string;
  roleName: string;
  email: string;
  /** ISO date the account was created. */
  memberSince: string | null;
  branchName: string;
  store: StoreProfileView;
  /** settings.manage at the active branch: may edit the store profile. */
  canEditStore: boolean;
  branchId: string;
  branches: { id: string; code: string; name: string }[];
  groups: NavGroup[];
};

const ICONS: Record<NavIcon, LucideIcon> = {
  dashboard: LayoutDashboard,
  branches: Building2,
  users: Users,
  roles: ShieldCheck,
  audit: History,
  account: UserCircle,
  items: Boxes,
  movements: ArrowLeftRight,
  adjustments: SlidersHorizontal,
  counts: ClipboardCheck,
  suppliers: Truck,
  receipts: FileText,
  quickPurchase: ShoppingBasket,
  payments: Wallet,
  aging: CalendarClock,
  products: Coffee,
  modifiers: ListPlus,
  menuCategories: LayoutGrid,
  pos: MonitorSmartphone,
  kitchen: ChefHat,
  posSettings: SlidersHorizontal,
  customers: Contact,
  reports: BarChart3,
  transfers: Repeat,
};

const COLLAPSED_KEY = "sidebar-collapsed";
const COLLAPSED_EVENT = "sidebar-collapsed-change";
// Remembered per browser; storage can be unavailable (private mode), so failures fall back to expanded.
const readCollapsed = () => { try { return localStorage.getItem(COLLAPSED_KEY) === "1"; } catch { return false; } };
const subscribeCollapsed = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  window.addEventListener(COLLAPSED_EVENT, onChange);
  return () => { window.removeEventListener("storage", onChange); window.removeEventListener(COLLAPSED_EVENT, onChange); };
};

const CLOSED_GROUPS_KEY = "sidebar-closed-groups";
// Comma-separated keys of the groups the user folded; a string snapshot keeps useSyncExternalStore stable.
const readClosedGroups = () => { try { return localStorage.getItem(CLOSED_GROUPS_KEY) ?? ""; } catch { return ""; } };

function NavContent({ data, onNavigate, collapsible = false }: { data: SidebarData; onNavigate?: () => void; collapsible?: boolean }) {
  const pathname = usePathname();
  const t = useTranslations("Nav");
  const collapsed = useSyncExternalStore(subscribeCollapsed, readCollapsed, () => false);
  const toggle = () => {
    try { localStorage.setItem(COLLAPSED_KEY, collapsed ? "0" : "1"); } catch {}
    window.dispatchEvent(new Event(COLLAPSED_EVENT));
  };
  const c = collapsible && collapsed;
  const closedRaw = useSyncExternalStore(subscribeCollapsed, readClosedGroups, () => "");
  const closed = new Set(closedRaw.split(",").filter(Boolean));
  const toggleGroup = (key: string) => {
    const next = new Set(closed);
    if (next.has(key)) next.delete(key); else next.add(key);
    try { localStorage.setItem(CLOSED_GROUPS_KEY, [...next].join(",")); } catch {}
    window.dispatchEvent(new Event(COLLAPSED_EVENT));
  };
  return (
    <div className={cn("flex h-full flex-col gap-4 p-3", c && "items-center px-2")} data-sidebar-collapsed={c ? "" : undefined}>
      <div className={cn("flex items-center gap-2 pt-1 font-semibold", !c && "px-2")}>
        {data.store.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- served by /api/uploads or the bucket
          <img src={data.store.logoUrl} alt="" className="size-8 shrink-0 rounded-lg border bg-card object-cover" />
        ) : (
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
            <Coffee className="size-4" />
          </span>
        )}
        {!c && <span className="min-w-0 truncate" title={data.store.name}>{data.store.name || "Café POS"}</span>}
      </div>
      {!c && <BranchSwitcher branchId={data.branchId} branches={data.branches} />}
      <nav className={cn("flex-1 overflow-y-auto", c ? "w-full space-y-3" : "space-y-5")}>
        {data.groups.map((group) => {
          // In icon mode every group stays open: there is no header to unfold it from.
          const open = c || !closed.has(group.key);
          const listId = `nav-group-${group.key}`;
          return (
          <div key={group.key}>
            {c ? <div className="mx-auto mb-1.5 h-px w-6 bg-border" aria-hidden /> : (
              <button type="button" onClick={() => toggleGroup(group.key)} aria-expanded={open} aria-controls={listId}
                className="flex w-full items-center justify-between rounded-md px-2 pb-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase transition-colors hover:text-sidebar-foreground">
                {t(`groups.${group.key}`)}
                <ChevronDown className={cn("size-3.5 transition-transform", !open && "-rotate-90")} />
              </button>
            )}
            {open && <div id={listId} className={cn("grid gap-0.5", !c && "ml-2 border-l pl-2")}>
            {group.items.map((item) => {
              const Icon = ICONS[item.icon];
              const path = item.href.split("?")[0];
              const active = item.href.includes("?") ? false : pathname === path || (pathname.startsWith(path + "/") && !pathname.endsWith("/new"));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  title={c ? t(`items.${item.key}`) : undefined}
                  aria-label={c ? t(`items.${item.key}`) : undefined}
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-2 py-2 text-sm text-sidebar-foreground transition-colors hover:bg-sidebar-accent",
                    c && "justify-center",
                    active && "bg-primary/10 font-medium text-primary hover:bg-primary/15",
                  )}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon className={cn("size-4 shrink-0", active ? "text-primary" : "text-muted-foreground")} />{!c && <> {t(`items.${item.key}`)}</>}
                  {!c && item.badge === "lowStock" && <LowStockBadge branchId={data.branchId} />}
                </Link>
              );
            })}
            </div>}
          </div>
          );
        })}
      </nav>
      <div className={cn("border-t pt-3", c && "w-full")}>
        <ProfileDialog data={data} compact={c} />
        {collapsible && (
          <Button variant="ghost" size="sm" onClick={toggle} aria-expanded={!c}
            aria-label={c ? t("expand") : t("collapse")} title={c ? t("expand") : undefined}
            className={cn("mt-1 w-full text-muted-foreground", c ? "justify-center px-0" : "justify-start")}>
            {c ? <ChevronsRight /> : <><ChevronsLeft /> {t("collapse")}</>}
          </Button>
        )}
      </div>
    </div>
  );
}

export function SidebarNav({ data, variant }: { data: SidebarData; variant: "desktop" | "mobile" }) {
  const [open, setOpen] = useState(false);
  const t = useTranslations("Nav");
  if (variant === "desktop") return <NavContent data={data} collapsible />;
  return (
    <div className="flex items-center gap-2 border-b bg-sidebar p-2 md:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={t("openMenu")}>
            <Menu />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-64 p-0">
          <SheetTitle className="sr-only">{t("menu")}</SheetTitle>
          <NavContent data={data} onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
      <span className="truncate font-semibold">{data.store.name || "Café POS"}</span>
    </div>
  );
}
