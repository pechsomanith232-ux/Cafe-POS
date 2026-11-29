import { BookOpen } from "lucide-react";
import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getContext } from "@/backend/context";
import { hasPermission } from "@/backend/permissions";
import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { REPORT_GROUPS } from "@/lib/reports-catalog";

export async function generateMetadata({ params }: PageProps<"/[locale]/reports">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as Locale, namespace: "Metadata" });
  return { title: t("reports") };
}

/** Report library start: nothing chosen yet (the list is in the reports layout). */
export default async function ReportsPage({ params }: PageProps<"/[locale]/reports">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const ctx = await getContext();
  const t = await getTranslations("ReportsLibrary");
  const visible = REPORT_GROUPS.flatMap((g) => g.items).filter((i) => ctx.branchIds.some((b) => hasPermission(ctx, b, i.perm)));
  if (!visible.length) return <AccessDenied permission="reports.sales" />;
  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <div className="flex min-h-[24rem] flex-col items-center justify-center gap-2 rounded-lg border bg-card p-10 text-center shadow-sm">
        <span className="mb-2 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary"><BookOpen className="size-6" /></span>
        <h2 className="text-base font-semibold">{t("emptyTitle")}</h2>
        <p className="max-w-sm text-sm text-muted-foreground">{t("emptyText")}</p>
        <p className="mt-2 text-xs text-muted-foreground">{t("count", { count: visible.length })}</p>
      </div>
    </>
  );
}
