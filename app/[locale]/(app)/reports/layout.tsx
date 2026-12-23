import type { Locale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { getContext } from "@/backend/context";
import { hasPermission, type AppContext } from "@/backend/permissions";
import { ReportLibraryNav } from "@/frontend/components/reports/report-library-nav";
import type { PermissionKey } from "@/lib/permissions-catalog";
import { REPORT_GROUPS } from "@/lib/reports-catalog";

// AR and audit pages check the active branch only; the rest accept any branch the user holds the permission at.
const ACTIVE_ONLY: PermissionKey[] = ["reports.ar", "audit.view", "reports.all_branches"];
const canSee = (ctx: AppContext, p: PermissionKey) =>
  ACTIVE_ONLY.includes(p) ? hasPermission(ctx, ctx.branchId, p) : ctx.branchIds.some((b) => hasPermission(ctx, b, p));

/** Report library: the list of reports on the left, the open report on the right. */
export default async function ReportsLayout({ params, children }: LayoutProps<"/[locale]/reports">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const ctx = await getContext();
  const groups = REPORT_GROUPS
    .map((g) => ({ key: g.key, items: g.items.filter((i) => canSee(ctx, i.perm)).map(({ key, href }) => ({ key, href })) }))
    .filter((g) => g.items.length);
  return (
    <div className="grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] print:block">
      {groups.length > 0 && <ReportLibraryNav groups={groups} />}
      <div className="min-w-0">{children}</div>
    </div>
  );
}
