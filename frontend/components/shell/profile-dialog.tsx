"use client";

import { Check, Clock, GitBranch, KeyRound, Languages, Lock, LogOut, Mail, SlidersHorizontal, Store, User } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { updateMyName } from "@/app/[locale]/(app)/actions";
import { PasswordForm, PinForm } from "@/frontend/components/account/account-forms";
import { Button } from "@/frontend/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/frontend/components/ui/dialog";
import { Input } from "@/frontend/components/ui/input";
import { Label } from "@/frontend/components/ui/label";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import type { SidebarData } from "./sidebar-nav";
import { StoreProfileTab } from "./store-profile-tab";

const TABS = [
  { key: "profile", icon: User },
  { key: "password", icon: Lock },
  { key: "pin", icon: KeyRound },
  { key: "preferences", icon: SlidersHorizontal },
  { key: "store", icon: Store }, // owner only (settings.manage)
] as const;
type TabKey = (typeof TABS)[number]["key"];

const initials = (name: string) =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("") || "?";

function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span className={cn("flex shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground", className)} aria-hidden>
      {initials(name)}
    </span>
  );
}

/** Sidebar footer button that opens "My profile": details, password, PIN, language and sign-out. */
export function ProfileDialog({ data, compact }: { data: SidebarData; compact: boolean }) {
  const t = useTranslations("Profile");
  const format = useFormatter();
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("profile");
  const since = data.memberSince ? format.dateTime(new Date(data.memberSince), { dateStyle: "medium" }) : "—";

  async function signOut() {
    // The POS cart is per user: don't leave it for whoever signs in next on this tablet.
    try { sessionStorage.removeItem("pos-cart"); } catch { /* storage unavailable */ }
    await authClient.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <Dialog onOpenChange={(open) => open && setTab("profile")}>
      <DialogTrigger asChild>
        <button
          type="button"
          title={compact ? data.userName : undefined}
          aria-label={compact ? t("open") : undefined}
          className={cn("flex w-full items-center gap-2 rounded-lg p-2 text-left transition-colors hover:bg-sidebar-accent", compact && "justify-center px-0")}
        >
          <Avatar name={data.userName} className="size-8 text-xs" />
          {!compact && (
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">{data.userName}</span>
              <span className="block truncate text-xs text-muted-foreground">{data.roleName}</span>
            </span>
          )}
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] gap-0 overflow-hidden p-0 sm:max-w-3xl">
        <div className="border-b px-6 py-4">
          <DialogTitle>{t("title")}</DialogTitle>
        </div>
        <div className="grid min-h-0 overflow-y-auto md:h-[min(40rem,calc(90vh-4rem))] md:grid-cols-[14rem_minmax(0,1fr)] md:overflow-hidden">
          <aside className="flex flex-col border-b bg-muted/30 md:overflow-y-auto md:border-r md:border-b-0">
            <div className="flex flex-col items-center gap-1.5 px-4 py-5 text-center">
              <Avatar name={data.userName} className="size-16 text-xl" />
              <div className="mt-1 font-medium">{data.userName}</div>
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary uppercase">{data.roleName}</span>
              <div className="mt-2 grid w-full gap-1 text-left text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5"><GitBranch className="size-3.5" /> {data.branchName}</span>
                <span className="flex items-center gap-1.5"><Clock className="size-3.5" /> {t("memberSince", { date: since })}</span>
              </div>
            </div>
            <nav className="grid gap-1 border-t p-3" aria-label={t("title")}>
              {TABS.filter((x) => x.key !== "store" || data.canEditStore).map(({ key, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  aria-current={tab === key ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent",
                    tab === key && "bg-primary/10 font-medium text-primary hover:bg-primary/10",
                  )}
                >
                  <Icon className="size-4" /> {t(`tabs.${key}`)}
                </button>
              ))}
            </nav>
            <div className="mt-auto border-t p-3">
              <button type="button" onClick={signOut} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-destructive transition-colors hover:bg-destructive/10">
                <LogOut className="size-4" /> {t("signOut")}
              </button>
            </div>
          </aside>
          <section className="p-6 md:overflow-y-auto">
            {tab === "profile" && <ProfileTab data={data} since={since} />}
            {tab === "password" && <TabBody title={t("password.title")} hint={t("password.hint")}><PasswordForm /></TabBody>}
            {tab === "pin" && <TabBody title={t("pin.title")} hint={t("pin.hint")}><PinForm /></TabBody>}
            {tab === "preferences" && <PreferencesTab />}
            {tab === "store" && data.canEditStore && <StoreProfileTab store={data.store} />}
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function TabBody({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-4">
      <div>
        <h3 className="font-semibold">{title}</h3>
        <p className="text-sm text-muted-foreground">{hint}</p>
      </div>
      {children}
    </div>
  );
}

function ProfileTab({ data, since }: { data: SidebarData; since: string }) {
  const t = useTranslations("Profile");
  const router = useRouter();
  const [name, setName] = useState(data.userName);
  const [pending, startTransition] = useTransition();
  const rows: [string, string][] = [
    [t("details.email"), data.email],
    [t("details.role"), data.roleName],
    [t("details.branch"), data.branchName],
    [t("details.memberSince"), since],
  ];
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const r = await updateMyName(name);
          if (r.ok) { toast.success(t("saved")); router.refresh(); }
          else toast.error(r.error);
        });
      }}
    >
      <div className="grid gap-1.5">
        <Label htmlFor="profile-name" className="flex items-center gap-1.5"><User className="size-4" /> {t("fullName")}</Label>
        <Input id="profile-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required autoComplete="name" />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="profile-email" className="flex items-center gap-1.5"><Mail className="size-4" /> {t("details.email")}</Label>
        <Input id="profile-email" value={data.email} readOnly disabled />
        <p className="text-xs text-muted-foreground">{t("emailHint")}</p>
      </div>
      <div className="rounded-lg border bg-muted/30 p-4">
        <div className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t("details.title")}</div>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="truncate">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <Button type="submit" disabled={pending || !name.trim() || name.trim() === data.userName}>{t("save")}</Button>
    </form>
  );
}

function PreferencesTab() {
  const t = useTranslations("Profile");
  const tl = useTranslations("LanguageSwitcher");
  const current = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  return (
    <TabBody title={t("preferences.title")} hint={t("preferences.hint")}>
      <div className="grid gap-2" role="radiogroup" aria-label={tl("label")}>
        {routing.locales.map((next) => (
          <button
            key={next}
            type="button"
            role="radio"
            lang={next}
            aria-checked={next === current}
            onClick={() => router.replace({ pathname, query: Object.fromEntries(searchParams) }, { locale: next })}
            className={cn(
              "flex items-center justify-between rounded-lg border px-4 py-3 text-sm transition-colors hover:bg-accent",
              next === current && "border-primary bg-primary/5 font-medium",
            )}
          >
            <span className="flex items-center gap-2"><Languages className="size-4 text-muted-foreground" /> {tl(next)}</span>
            {next === current && <Check className="size-4 text-primary" />}
          </button>
        ))}
      </div>
    </TabBody>
  );
}
