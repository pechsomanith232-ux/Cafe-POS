import { AccessDenied } from "@/frontend/components/shared/access-denied";
import { PageHeader } from "@/frontend/components/shared/page-header";
import { getContext } from "@/backend/context";
import { hasPermission } from "@/backend/permissions";
import { PERMISSIONS, PERMISSIONS_WITH_LIMIT } from "@/lib/permissions-catalog";
import { listRoles } from "@/backend/queries/settings";
import { RolesManager } from "./roles-manager";
import type { Locale } from "next-intl";
import { setRequestLocale } from "next-intl/server";

export const metadata = { title: "Roles · Café POS" };

export default async function RolesPage({ params }: PageProps<"/[locale]/settings/roles">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale); // validated by app/[locale]/layout.tsx
  const ctx = await getContext();
  if (!hasPermission(ctx, ctx.branchId, "roles.manage")) return <AccessDenied permission="roles.manage" />;
  const roles = await listRoles(ctx);
  const catalog = Object.entries(PERMISSIONS).map(([key, description]) => ({
    key,
    description,
    hasLimit: (PERMISSIONS_WITH_LIMIT as readonly string[]).includes(key),
  }));
  return (
    <>
      <PageHeader title="Roles & permissions" description="What each role may do. A user's role is set per branch on the Users page." />
      <RolesManager roles={roles} catalog={catalog} />
    </>
  );
}
