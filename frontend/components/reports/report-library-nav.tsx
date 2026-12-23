"use client";

import { ChevronRight, ExternalLink } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { isLibraryReport, type ReportGroupKey, type ReportKey } from "@/lib/reports-catalog";
import { cn } from "@/lib/utils";

export type LibraryGroup = { key: ReportGroupKey; items: { key: ReportKey; href: string }[] };

/** Left-hand list of the report library; the open report is highlighted. */
export function ReportLibraryNav({ groups }: { groups: LibraryGroup[] }) {
  const t = useTranslations("ReportsLibrary");
  const pathname = usePathname();
  return (
    <nav aria-label={t("listLabel")} className="rounded-lg border bg-card p-2 shadow-sm lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto print:hidden">
      {groups.map((g) => (
        <div key={g.key} className="py-1">
          <div className="px-3 pt-2 pb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">{t(`groups.${g.key}`)}</div>
          <ul>
            {g.items.map((i) => {
              const inLibrary = isLibraryReport(i.href);
              const active = pathname === i.href || pathname.startsWith(`${i.href}/`);
              return (
                <li key={i.key}>
                  <Link
                    href={i.href}
                    aria-current={active ? "page" : undefined}
                    title={inLibrary ? undefined : t("opensPage")}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-md px-3 py-2 text-sm transition hover:bg-accent",
                      active && "bg-primary/10 font-medium text-primary hover:bg-primary/10",
                    )}
                  >
                    <span className="min-w-0 truncate">{t(`items.${i.key}.title`)}</span>
                    {inLibrary
                      ? <ChevronRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
                      : <ExternalLink className="size-3.5 shrink-0 text-muted-foreground" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
